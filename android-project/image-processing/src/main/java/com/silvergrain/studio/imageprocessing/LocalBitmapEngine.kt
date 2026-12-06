package com.silvergrain.studio.imageprocessing

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import androidx.annotation.RequiresApi
import androidx.exifinterface.media.ExifInterface
import com.silvergrain.studio.core.model.ExifSummary
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.BufferedInputStream
import java.io.FileNotFoundException
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Pure JVM sampling & target-dimension math used to bound memory usage
 * across thumbnails, editor proxies, and full-resolution exports.
 */
object BitmapSamplingMath {

    fun computeInSampleSize(srcWidth: Int, srcHeight: Int, maxEdgePx: Int): Int {
        if (srcWidth <= 0 || srcHeight <= 0 || maxEdgePx <= 0) return 1
        var sampleSize = 1
        val maxDim = max(srcWidth, srcHeight)
        while (maxDim / (sampleSize * 2) >= maxEdgePx) {
            sampleSize *= 2
        }
        return sampleSize.coerceAtLeast(1)
    }

    fun computeTargetDimensions(srcWidth: Int, srcHeight: Int, maxEdgePx: Int): Pair<Int, Int> {
        if (srcWidth <= 0 || srcHeight <= 0) return 1 to 1
        val currentMax = max(srcWidth, srcHeight)
        if (maxEdgePx <= 0 || currentMax <= maxEdgePx) {
            return srcWidth to srcHeight
        }
        val scale = maxEdgePx.toFloat() / currentMax.toFloat()
        val targetW = (srcWidth * scale).roundToInt().coerceAtLeast(1)
        val targetH = (srcHeight * scale).roundToInt().coerceAtLeast(1)
        return targetW to targetH
    }
}

data class BitmapDecodeOutcome(
    val bitmap: Bitmap? = null,
    val mimeType: String? = null,
    val errorMessage: String? = null
)

object LocalBitmapEngine {

    private const val STREAM_BUFFER_BYTES = 64 * 1024

    /**
     * Decodes a memory-bounded, EXIF-oriented software Bitmap supporting JPEG, PNG
     * (including alpha transparency), static & animated WebP (first frame), and HEIF
     * from any ContentResolver URI (System Photo Picker, Google Photos, MediaStore,
     * DocumentProvider / File Manager, or file://).
     */
    suspend fun decodeSampledBitmap(
        resolver: ContentResolver,
        uri: Uri,
        maxEdgePx: Int = 1440
    ): Bitmap? = decodeSampledBitmapWithOutcome(resolver, uri, maxEdgePx).bitmap

    suspend fun decodeSampledBitmapWithOutcome(
        resolver: ContentResolver,
        uri: Uri,
        maxEdgePx: Int = 1440
    ): BitmapDecodeOutcome = withContext(Dispatchers.IO) {
        val hintMime = runCatching { resolver.getType(uri) }.getOrNull()
        val requestedEdge = maxEdgePx.coerceAtLeast(128)

        try {
            return@withContext decodeAtTargetEdge(resolver, uri, requestedEdge, hintMime)
        } catch (_: OutOfMemoryError) {
            // Retry once at half resolution before surfacing an OOM failure
            val fallbackEdge = (requestedEdge / 2).coerceAtLeast(512)
            return@withContext try {
                decodeAtTargetEdge(resolver, uri, fallbackEdge, hintMime)
            } catch (_: OutOfMemoryError) {
                BitmapDecodeOutcome(
                    mimeType = hintMime,
                    errorMessage = "The selected image is too large to decode into memory."
                )
            }
        }
    }

    private fun decodeAtTargetEdge(
        resolver: ContentResolver,
        uri: Uri,
        maxEdgePx: Int,
        hintMime: String?
    ): BitmapDecodeOutcome {
        var sawFileNotFound = false
        var detectedMime = hintMime

        // Path 1 (Android 9+ / API 28+): ImageDecoder natively handles EXIF orientation,
        // direct downscaling via setTargetSize, transparent PNG, and static/animated WebP.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try {
                val (decoded, mime) = decodeWithImageDecoder(resolver, uri, maxEdgePx)
                return BitmapDecodeOutcome(bitmap = decoded, mimeType = mime ?: detectedMime)
            } catch (sec: SecurityException) {
                return BitmapDecodeOutcome(
                    mimeType = detectedMime,
                    errorMessage = sec.localizedMessage
                        ?: "Permission to read the selected image was denied or expired. Please select it again."
                )
            } catch (oom: OutOfMemoryError) {
                throw oom
            } catch (_: FileNotFoundException) {
                sawFileNotFound = true
            } catch (_: Throwable) {
                // Fall through cleanly to BitmapFactory PFD/Stream fallbacks
            }
        }

        // Path 2: Seekable ParcelFileDescriptor + BitmapFactory + ExifInterface
        try {
            val fdResult = decodeWithParcelFileDescriptor(resolver, uri, maxEdgePx, detectedMime)
            if (fdResult != null) return fdResult
        } catch (sec: SecurityException) {
            return BitmapDecodeOutcome(
                mimeType = detectedMime,
                errorMessage = sec.localizedMessage
                    ?: "Permission to read the selected image was denied or expired. Please select it again."
            )
        } catch (oom: OutOfMemoryError) {
            throw oom
        } catch (_: FileNotFoundException) {
            sawFileNotFound = true
        } catch (_: Throwable) {
            // Fall through to ContentResolver InputStream fallback (e.g. non-seekable virtual pipes)
        }

        // Path 3: Buffered InputStream + BitmapFactory + ExifInterface
        var streamOpened = false
        try {
            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            resolver.openInputStream(uri)?.use { rawStream ->
                streamOpened = true
                BufferedInputStream(rawStream, STREAM_BUFFER_BYTES).use { buffered ->
                    BitmapFactory.decodeStream(buffered, null, boundsOpts)
                }
            }

            if (streamOpened && boundsOpts.outWidth > 0 && boundsOpts.outHeight > 0) {
                detectedMime = boundsOpts.outMimeType ?: detectedMime
                val sampleSize = BitmapSamplingMath.computeInSampleSize(
                    boundsOpts.outWidth,
                    boundsOpts.outHeight,
                    maxEdgePx
                )
                val decodeOpts = BitmapFactory.Options().apply {
                    inSampleSize = sampleSize
                    inPreferredConfig = Bitmap.Config.ARGB_8888
                    inPremultiplied = true
                }
                val rawBitmap = resolver.openInputStream(uri)?.use { rawStream ->
                    BufferedInputStream(rawStream, STREAM_BUFFER_BYTES).use { buffered ->
                        BitmapFactory.decodeStream(buffered, null, decodeOpts)
                    }
                }
                if (rawBitmap != null) {
                    val orientation = readExifOrientation(resolver, uri)
                    val oriented = applyExifOrientation(rawBitmap, orientation)
                    val bounded = constrainMaxEdge(oriented, maxEdgePx)
                    return BitmapDecodeOutcome(bitmap = bounded, mimeType = detectedMime)
                }
            }
        } catch (sec: SecurityException) {
            return BitmapDecodeOutcome(
                mimeType = detectedMime,
                errorMessage = sec.localizedMessage
                    ?: "Permission to read the selected image was denied or expired. Please select it again."
            )
        } catch (oom: OutOfMemoryError) {
            throw oom
        } catch (_: FileNotFoundException) {
            sawFileNotFound = true
        } catch (_: Throwable) {
            // Handled by structured error message below
        }

        val message = when {
            sawFileNotFound && !streamOpened ->
                "The selected image file could not be found or is no longer accessible."
            else ->
                "Could not load the selected image. Verify the file format (JPEG, PNG, WebP) and permissions."
        }
        return BitmapDecodeOutcome(mimeType = detectedMime, errorMessage = message)
    }

    @RequiresApi(Build.VERSION_CODES.P)
    private fun decodeWithImageDecoder(
        resolver: ContentResolver,
        uri: Uri,
        maxEdgePx: Int
    ): Pair<Bitmap, String?> {
        var resolvedMime: String? = null
        val source = ImageDecoder.createSource(resolver, uri)
        val bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
            resolvedMime = info.mimeType
            // Software allocation is required so CreativeEffectsEngine can read/edit pixels safely.
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            val srcW = info.size.width
            val srcH = info.size.height
            if (srcW > 0 && srcH > 0 && max(srcW, srcH) > maxEdgePx) {
                val (targetW, targetH) = BitmapSamplingMath.computeTargetDimensions(srcW, srcH, maxEdgePx)
                decoder.setTargetSize(targetW, targetH)
            }
        }
        return constrainMaxEdge(bitmap, maxEdgePx) to resolvedMime
    }

    private fun decodeWithParcelFileDescriptor(
        resolver: ContentResolver,
        uri: Uri,
        maxEdgePx: Int,
        hintMime: String?
    ): BitmapDecodeOutcome? {
        val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openFileDescriptor(uri, "r")?.use { pfd ->
            BitmapFactory.decodeFileDescriptor(pfd.fileDescriptor, null, boundsOpts)
        } ?: return null

        if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) return null

        val mime = boundsOpts.outMimeType ?: hintMime
        val sampleSize = BitmapSamplingMath.computeInSampleSize(
            boundsOpts.outWidth,
            boundsOpts.outHeight,
            maxEdgePx
        )
        val decodeOpts = BitmapFactory.Options().apply {
            inSampleSize = sampleSize
            inPreferredConfig = Bitmap.Config.ARGB_8888
            inPremultiplied = true
        }
        val raw = resolver.openFileDescriptor(uri, "r")?.use { pfd ->
            BitmapFactory.decodeFileDescriptor(pfd.fileDescriptor, null, decodeOpts)
        } ?: return null

        val orientation = readExifOrientation(resolver, uri)
        val oriented = applyExifOrientation(raw, orientation)
        val bounded = constrainMaxEdge(oriented, maxEdgePx)
        return BitmapDecodeOutcome(bitmap = bounded, mimeType = mime)
    }

    private fun readExifOrientation(resolver: ContentResolver, uri: Uri): Int {
        val fromFd = runCatching {
            resolver.openFileDescriptor(uri, "r")?.use { pfd ->
                ExifInterface(pfd.fileDescriptor).getAttributeInt(
                    ExifInterface.TAG_ORIENTATION,
                    ExifInterface.ORIENTATION_NORMAL
                )
            }
        }.getOrNull()
        if (fromFd != null) return fromFd

        return runCatching {
            resolver.openInputStream(uri)?.use { stream ->
                BufferedInputStream(stream, STREAM_BUFFER_BYTES).use { buffered ->
                    ExifInterface(buffered).getAttributeInt(
                        ExifInterface.TAG_ORIENTATION,
                        ExifInterface.ORIENTATION_NORMAL
                    )
                }
            } ?: ExifInterface.ORIENTATION_NORMAL
        }.getOrDefault(ExifInterface.ORIENTATION_NORMAL)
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
        val (targetW, targetH) = BitmapSamplingMath.computeTargetDimensions(
            bitmap.width,
            bitmap.height,
            maxEdgePx
        )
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
                    BufferedInputStream(stream, STREAM_BUFFER_BYTES).use { buffered ->
                        val exif = ExifInterface(buffered)
                        ExifSummary(
                            make = exif.getAttribute(ExifInterface.TAG_MAKE),
                            model = exif.getAttribute(ExifInterface.TAG_MODEL),
                            iso = exif.getAttribute(ExifInterface.TAG_PHOTOGRAPHIC_SENSITIVITY),
                            shutterSpeed = exif.getAttribute(ExifInterface.TAG_EXPOSURE_TIME),
                            aperture = exif.getAttribute(ExifInterface.TAG_F_NUMBER)?.let { "f/$it" },
                            focalLength = exif.getAttribute(ExifInterface.TAG_FOCAL_LENGTH)?.let { "${it}mm" },
                            dateTaken = exif.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL)
                        )
                    }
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
