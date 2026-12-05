package com.silvergrain.studio.core

import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.core.model.HslBand
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

class EditParametersTest {
    @Test
    fun defaultParametersStartNeutral() {
        val params = EditParameters()
        assertEquals(0f, params.exposureEv, 0.001f)
        assertEquals(0f, params.contrast, 0.001f)
        assertFalse(params.monochrome)
        assertEquals(HslBand.entries.size, params.hsl.size)
    }
}
