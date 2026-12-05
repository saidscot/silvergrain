package com.silvergrain.studio.presets

import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.core.model.LightLeakStyle

enum class PresetCollection(val title: String) {
    CINEMATIC("Cinematic"),
    ANALOG_FILM("Analog Film"),
    PORTRAIT("Portrait"),
    LANDSCAPE("Landscape"),
    STREET("Street Photography"),
    ARCHITECTURE("Architecture"),
    BLACK_AND_WHITE("Black & White"),
    MOODY("Moody"),
    EDITORIAL("Editorial"),
    MINIMAL("Minimal"),
    VINTAGE("Vintage"),
    NIGHT("Night Photography")
}

data class StudioPreset(
    val id: String,
    val name: String,
    val collection: PresetCollection,
    val description: String,
    val parameters: EditParameters,
    val isCustom: Boolean = false
)

object BuiltinPresetCatalog {
    val presets: List<StudioPreset> = listOf(
        StudioPreset("p_cin_1", "Anamorphic Dusk", PresetCollection.CINEMATIC, "Teal shadows with warm tungsten highlights", EditParameters(contrast = 22f, highlights = -20f, shadows = 12f, saturation = -12f, vibrance = 20f, splitHighlightHue = 38f, splitHighlightSat = 32f, splitShadowHue = 198f, splitShadowSat = 36f, vignette = -24f, anamorphicFlare = 14f)),
        StudioPreset("p_cin_2", "Silver Screen", PresetCollection.CINEMATIC, "Theatrical midtones with soft highlight rolloff", EditParameters(contrast = 16f, highlights = -28f, blacks = 10f, saturation = -18f, clarity = 16f, filmGrain = 16f, vignette = -20f)),
        StudioPreset("p_cin_3", "Amber Projection", PresetCollection.CINEMATIC, "Warm copper cinema grading", EditParameters(temperature = 22f, tint = 6f, contrast = 20f, glow = 18f, vignette = -18f)),
        StudioPreset("p_cin_4", "Nordic Thriller", PresetCollection.CINEMATIC, "Desaturated slate atmosphere", EditParameters(temperature = -22f, contrast = 24f, saturation = -32f, dehaze = 18f, vignette = -26f)),
        StudioPreset("p_film_1", "Daylight 400", PresetCollection.ANALOG_FILM, "Clean 35mm emulsion curve", EditParameters(temperature = 10f, contrast = 10f, highlights = -18f, shadows = 16f, blacks = 10f, filmGrain = 22f)),
        StudioPreset("p_film_2", "Tungsten 800", PresetCollection.ANALOG_FILM, "Cool ambient balance with halation", EditParameters(temperature = -18f, contrast = 18f, glow = 22f, filmGrain = 28f)),
        StudioPreset("p_film_3", "Medium Format 160", PresetCollection.ANALOG_FILM, "Airy shadow lift and fine grain", EditParameters(exposureEv = 0.1f, highlights = -22f, shadows = 22f, filmGrain = 12f)),
        StudioPreset("p_film_4", "Slide Chrome", PresetCollection.ANALOG_FILM, "Deep reversal contrast", EditParameters(contrast = 28f, dehaze = 16f, vibrance = 22f, filmGrain = 16f)),
        StudioPreset("p_port_1", "Window Light", PresetCollection.PORTRAIT, "Balanced natural skin complexion", EditParameters(highlights = -20f, shadows = 18f, temperature = 6f, texture = -12f)),
        StudioPreset("p_port_2", "Sculpted Studio", PresetCollection.PORTRAIT, "Crisp key contrast and muted backdrop", EditParameters(contrast = 20f, clarity = 14f, sharpness = 22f, vignette = -24f)),
        StudioPreset("p_port_3", "Golden Skin", PresetCollection.PORTRAIT, "Sunlit amber radiance", EditParameters(temperature = 18f, glow = 16f, texture = -14f, vibrance = 14f)),
        StudioPreset("p_port_4", "Porcelain Matte", PresetCollection.PORTRAIT, "Lifted matte shadow curve", EditParameters(contrast = -12f, blacks = 18f, saturation = -20f)),
        StudioPreset("p_land_1", "Alpine Crisp", PresetCollection.LANDSCAPE, "Atmospheric dehaze and granite detail", EditParameters(dehaze = 22f, clarity = 24f, sharpness = 24f, vibrance = 22f)),
        StudioPreset("p_land_2", "Solstice Amber", PresetCollection.LANDSCAPE, "Golden hour horizon warmth", EditParameters(temperature = 22f, contrast = 18f, highlights = -20f, vibrance = 24f)),
        StudioPreset("p_land_3", "Misty Fjord", PresetCollection.LANDSCAPE, "Cool coastal stone and water tones", EditParameters(temperature = -14f, contrast = 16f, saturation = -14f)),
        StudioPreset("p_land_4", "Emerald Canopy", PresetCollection.LANDSCAPE, "Deep woodland shadows", EditParameters(highlights = -22f, shadows = 16f, clarity = 16f, vibrance = 18f)),
        StudioPreset("p_str_1", "35mm Reportage", PresetCollection.STREET, "Punchy documentary grit", EditParameters(contrast = 26f, clarity = 24f, saturation = -14f, filmGrain = 22f)),
        StudioPreset("p_str_2", "Asphalt & Chrome", PresetCollection.STREET, "Cool concrete neutrality", EditParameters(temperature = -12f, contrast = 22f, clarity = 28f, saturation = -24f)),
        StudioPreset("p_str_3", "Afternoon Crosswalk", PresetCollection.STREET, "Warm shadows with subtle fade", EditParameters(temperature = 14f, blacks = 12f, filmGrain = 18f)),
        StudioPreset("p_str_4", "Subway Fluorescent", PresetCollection.STREET, "Cool cyan-green transit light", EditParameters(temperature = -16f, tint = -16f, contrast = 24f, filmGrain = 26f)),
        StudioPreset("p_arch_1", "Brutalist Concrete", PresetCollection.ARCHITECTURE, "Sharp structural stone texture", EditParameters(clarity = 32f, texture = 24f, saturation = -34f)),
        StudioPreset("p_arch_2", "Glass Pavilion", PresetCollection.ARCHITECTURE, "Crisp sky and specular highlights", EditParameters(temperature = -10f, dehaze = 18f, clarity = 20f)),
        StudioPreset("p_arch_3", "Travertine Minimal", PresetCollection.ARCHITECTURE, "Warm stone shadow recovery", EditParameters(temperature = 10f, shadows = 20f, saturation = -22f)),
        StudioPreset("p_arch_4", "Steel Grid", PresetCollection.ARCHITECTURE, "Graphite monochrome geometry", EditParameters(monochrome = true, contrast = 32f, clarity = 34f)),
        StudioPreset("p_bw_1", "Tri-X Heritage", PresetCollection.BLACK_AND_WHITE, "Classic silver halide grain", EditParameters(monochrome = true, contrast = 28f, filmGrain = 34f)),
        StudioPreset("p_bw_2", "Selenium Darkroom", PresetCollection.BLACK_AND_WHITE, "Subtle plum shadow tone", EditParameters(monochrome = true, contrast = 24f, splitShadowHue = 255f, splitShadowSat = 16f)),
        StudioPreset("p_bw_3", "High Key Mist", PresetCollection.BLACK_AND_WHITE, "Luminous airy monochrome", EditParameters(monochrome = true, exposureEv = 0.35f, contrast = -10f, whites = 20f)),
        StudioPreset("p_bw_4", "Charcoal Noir", PresetCollection.BLACK_AND_WHITE, "Dramatic low-key contrast", EditParameters(monochrome = true, contrast = 46f, vignette = -36f)),
        StudioPreset("p_mood_1", "Obsidian Fog", PresetCollection.MOODY, "Deep muted greens and shadows", EditParameters(exposureEv = -0.2f, contrast = 18f, saturation = -30f, vignette = -28f)),
        StudioPreset("p_mood_2", "Velvet Shadow", PresetCollection.MOODY, "Matte shadow lift", EditParameters(blacks = 16f, saturation = -28f, clarity = 16f)),
        StudioPreset("p_mood_3", "Storm Front", PresetCollection.MOODY, "Cool overcast structure", EditParameters(temperature = -18f, dehaze = 24f, clarity = 26f)),
        StudioPreset("p_mood_4", "Quiet Dusk", PresetCollection.MOODY, "Restrained twilight tone", EditParameters(exposureEv = -0.2f, glow = 14f, saturation = -20f)),
        StudioPreset("p_edit_1", "Monograph Print", PresetCollection.EDITORIAL, "Refined magazine contrast", EditParameters(contrast = 18f, highlights = -16f, sharpness = 18f)),
        StudioPreset("p_edit_2", "Atelier Ivory", PresetCollection.EDITORIAL, "Warm paper highlights", EditParameters(temperature = 12f, shadows = 18f, saturation = -18f)),
        StudioPreset("p_edit_3", "Runway Crisp", PresetCollection.EDITORIAL, "High clarity studio contrast", EditParameters(contrast = 26f, clarity = 22f, sharpness = 24f)),
        StudioPreset("p_edit_4", "Gallery Velvet", PresetCollection.EDITORIAL, "Gentle tonal compression", EditParameters(highlights = -22f, shadows = 16f, filmGrain = 14f)),
        StudioPreset("p_min_1", "Clean Daylight", PresetCollection.MINIMAL, "Neutral white balance", EditParameters(exposureEv = 0.15f, shadows = 22f, highlights = -16f)),
        StudioPreset("p_min_2", "Soft Stone", PresetCollection.MINIMAL, "Low saturation matte", EditParameters(contrast = -8f, blacks = 16f, saturation = -30f)),
        StudioPreset("p_min_3", "Paper & Light", PresetCollection.MINIMAL, "Bright high-key balance", EditParameters(exposureEv = 0.25f, whites = 16f, saturation = -18f)),
        StudioPreset("p_min_4", "Pure Tone", PresetCollection.MINIMAL, "Subtle micro-contrast", EditParameters(clarity = 14f, texture = 10f)),
        StudioPreset("p_vin_1", "1974 Archive", PresetCollection.VINTAGE, "Aged amber fade and grain", EditParameters(temperature = 22f, blacks = 24f, saturation = -24f, filmGrain = 32f)),
        StudioPreset("p_vin_2", "Sunbleached Postcard", PresetCollection.VINTAGE, "Soft leak and matte shadows", EditParameters(blacks = 22f, lightLeakStyle = LightLeakStyle.AMBER, lightLeakIntensity = 24f)),
        StudioPreset("p_vin_3", "Sepia Silver", PresetCollection.VINTAGE, "Warm archival toning", EditParameters(monochrome = true, splitHighlightHue = 38f, splitHighlightSat = 28f, filmGrain = 26f)),
        StudioPreset("p_vin_4", "Super 8 Burn", PresetCollection.VINTAGE, "Retro warmth and edge burn", EditParameters(temperature = 18f, lightLeakStyle = LightLeakStyle.CRIMSON, lightLeakIntensity = 26f, filmGrain = 36f)),
        StudioPreset("p_night_1", "Rainy Neon", PresetCollection.NIGHT, "Cyan-amber night reflections", EditParameters(contrast = 26f, dehaze = 18f, vibrance = 28f, glow = 18f)),
        StudioPreset("p_night_2", "Midnight Tungsten", PresetCollection.NIGHT, "Balanced sodium streetlamps", EditParameters(temperature = -22f, contrast = 22f, noiseReduction = 24f)),
        StudioPreset("p_night_3", "Halation After Dark", PresetCollection.NIGHT, "Luminous night bloom", EditParameters(glow = 42f, anamorphicFlare = 20f, vignette = -22f)),
        StudioPreset("p_night_4", "Blue Hour Clarity", PresetCollection.NIGHT, "Low-noise twilight recovery", EditParameters(exposureEv = 0.2f, shadows = 26f, noiseReduction = 28f))
    )
}
