package com.silvergrain.studio.effects

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.Shader
import com.silvergrain.studio.core.model.AspectRatioPreset
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.core.model.LightLeakStyle
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

/**
 * Shared non-destructive image processing engine used identically for BOTH
 * real-time Editor preview proxies and full-resolution Gallery exports.
 */
object CreativeEffectsEngine {

    fun applyOpticalEffectsAndTransform(source: Bitmap, params: EditParameters): Bitmap {
        // 1. Geometry: flip, rotate/straighten, and aspect-ratio crop
        val hasTransform = params.flipH || params.flipV || params.rotate90 != 0 || abs(params.straightenDeg) > 0.05f
        val transformed = if (hasTransform) {
            val matrix = Matrix().apply {
                if (params.flipH) postScale(-1f, 1f)
                if (params.flipV) postScale(1f, -1f)
                val totalRot = params.rotate90.toFloat() + params.straightenDeg
                if (abs(totalRot) > 0.01f) postRotate(totalRot)
            }
            Bitmap.createBitmap(source, 0, 0, source.width, source.height, matrix, true)
        } else {
            source
        }

        val cropped = applyAspectCrop(transformed, params.aspectPreset)
        if (transformed !== source && transformed !== cropped) {
            transformed.recycle()
        }

        val out = cropped.copy(Bitmap.Config.ARGB_8888, true)
        if (cropped !== source && cropped !== out) {
            cropped.recycle()
        }

        // 2. Pixel-accurate tone, color, white balance, split toning, monochrome & grain pass
        if (hasToneOrColorAdjustments(params)) {
            applyToneAndColorPass(out, params)
        }

        // 3. Spatial sharpening / clarity unsharp-mask pass
        val sharpenStrength = ((params.sharpness * 0.85f) + (params.clarity * 0.35f)).coerceIn(0f, 120f)
        if (sharpenStrength > 1f) {
            applyUnsharpMask(out, sharpenStrength / 100f)
        }

        // 4. Optical overlays: vignette, glow/halation, and light leaks
        val hasOverlay = abs(params.vignette) > 0.5f ||
            params.glow > 1f ||
            (params.lightLeakStyle != LightLeakStyle.NONE && params.lightLeakIntensity > 0.5f)
        if (hasOverlay) {
            applyOpticalOverlays(out, params)
        }

        return out
    }

    private fun applyAspectCrop(bitmap: Bitmap, preset: AspectRatioPreset): Bitmap {
        val targetRatio = preset.ratio ?: return bitmap
        val w = bitmap.width
        val h = bitmap.height
        if (w <= 1 || h <= 1) return bitmap

        val currentRatio = w.toFloat() / h.toFloat()
        if (abs(currentRatio - targetRatio) < 0.005f) return bitmap

        val cropW: Int
        val cropH: Int
        if (currentRatio > targetRatio) {
            cropH = h
            cropW = (h * targetRatio).roundToInt().coerceIn(1, w)
        } else {
            cropW = w
            cropH = (w / targetRatio).roundToInt().coerceIn(1, h)
        }
        val left = ((w - cropW) / 2).coerceAtLeast(0)
        val top = ((h - cropH) / 2).coerceAtLeast(0)
        return Bitmap.createBitmap(bitmap, left, top, cropW, cropH)
    }

    private fun hasToneOrColorAdjustments(p: EditParameters): Boolean {
        return abs(p.exposureEv) > 0.005f ||
            abs(p.brightness) > 0.1f ||
            abs(p.contrast) > 0.1f ||
            abs(p.highlights) > 0.1f ||
            abs(p.shadows) > 0.1f ||
            abs(p.whites) > 0.1f ||
            abs(p.blacks) > 0.1f ||
            abs(p.temperature) > 0.1f ||
            abs(p.tint) > 0.1f ||
            abs(p.saturation) > 0.1f ||
            abs(p.vibrance) > 0.1f ||
            abs(p.dehaze) > 0.1f ||
            p.filmGrain > 0.5f ||
            p.monochrome ||
            p.splitHighlightSat > 0.5f ||
            p.splitShadowSat > 0.5f
    }

    private fun applyToneAndColorPass(bitmap: Bitmap, p: EditParameters) {
        val w = bitmap.width
        val h = bitmap.height
        val total = w * h
        val pixels = IntArray(total)
        bitmap.getPixels(pixels, 0, w, 0, 0, w, h)

        val expGain = 2f.pow(p.exposureEv.coerceIn(-3f, 3f))
        val brightOffset = (p.brightness / 100f) * 0.42f
        val contrastFactor = (1f + ((p.contrast + p.dehaze * 0.35f) / 100f)).coerceIn(0.15f, 2.5f)
        val hiAdj = (p.highlights / 100f) * 0.48f
        val shAdj = (p.shadows / 100f) * 0.48f
        val whiteAdj = (p.whites / 100f) * 0.32f
        val blackAdj = ((p.blacks - p.dehaze * 0.3f) / 100f) * 0.28f

        val tempShift = (p.temperature / 100f) * 0.24f
        val tintShift = (p.tint / 100f) * 0.18f

        val satFactor = (1f + p.saturation / 100f).coerceIn(0f, 2.5f)
        val vibAmount = (p.vibrance / 100f) * 0.65f
        val mono = p.monochrome

        val hasSplitHi = p.splitHighlightSat > 0.5f
        val hasSplitSh = p.splitShadowSat > 0.5f
        val hiTintRgb = if (hasSplitHi) hueToRgb(p.splitHighlightHue) else FloatArray(3)
        val shTintRgb = if (hasSplitSh) hueToRgb(p.splitShadowHue) else FloatArray(3)
        val hiSplitAmt = (p.splitHighlightSat / 100f) * 0.28f
        val shSplitAmt = (p.splitShadowSat / 100f) * 0.28f

        val hasGrain = p.filmGrain > 0.5f
        val grainStrength = (p.filmGrain / 100f) * 0.13f

        for (i in 0 until total) {
            val px = pixels[i]
            val a = px and -0x1000000

            var r = ((px ushr 16) and 0xFF) / 255f
            var g = ((px ushr 8) and 0xFF) / 255f
            var b = (px and 0xFF) / 255f

            // Exposure & Brightness
            r = r * expGain + brightOffset
            g = g * expGain + brightOffset
            b = b * expGain + brightOffset

            // White balance (Temperature + Tint)
            r += tempShift + tintShift * 0.5f
            g -= tintShift * 0.85f
            b += -tempShift + tintShift * 0.5f

            // Highlights / Shadows / Whites / Blacks tonal shaping
            val luma0 = (0.2126f * r + 0.7152f * g + 0.0722f * b).coerceIn(0f, 1f)
            val hiWeight = luma0 * luma0
            val shWeight = (1f - luma0) * (1f - luma0)
            val toneDelta = (hiAdj * hiWeight) +
                (shAdj * shWeight) +
                (whiteAdj * hiWeight * luma0) +
                (blackAdj * shWeight * (1f - luma0))

            r += toneDelta
            g += toneDelta
            b += toneDelta

            // Midpoint Contrast
            r = (r - 0.5f) * contrastFactor + 0.5f
            g = (g - 0.5f) * contrastFactor + 0.5f
            b = (b - 0.5f) * contrastFactor + 0.5f

            // Saturation / Vibrance / Monochrome
            val luma1 = 0.2126f * r + 0.7152f * g + 0.0722f * b
            if (mono) {
                r = luma1
                g = luma1
                b = luma1
            } else {
                var effectiveSat = satFactor
                if (abs(vibAmount) > 0.001f) {
                    val cMax = max(r, max(g, b))
                    val cMin = min(r, min(g, b))
                    val curSat = (cMax - cMin).coerceIn(0f, 1f)
                    effectiveSat *= (1f + vibAmount * (1f - curSat))
                }
                r = luma1 + (r - luma1) * effectiveSat
                g = luma1 + (g - luma1) * effectiveSat
                b = luma1 + (b - luma1) * effectiveSat
            }

            // Split Toning
            if (hasSplitHi || hasSplitSh) {
                val tl = luma1.coerceIn(0f, 1f)
                if (hasSplitHi) {
                    val wHi = tl * hiSplitAmt
                    r += (hiTintRgb[0] - 0.5f) * wHi
                    g += (hiTintRgb[1] - 0.5f) * wHi
                    b += (hiTintRgb[2] - 0.5f) * wHi
                }
                if (hasSplitSh) {
                    val wSh = (1f - tl) * shSplitAmt
                    r += (shTintRgb[0] - 0.5f) * wSh
                    g += (shTintRgb[1] - 0.5f) * wSh
                    b += (shTintRgb[2] - 0.5f) * wSh
                }
            }

            // Deterministic organic film grain
            if (hasGrain) {
                var hHash = (i * 73856093) xor (i ushr 7) * 19349663
                hHash = (hHash xor (hHash ushr 13)) * 1274126177
                val noise = (((hHash and 0xFF) / 127.5f) - 1f) * grainStrength
                r += noise
                g += noise
                b += noise
            }

            val ri = (r.coerceIn(0f, 1f) * 255f).roundToInt()
            val gi = (g.coerceIn(0f, 1f) * 255f).roundToInt()
            val bi = (b.coerceIn(0f, 1f) * 255f).roundToInt()
            pixels[i] = a or (ri shl 16) or (gi shl 8) or bi
        }

        bitmap.setPixels(pixels, 0, w, 0, 0, w, h)
    }

    /**
     * Fast 3x3 cross unsharp-mask convolution for visible, artifact-free sharpening & clarity.
     */
    private fun applyUnsharpMask(bitmap: Bitmap, strength: Float) {
        val w = bitmap.width
        val h = bitmap.height
        if (w < 3 || h < 3) return

        val src = IntArray(w * h)
        bitmap.getPixels(src, 0, w, 0, 0, w, h)
        val dst = src.copyOf()
        val k = (strength * 0.55f).coerceIn(0f, 0.75f)

        for (y in 1 until h - 1) {
            val row = y * w
            for (x in 1 until w - 1) {
                val idx = row + x
                val c = src[idx]
                val u = src[idx - w]
                val d = src[idx + w]
                val l = src[idx - 1]
                val rt = src[idx + 1]

                val a = c and -0x1000000
                val cr = (c ushr 16) and 0xFF
                val cg = (c ushr 8) and 0xFF
                val cb = c and 0xFF

                val avgR = (((u ushr 16) and 0xFF) + ((d ushr 16) and 0xFF) + ((l ushr 16) and 0xFF) + ((rt ushr 16) and 0xFF)) * 0.25f
                val avgG = (((u ushr 8) and 0xFF) + ((d ushr 8) and 0xFF) + ((l ushr 8) and 0xFF) + ((rt ushr 8) and 0xFF)) * 0.25f
                val avgB = ((u and 0xFF) + (d and 0xFF) + (l and 0xFF) + (rt and 0xFF)) * 0.25f

                val nr = (cr + (cr - avgR) * k * 2.2f).roundToInt().coerceIn(0, 255)
                val ng = (cg + (cg - avgG) * k * 2.2f).roundToInt().coerceIn(0, 255)
                val nb = (cb + (cb - avgB) * k * 2.2f).roundToInt().coerceIn(0, 255)
                dst[idx] = a or (nr shl 16) or (ng shl 8) or nb
            }
        }
        bitmap.setPixels(dst, 0, w, 0, 0, w, h)
    }

    private fun applyOpticalOverlays(out: Bitmap, params: EditParameters) {
        val wInt = out.width
        val hInt = out.height
        val rowBuffer = if (out.hasAlpha() && wInt > 0 && hInt > 0) IntArray(wInt) else null
        val origAlpha = if (rowBuffer != null) {
            ByteArray(wInt * hInt).also { alpha ->
                for (y in 0 until hInt) {
                    out.getPixels(rowBuffer, 0, wInt, 0, y, wInt, 1)
                    val offset = y * wInt
                    for (x in 0 until wInt) {
                        alpha[offset + x] = (rowBuffer[x] ushr 24).toByte()
                    }
                }
            }
        } else {
            null
        }

        val canvas = Canvas(out)
        val w = wInt.toFloat()
        val h = hInt.toFloat()

        // Vignette overlay
        if (params.vignette < -0.5f) {
            val strength = ((-params.vignette) / 100f).coerceIn(0f, 1f)
            val radius = max(w, h) * 0.72f
            val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = RadialGradient(
                    w / 2f, h / 2f, radius,
                    intArrayOf(0x00000000, ((strength * 195).toInt() shl 24)),
                    floatArrayOf(0.42f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, 0f, w, h, paint)
        }

        // Subtle atmospheric glow / halation lift
        if (params.glow > 1f) {
            val alpha = ((params.glow / 100f) * 65f).roundToInt().coerceIn(0, 90)
            val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                xfermode = PorterDuffXfermode(PorterDuff.Mode.SCREEN)
                shader = RadialGradient(
                    w * 0.5f, h * 0.45f, max(w, h) * 0.65f,
                    intArrayOf((alpha shl 24) or 0xFFF7E6, 0x00000000),
                    null,
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, 0f, w, h, glowPaint)
        }

        // Optical Light Leaks
        if (params.lightLeakStyle != LightLeakStyle.NONE && params.lightLeakIntensity > 0.5f) {
            val alpha = ((params.lightLeakIntensity / 100f) * 165).toInt().coerceIn(0, 255)
            val color = when (params.lightLeakStyle) {
                LightLeakStyle.AMBER -> (alpha shl 24) or 0xFF8C24
                LightLeakStyle.CRIMSON -> (alpha shl 24) or 0xE12D48
                LightLeakStyle.PRISM -> (alpha shl 24) or 0x38BDF8
                LightLeakStyle.VINTAGE -> (alpha shl 24) or 0xF59E0B
                LightLeakStyle.NONE -> 0
            }
            val leakPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                xfermode = PorterDuffXfermode(PorterDuff.Mode.SCREEN)
                shader = RadialGradient(
                    w * 0.12f, h * 0.22f, min(w, h) * 0.65f,
                    intArrayOf(color, 0x00000000),
                    null,
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, 0f, w, h, leakPaint)
        }

        if (origAlpha != null && rowBuffer != null) {
            for (y in 0 until hInt) {
                out.getPixels(rowBuffer, 0, wInt, 0, y, wInt, 1)
                val offset = y * wInt
                for (x in 0 until wInt) {
                    val a = origAlpha[offset + x].toInt() and 0xFF
                    rowBuffer[x] = if (a == 0) 0 else (a shl 24) or (rowBuffer[x] and 0x00FFFFFF)
                }
                out.setPixels(rowBuffer, 0, wInt, 0, y, wInt, 1)
            }
        }
    }

    private fun hueToRgb(hueDeg: Float): FloatArray {
        val c = Color.HSVToColor(floatArrayOf(((hueDeg % 360f) + 360f) % 360f, 0.85f, 1f))
        return floatArrayOf(
            Color.red(c) / 255f,
            Color.green(c) / 255f,
            Color.blue(c) / 255f
        )
    }
}
