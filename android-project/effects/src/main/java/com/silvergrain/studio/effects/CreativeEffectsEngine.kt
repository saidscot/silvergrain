package com.silvergrain.studio.effects

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.Shader
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.core.model.LightLeakStyle
import kotlin.math.min

object CreativeEffectsEngine {

    fun applyOpticalEffectsAndTransform(source: Bitmap, params: EditParameters): Bitmap {
        val transformMatrix = Matrix().apply {
            if (params.flipH) postScale(-1f, 1f)
            if (params.flipV) postScale(1f, -1f)
            postRotate(params.rotate90 + params.straightenDeg)
        }

        val transformed = Bitmap.createBitmap(
            source, 0, 0, source.width, source.height, transformMatrix, true
        )
        val out = transformed.copy(Bitmap.Config.ARGB_8888, true)
        if (transformed != source && transformed != out) transformed.recycle()

        val canvas = Canvas(out)
        val w = out.width.toFloat()
        val h = out.height.toFloat()

        // Vignette overlay
        if (params.vignette < -0.5f) {
            val strength = ((-params.vignette) / 100f).coerceIn(0f, 1f)
            val radius = min(w, h) * 0.72f
            val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = RadialGradient(
                    w / 2f, h / 2f, radius,
                    intArrayOf(0x00000000, ((strength * 190).toInt() shl 24)),
                    floatArrayOf(0.45f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, 0f, w, h, paint)
        }

        // Optical Light Leaks
        if (params.lightLeakStyle != LightLeakStyle.NONE && params.lightLeakIntensity > 0f) {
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
                    w * 0.12f, h * 0.22f, min(w, h) * 0.6f,
                    intArrayOf(color, 0x00000000),
                    null,
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, 0f, w, h, leakPaint)
        }

        return out
    }
}
