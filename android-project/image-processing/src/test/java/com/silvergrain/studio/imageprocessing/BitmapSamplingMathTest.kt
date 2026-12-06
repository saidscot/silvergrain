package com.silvergrain.studio.imageprocessing

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BitmapSamplingMathTest {

    @Test
    fun `small image does not downsample or upscale`() {
        assertEquals(1, BitmapSamplingMath.computeInSampleSize(640, 480, 1280))
        assertEquals(640 to 480, BitmapSamplingMath.computeTargetDimensions(640, 480, 1280))
    }

    @Test
    fun `high resolution 50MP JPEG subsamples cleanly to prevent OOM`() {
        val sampleSize = BitmapSamplingMath.computeInSampleSize(8160, 6120, 1280)
        assertEquals(4, sampleSize)
        val (tw, th) = BitmapSamplingMath.computeTargetDimensions(8160, 6120, 1280)
        assertEquals(1280, tw)
        assertEquals(960, th)
    }

    @Test
    fun `portrait image scales longest vertical edge proportionally`() {
        val (tw, th) = BitmapSamplingMath.computeTargetDimensions(3024, 4032, 1280)
        assertEquals(960, tw)
        assertEquals(1280, th)
    }

    @Test
    fun `extreme panorama stays bounded without zero dimensions`() {
        val (tw, th) = BitmapSamplingMath.computeTargetDimensions(24000, 100, 1280)
        assertEquals(1280, tw)
        assertTrue(th >= 1)
    }

    @Test
    fun `invalid source dimensions return safe minimum bounds`() {
        assertEquals(1, BitmapSamplingMath.computeInSampleSize(0, 0, 1280))
        assertEquals(1 to 1, BitmapSamplingMath.computeTargetDimensions(0, -5, 1280))
    }
}
