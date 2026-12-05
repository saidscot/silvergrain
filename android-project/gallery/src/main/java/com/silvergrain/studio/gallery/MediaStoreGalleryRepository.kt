package com.silvergrain.studio.gallery

import android.content.ContentResolver
import android.content.ContentUris
import android.provider.MediaStore
import com.silvergrain.studio.core.model.StudioPhotoRecord
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MediaStoreGalleryRepository(private val resolver: ContentResolver) {

    suspend fun queryDevicePhotos(limit: Int = 200): List<StudioPhotoRecord> =
        withContext(Dispatchers.IO) {
            val result = mutableListOf<StudioPhotoRecord>()
            val projection = arrayOf(
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DISPLAY_NAME,
                MediaStore.Images.Media.WIDTH,
                MediaStore.Images.Media.HEIGHT,
                MediaStore.Images.Media.DATE_MODIFIED,
                MediaStore.Images.Media.BUCKET_DISPLAY_NAME
            )
            val sort = "${MediaStore.Images.Media.DATE_MODIFIED} DESC"

            resolver.query(
                MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                projection,
                null,
                null,
                sort
            )?.use { cursor ->
                val idCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media._ID)
                val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DISPLAY_NAME)
                val widthCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.WIDTH)
                val heightCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.HEIGHT)
                val dateCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_MODIFIED)
                val bucketCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.BUCKET_DISPLAY_NAME)

                while (cursor.moveToNext() && result.size < limit) {
                    val id = cursor.getLong(idCol)
                    val uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
                    result += StudioPhotoRecord(
                        id = id.toString(),
                        contentUri = uri,
                        displayName = cursor.getString(nameCol) ?: "Photo",
                        width = cursor.getInt(widthCol),
                        height = cursor.getInt(heightCol),
                        dateModifiedEpochSec = cursor.getLong(dateCol),
                        bucketName = cursor.getString(bucketCol) ?: "Camera"
                    )
                }
            }
            result
        }
}
