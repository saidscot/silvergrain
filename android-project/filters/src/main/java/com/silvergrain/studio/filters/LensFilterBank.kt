package com.silvergrain.studio.filters

import com.silvergrain.studio.core.model.EditParameters

data class LiveLensFilter(
    val id: String,
    val name: String,
    val category: FilterCategory,
    val parameters: EditParameters
)

object LensFilterBank {
    val allFilters: List<LiveLensFilter> = listOf(
        LiveLensFilter("none", "Optical Neutral", FilterCategory.NATURE_LANDSCAPE, EditParameters()),
        LiveLensFilter("cin_hollywood", "Hollywood", FilterCategory.CINEMATIC_MOVIE, EditParameters(contrast = 22f, highlights = -14f, shadows = 10f, temperature = 8f, splitHighlightHue = 40f, splitHighlightSat = 24f, splitShadowHue = 205f, splitShadowSat = 26f, vignette = -22f)),
        LiveLensFilter("cin_teal_orange", "Teal & Orange", FilterCategory.CINEMATIC_MOVIE, EditParameters(contrast = 20f, vibrance = 24f, splitHighlightHue = 34f, splitHighlightSat = 38f, splitShadowHue = 192f, splitShadowSat = 42f, vignette = -18f)),
        LiveLensFilter("cin_moody", "Moody Cinema", FilterCategory.CINEMATIC_MOVIE, EditParameters(exposureEv = -0.25f, contrast = 18f, saturation = -28f, clarity = 18f, vignette = -30f)),
        LiveLensFilter("cin_drama", "Film Drama", FilterCategory.CINEMATIC_MOVIE, EditParameters(contrast = 32f, clarity = 24f, anamorphicFlare = 22f, vignette = -28f)),
        LiveLensFilter("cin_warm", "Cinematic Warm", FilterCategory.CINEMATIC_MOVIE, EditParameters(temperature = 22f, glow = 18f, contrast = 14f)),
        LiveLensFilter("cin_cold", "Cinematic Cold", FilterCategory.CINEMATIC_MOVIE, EditParameters(temperature = -24f, contrast = 18f, saturation = -16f)),
        LiveLensFilter("film_analog", "Analog Film", FilterCategory.VINTAGE_ANALOG_FILM, EditParameters(contrast = 12f, blacks = 8f, filmGrain = 22f, vibrance = 14f)),
        LiveLensFilter("film_vintage_35", "Vintage 35mm", FilterCategory.VINTAGE_ANALOG_FILM, EditParameters(temperature = 14f, blacks = 16f, saturation = -18f, filmGrain = 28f)),
        LiveLensFilter("film_retro", "Retro Film", FilterCategory.VINTAGE_ANALOG_FILM, EditParameters(temperature = 18f, tint = -8f, filmGrain = 26f)),
        LiveLensFilter("film_warm", "Warm Film", FilterCategory.VINTAGE_ANALOG_FILM, EditParameters(temperature = 20f, shadows = 16f, filmGrain = 18f)),
        LiveLensFilter("film_faded", "Faded Film", FilterCategory.VINTAGE_ANALOG_FILM, EditParameters(contrast = -18f, blacks = 22f, saturation = -22f, filmGrain = 20f)),
        LiveLensFilter("film_grain", "Grain Film", FilterCategory.VINTAGE_ANALOG_FILM, EditParameters(contrast = 22f, clarity = 16f, filmGrain = 48f)),
        LiveLensFilter("port_natural", "Natural Skin", FilterCategory.PORTRAIT_SKIN, EditParameters(highlights = -18f, shadows = 14f, texture = -12f, vibrance = 12f)),
        LiveLensFilter("port_soft", "Soft Portrait", FilterCategory.PORTRAIT_SKIN, EditParameters(exposureEv = 0.15f, glow = 20f, texture = -18f)),
        LiveLensFilter("port_warm", "Warm Portrait", FilterCategory.PORTRAIT_SKIN, EditParameters(temperature = 18f, highlights = -16f, vibrance = 14f)),
        LiveLensFilter("port_studio", "Studio Portrait", FilterCategory.PORTRAIT_SKIN, EditParameters(contrast = 18f, clarity = 14f, sharpness = 20f, vignette = -22f)),
        LiveLensFilter("cre_dreamy", "Dreamy", FilterCategory.CREATIVE_SPECIAL_EFFECTS, EditParameters(glow = 44f, contrast = -12f)),
        LiveLensFilter("cre_glow", "Glow", FilterCategory.CREATIVE_SPECIAL_EFFECTS, EditParameters(glow = 58f, vibrance = 18f)),
        LiveLensFilter("cre_neon", "Neon", FilterCategory.CREATIVE_SPECIAL_EFFECTS, EditParameters(contrast = 28f, vibrance = 42f, chromaticAberration = 22f)),
        LiveLensFilter("cre_matte", "Matte", FilterCategory.CREATIVE_SPECIAL_EFFECTS, EditParameters(contrast = -16f, blacks = 28f, saturation = -24f)),
        LiveLensFilter("cre_high_contrast", "High Contrast", FilterCategory.CREATIVE_SPECIAL_EFFECTS, EditParameters(contrast = 46f, clarity = 28f, dehaze = 22f)),
        LiveLensFilter("mono_classic", "Classic B&W", FilterCategory.BLACK_AND_WHITE, EditParameters(monochrome = true, contrast = 18f, filmGrain = 18f)),
        LiveLensFilter("mono_noir", "Noir", FilterCategory.BLACK_AND_WHITE, EditParameters(monochrome = true, exposureEv = -0.2f, contrast = 44f, vignette = -34f)),
        LiveLensFilter("mono_silver", "Silver", FilterCategory.BLACK_AND_WHITE, EditParameters(monochrome = true, contrast = 12f, whites = 18f, sharpness = 18f)),
        LiveLensFilter("mono_dramatic", "Dramatic Mono", FilterCategory.BLACK_AND_WHITE, EditParameters(monochrome = true, contrast = 36f, clarity = 38f, filmGrain = 28f)),
        LiveLensFilter("nat_golden", "Golden Hour", FilterCategory.SUNLIGHT_GOLDEN_HOUR, EditParameters(temperature = 26f, vibrance = 20f, glow = 14f)),
        LiveLensFilter("nat_sunset", "Sunset", FilterCategory.SUNLIGHT_GOLDEN_HOUR, EditParameters(temperature = 24f, tint = 18f, vibrance = 26f)),
        LiveLensFilter("nat_summer", "Summer", FilterCategory.SUNLIGHT_GOLDEN_HOUR, EditParameters(exposureEv = 0.15f, temperature = 10f, vibrance = 22f)),
        LiveLensFilter("nat_autumn", "Autumn", FilterCategory.NATURE_LANDSCAPE, EditParameters(temperature = 16f, contrast = 14f)),
        LiveLensFilter("nat_winter", "Cool Winter", FilterCategory.NATURE_LANDSCAPE, EditParameters(temperature = -20f, whites = 14f, saturation = -14f))
    )
}
