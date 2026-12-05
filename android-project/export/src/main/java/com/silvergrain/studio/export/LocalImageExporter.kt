package com.silvergrain.studio.export

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.provider.MediaStore
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.effects.CreativeEffectsEngine
import com.silvergrain.studio.imageprocessing.LocalBitmapEngine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

enum class ExportFormat(val mime: String, val ext: String, val compressFormat: Bitmap.CompressFormat) {
    JPEG("image/jpeg", "jpg", Bitmap.CompressFormat.JPEG),
    PNG("image/png", "png", Bitmap.CompressFormat.PNG)
}

class LocalImageExporter(private val context: Context) {

    suspend fun exportToMediaStore(
        sourceUri: Uri,
        params: EditParameters,
        format: ExportFormat,
        jpegQuality: Int,
        maxEdgePx: Int = 4096
    ): Uri? = withContext(Dispatchers.IO) {
        val base = LocalBitmapEngine.decodeSampledBitmap(context.contentResolver, sourceUri, maxEdgePx)
            ?: return@withContext null
        val processed = CreativeEffectsEngine.applyOpticalEffectsAndTransform(base, params)
        if (processed != base) base.recycle()

        val name = "Silvergrain_${System.currentTimeMillis()}.${format.ext}"
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, format.mime)
            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Silvergrain/Exports")
        }

        val outUri = context.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
            ?: return@withContext null

        context.contentResolver.openOutputStream(outUri)?.use { stream ->
            processed.compress(format.compressFormat, jpegQuality.coerceIn(10, 100), stream)
        }
        processed.recycle()
        outUri
    }
}
