package com.silvergrain.studio.editor

import com.silvergrain.studio.core.model.AspectRatioPreset
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.core.model.LightLeakStyle
import com.silvergrain.studio.filters.UnifiedFilterRegistry
import com.silvergrain.studio.presets.BuiltinPresetCatalog
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EditorSnapshotTest {

    @Test
    fun `neutral snapshot returns default neutral parameters`() {
        val snapshot = EditorSnapshot()
        assertEquals(EditParameters(), snapshot.effectiveParameters())
    }

    @Test
    fun `manual adjustments without active preset pass through verbatim`() {
        val manual = EditParameters(
            exposureEv = 0.75f,
            brightness = 18f,
            contrast = 22f,
            saturation = -15f,
            temperature = 25f,
            tint = -8f,
            highlights = -30f,
            shadows = 35f,
            sharpness = 40f,
            clarity = 28f,
            vignette = -45f,
            filmGrain = 20f,
            rotate90 = 90,
            flipH = true,
            flipV = false,
            aspectPreset = AspectRatioPreset.FOUR_FIVE
        )
        val snapshot = EditorSnapshot(manualParameters = manual)
        assertEquals(manual, snapshot.effectiveParameters())
    }

    @Test
    fun `preset intensity zero leaves manual edits unchanged`() {
        val preset = BuiltinPresetCatalog.presets.first()
        val manual = EditParameters(exposureEv = 0.4f, contrast = 15f, rotate90 = 180)
        val snapshot = EditorSnapshot(
            manualParameters = manual,
            activePresetId = preset.id,
            activePresetName = preset.name,
            activePresetParameters = preset.parameters,
            presetIntensity = 0
        )
        assertEquals(manual, snapshot.effectiveParameters())
    }

    @Test
    fun `preset blends proportionally at fifty and hundred percent while preserving manual edits and geometry`() {
        val presetParams = EditParameters(
            exposureEv = 0.6f,
            contrast = 30f,
            temperature = 20f,
            sharpness = 24f,
            vignette = -40f,
            splitHighlightHue = 42f,
            splitHighlightSat = 30f,
            lightLeakStyle = LightLeakStyle.AMBER,
            lightLeakIntensity = 40f
        )
        val manual = EditParameters(
            exposureEv = 0.2f,
            contrast = 10f,
            rotate90 = 270,
            flipH = true,
            flipV = true,
            aspectPreset = AspectRatioPreset.SQUARE
        )

        val half = EditorSnapshot(
            manualParameters = manual,
            activePresetId = "test_preset",
            activePresetName = "Test Preset",
            activePresetParameters = presetParams,
            presetIntensity = 50
        ).effectiveParameters()

        assertEquals(0.5f, half.exposureEv, 0.001f)
        assertEquals(25f, half.contrast, 0.001f)
        assertEquals(10f, half.temperature, 0.001f)
        assertEquals(12f, half.sharpness, 0.001f)
        assertEquals(-20f, half.vignette, 0.001f)
        assertEquals(15f, half.splitHighlightSat, 0.001f)
        assertEquals(LightLeakStyle.AMBER, half.lightLeakStyle)
        assertEquals(20f, half.lightLeakIntensity, 0.001f)
        assertEquals(270, half.rotate90)
        assertTrue(half.flipH)
        assertTrue(half.flipV)
        assertEquals(AspectRatioPreset.SQUARE, half.aspectPreset)

        val full = EditorSnapshot(
            manualParameters = manual,
            activePresetId = "test_preset",
            activePresetName = "Test Preset",
            activePresetParameters = presetParams,
            presetIntensity = 100
        ).effectiveParameters()

        assertEquals(0.8f, full.exposureEv, 0.001f)
        assertEquals(40f, full.contrast, 0.001f)
        assertEquals(20f, full.temperature, 0.001f)
        assertEquals(24f, full.sharpness, 0.001f)
        assertEquals(-40f, full.vignette, 0.001f)
    }

    @Test
    fun `monochrome filter progressively desaturates and enables monochrome at full intensity`() {
        val bwFilter = UnifiedFilterRegistry.allFilters.first { it.parameters.monochrome }
        val half = EditorSnapshot(
            manualParameters = EditParameters(),
            activePresetId = bwFilter.id,
            activePresetName = bwFilter.name,
            activePresetParameters = bwFilter.parameters,
            presetIntensity = 50
        ).effectiveParameters()

        assertFalse(half.monochrome)
        assertEquals(-50f, half.saturation, 0.001f)

        val full = EditorSnapshot(
            manualParameters = EditParameters(),
            activePresetId = bwFilter.id,
            activePresetName = bwFilter.name,
            activePresetParameters = bwFilter.parameters,
            presetIntensity = 100
        ).effectiveParameters()

        assertTrue(full.monochrome)
        assertEquals(-100f, full.saturation, 0.001f)
    }

    @Test
    fun `all builtin presets and unified filters have unique ids and non empty names`() {
        assertEquals(48, BuiltinPresetCatalog.presets.size)
        assertEquals(500, UnifiedFilterRegistry.allFilters.size)
        assertEquals(
            BuiltinPresetCatalog.presets.size,
            BuiltinPresetCatalog.presets.map { it.id }.toSet().size
        )
        assertEquals(
            UnifiedFilterRegistry.allFilters.size,
            UnifiedFilterRegistry.allFilters.map { it.id }.toSet().size
        )
        assertTrue(BuiltinPresetCatalog.presets.all { it.name.isNotBlank() })
        assertTrue(UnifiedFilterRegistry.allFilters.all { it.name.isNotBlank() })
    }
}
