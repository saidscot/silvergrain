package com.silvergrain.studio.export

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.effects.CreativeEffectsEngine
import com.silvergrain.studio.imageprocessing.LocalBitmapEngine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

enum class ExportFormat(val label: String, val mime: String, val ext: String) {
    JPEG("JPEG", "image/jpeg", "jpg"),
    PNG("PNG", "image/png", "png"),
    WEBP("WebP", "image/webp", "webp");

    fun resolveCompressFormat(): Bitmap.CompressFormat = when (this) {
        JPEG -> Bitmap.CompressFormat.JPEG
        PNG -> Bitmap.CompressFormat.PNG
        WEBP -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Bitmap.CompressFormat.WEBP_LOSSY
        } else {
            @Suppress("DEPRECATION")
            Bitmap.CompressFormat.WEBP
        }
    }
}

data class ExportOutcome(
    val uri: Uri? = null,
    val displayName: String? = null,
    val width: Int = 0,
    val height: Int = 0,
    val errorMessage: String? = null
) {
    val isSuccess: Boolean get() = uri != null && errorMessage == null
}

class LocalImageExporter(private val context: Context) {

    suspend fun exportToMediaStore(
        sourceUri: Uri,
        params: EditParameters,
        format: ExportFormat,
        jpegQuality: Int,
        maxEdgePx: Int = 4096
    ): Uri? = exportWithDetails(sourceUri, params, format, jpegQuality, maxEdgePx).uri

    suspend fun exportWithDetails(
        sourceUri: Uri,
        params: EditParameters,
        format: ExportFormat,
        jpegQuality: Int,
        maxEdgePx: Int = 4096
    ): ExportOutcome = withContext(Dispatchers.IO) {
        var outUri: Uri? = null
        var base: Bitmap? = null
        var processed: Bitmap? = null
        try {
            val decodeOutcome = LocalBitmapEngine.decodeSampledBitmapWithOutcome(
                resolver = context.contentResolver,
                uri = sourceUri,
                maxEdgePx = maxEdgePx
            )
            base = decodeOutcome.bitmap
                ?: return@withContext ExportOutcome(
                    errorMessage = decodeOutcome.errorMessage
                        ?: "Unable to decode the source photo for export. Check that the file still exists."
                )

            processed = CreativeEffectsEngine.applyOpticalEffectsAndTransform(base, params)
            val finalW = processed.width
            val finalH = processed.height
            if (processed !== base) {
                base.recycle()
                base = null
            }

            val name = "Silvergrain_${System.currentTimeMillis()}.${format.ext}"
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                put(MediaStore.MediaColumns.MIME_TYPE, format.mime)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Silvergrain/Exports")
                    put(MediaStore.Images.Media.IS_PENDING, 1)
                }
            }

            val resolver = context.contentResolver
            outUri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                ?: return@withContext ExportOutcome(
                    errorMessage = "Android MediaStore refused to create an output image entry."
                )

            val compressedOk = resolver.openOutputStream(outUri)?.use { stream ->
                processed.compress(format.resolveCompressFormat(), jpegQuality.coerceIn(10, 100), stream)
            } ?: false

            if (!compressedOk) {
                resolver.delete(outUri, null, null)
                return@withContext ExportOutcome(
                    errorMessage = "Failed to write encoded image bytes to Gallery."
                )
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val publishValues = ContentValues().apply {
                    put(MediaStore.Images.Media.IS_PENDING, 0)
                }
                resolver.update(outUri, publishValues, null, null)
            }

            ExportOutcome(
                uri = outUri,
                displayName = name,
                width = finalW,
                height = finalH
            )
        } catch (t: Throwable) {
            if (outUri != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                runCatching { context.contentResolver.delete(outUri, null, null) }
            }
            ExportOutcome(errorMessage = t.localizedMessage ?: "Export failed unexpectedly.")
        } finally {
            if (processed != null && !processed.isRecycled) processed.recycle()
            if (base != null && !base.isRecycled) base.recycle()
        }
    }
}
