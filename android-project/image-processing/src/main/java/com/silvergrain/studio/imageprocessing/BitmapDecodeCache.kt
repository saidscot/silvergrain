package com.silvergrain.studio.imageprocessing

import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.annotation.DrawableRes

/**
 * Memory-bounded bitmap decode & LRU cache.
 * Decodes local drawables (such as the optimized WebP Home hero) at the exact
 * target display dimensions using inSampleSize to avoid full-resolution heap spikes
 * and prevent repeated image decoding during Compose recompositions.
 */
object BitmapDecodeCache {

    private val maxCacheKb: Int = ((Runtime.getRuntime().maxMemory() / 1024L).toInt() / 8)
        .coerceIn(8 * 1024, 32 * 1024)

    private val memoryCache = object : LruCache<String, Bitmap>(maxCacheKb) {
        override fun sizeOf(key: String, bitmap: Bitmap): Int {
            return (bitmap.byteCount / 1024).coerceAtLeast(1)
        }
    }

    fun decodeSampledDrawable(
        resources: Resources,
        @DrawableRes resId: Int,
        reqWidth: Int,
        reqHeight: Int
    ): Bitmap? {
        val safeW = reqWidth.coerceAtLeast(64)
        val safeH = reqHeight.coerceAtLeast(64)
        val cacheKey = "res_${resId}_${safeW}x${safeH}"
        memoryCache.get(cacheKey)?.let { cached ->
            if (!cached.isRecycled) return cached
        }

        val boundsOpts = BitmapFactory.Options().apply {
            inJustDecodeBounds = true
        }
        BitmapFactory.decodeResource(resources, resId, boundsOpts)

        val decodeOpts = BitmapFactory.Options().apply {
            inSampleSize = calculateInSampleSize(boundsOpts, safeW, safeH)
            inPreferredConfig = Bitmap.Config.RGB_565
        }
        val decoded = BitmapFactory.decodeResource(resources, resId, decodeOpts)
        if (decoded != null) {
            memoryCache.put(cacheKey, decoded)
        }
        return decoded
    }

    fun calculateInSampleSize(
        options: BitmapFactory.Options,
        reqWidth: Int,
        reqHeight: Int
    ): Int {
        val height = options.outHeight
        val width = options.outWidth
        var inSampleSize = 1
        if (height > reqHeight || width > reqWidth) {
            val halfHeight = height / 2
            val halfWidth = width / 2
            while ((halfHeight / inSampleSize) >= reqHeight && (halfWidth / inSampleSize) >= reqWidth) {
                inSampleSize *= 2
            }
        }
        return inSampleSize.coerceAtLeast(1)
    }

    fun trimOnLowMemory() {
        memoryCache.evictAll()
    }
}
