package com.silvergrain.studio.imageprocessing

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import com.silvergrain.studio.core.model.ExifSummary
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object LocalBitmapEngine {

    /**
     * Decodes a memory-bounded, EXIF-oriented bitmap supporting JPEG, PNG, and WebP
     * from any ContentResolver URI (System Photo Picker, MediaStore, DocumentProvider).
     */
    suspend fun decodeSampledBitmap(
        resolver: ContentResolver,
        uri: Uri,
        maxEdgePx: Int = 1440
    ): Bitmap? = withContext(Dispatchers.IO) {
        runCatching {
            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, boundsOpts) }
                ?: return@withContext null
            if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) return@withContext null

            var sampleSize = 1
            val maxDim = max(boundsOpts.outWidth, boundsOpts.outHeight)
            while (maxDim / (sampleSize * 2) >= maxEdgePx) {
                sampleSize *= 2
            }

            val decodeOpts = BitmapFactory.Options().apply {
                inSampleSize = sampleSize
                inPreferredConfig = Bitmap.Config.ARGB_8888
            }
            val raw = resolver.openInputStream(uri)?.use {
                BitmapFactory.decodeStream(it, null, decodeOpts)
            } ?: return@withContext null

            val orientation = runCatching {
                resolver.openInputStream(uri)?.use { stream ->
                    ExifInterface(stream).getAttributeInt(
                        ExifInterface.TAG_ORIENTATION,
                        ExifInterface.ORIENTATION_NORMAL
                    )
                } ?: ExifInterface.ORIENTATION_NORMAL
            }.getOrDefault(ExifInterface.ORIENTATION_NORMAL)

            val oriented = applyExifOrientation(raw, orientation)
            constrainMaxEdge(oriented, maxEdgePx)
        }.getOrNull()
    }

    /**
     * Decodes a lightweight square-friendly thumbnail for Gallery grids and Camera preview chips.
     */
    suspend fun decodeThumbnail(
        resolver: ContentResolver,
        uri: Uri,
        maxEdgePx: Int = 280
    ): Bitmap? = decodeSampledBitmap(resolver, uri, maxEdgePx)

    private fun constrainMaxEdge(bitmap: Bitmap, maxEdgePx: Int): Bitmap {
        val currentMax = max(bitmap.width, bitmap.height)
        if (currentMax <= maxEdgePx || maxEdgePx <= 0) return bitmap
        val scale = maxEdgePx.toFloat() / currentMax.toFloat()
        val targetW = (bitmap.width * scale).roundToInt().coerceAtLeast(1)
        val targetH = (bitmap.height * scale).roundToInt().coerceAtLeast(1)
        val scaled = Bitmap.createScaledBitmap(bitmap, targetW, targetH, true)
        if (scaled != bitmap) bitmap.recycle()
        return scaled
    }

    private fun applyExifOrientation(bitmap: Bitmap, orientation: Int): Bitmap {
        val matrix = Matrix()
        when (orientation) {
            ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
            ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
            ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
            ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
            ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
            ExifInterface.ORIENTATION_TRANSPOSE -> {
                matrix.postRotate(90f)
                matrix.postScale(-1f, 1f)
            }
            ExifInterface.ORIENTATION_TRANSVERSE -> {
                matrix.postRotate(270f)
                matrix.postScale(-1f, 1f)
            }
            else -> return bitmap
        }
        val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        if (rotated != bitmap) bitmap.recycle()
        return rotated
    }

    suspend fun readExifSummary(resolver: ContentResolver, uri: Uri): ExifSummary =
        withContext(Dispatchers.IO) {
            runCatching {
                resolver.openInputStream(uri)?.use { stream ->
                    val exif = ExifInterface(stream)
                    ExifSummary(
                        make = exif.getAttribute(ExifInterface.TAG_MAKE),
                        model = exif.getAttribute(ExifInterface.TAG_MODEL),
                        iso = exif.getAttribute(ExifInterface.TAG_PHOTOGRAPHIC_SENSITIVITY),
                        shutterSpeed = exif.getAttribute(ExifInterface.TAG_EXPOSURE_TIME),
                        aperture = exif.getAttribute(ExifInterface.TAG_F_NUMBER)?.let { "f/$it" },
                        focalLength = exif.getAttribute(ExifInterface.TAG_FOCAL_LENGTH)?.let { "${it}mm" },
                        dateTaken = exif.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL)
                    )
                } ?: ExifSummary()
            }.getOrDefault(ExifSummary())
        }

    fun computeHistogramBins(bitmap: Bitmap, binCount: Int = 64): IntArray {
        val w = min(bitmap.width, 160)
        val h = min(bitmap.height, 120)
        val scaled = Bitmap.createScaledBitmap(bitmap, w, h, false)
        val pixels = IntArray(w * h)
        scaled.getPixels(pixels, 0, w, 0, 0, w, h)
        if (scaled != bitmap) scaled.recycle()

        val bins = IntArray(binCount)
        val shift = 256 / binCount
        for (px in pixels) {
            val r = (px shr 16) and 0xFF
            val g = (px shr 8) and 0xFF
            val b = px and 0xFF
            val luma = (0.2126f * r + 0.7152f * g + 0.0722f * b).roundToInt().coerceIn(0, 255)
            bins[(luma / shift).coerceIn(0, binCount - 1)]++
        }
        return bins
    }
}
