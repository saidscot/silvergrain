package com.silvergrain.studio.core.model

import android.net.Uri

enum class HslBand { RED, ORANGE, YELLOW, GREEN, AQUA, BLUE, PURPLE, MAGENTA }

enum class LightLeakStyle { NONE, AMBER, CRIMSON, PRISM, VINTAGE }

enum class AspectRatioPreset(val ratio: Float?) {
    FREE(null),
    SQUARE(1f),
    FOUR_THREE(4f / 3f),
    THREE_TWO(3f / 2f),
    SIXTEEN_NINE(16f / 9f),
    FOUR_FIVE(4f / 5f),
    NINE_SIXTEEN(9f / 16f)
}

data class HslAdjustment(
    val hue: Float = 0f,
    val saturation: Float = 0f,
    val luminance: Float = 0f
)

data class CurvePoint(val x: Float, val y: Float)

data class EditParameters(
    val exposureEv: Float = 0f,
    val brightness: Float = 0f,
    val contrast: Float = 0f,
    val highlights: Float = 0f,
    val shadows: Float = 0f,
    val whites: Float = 0f,
    val blacks: Float = 0f,
    val temperature: Float = 0f,
    val tint: Float = 0f,
    val saturation: Float = 0f,
    val vibrance: Float = 0f,
    val sharpness: Float = 0f,
    val clarity: Float = 0f,
    val texture: Float = 0f,
    val dehaze: Float = 0f,
    val noiseReduction: Float = 0f,
    val filmGrain: Float = 0f,
    val monochrome: Boolean = false,
    val hsl: Map<HslBand, HslAdjustment> = HslBand.entries.associateWith { HslAdjustment() },
    val splitHighlightHue: Float = 42f,
    val splitHighlightSat: Float = 0f,
    val splitShadowHue: Float = 215f,
    val splitShadowSat: Float = 0f,
    val splitBalance: Float = 0f,
    val masterCurve: List<CurvePoint> = listOf(CurvePoint(0f, 0f), CurvePoint(0.5f, 0.5f), CurvePoint(1f, 1f)),
    val blackPoint: Float = 0f,
    val midtoneGamma: Float = 1.0f,
    val whitePoint: Float = 255f,
    val vignette: Float = 0f,
    val lensBlur: Float = 0f,
    val glow: Float = 0f,
    val chromaticAberration: Float = 0f,
    val lensDistortion: Float = 0f,
    val lightLeakStyle: LightLeakStyle = LightLeakStyle.NONE,
    val lightLeakIntensity: Float = 0f,
    val anamorphicFlare: Float = 0f,
    val rotate90: Int = 0,
    val straightenDeg: Float = 0f,
    val flipH: Boolean = false,
    val flipV: Boolean = false,
    val perspectiveX: Float = 0f,
    val perspectiveY: Float = 0f,
    val aspectPreset: AspectRatioPreset = AspectRatioPreset.FREE
)

data class ExifSummary(
    val make: String? = null,
    val model: String? = null,
    val iso: String? = null,
    val shutterSpeed: String? = null,
    val aperture: String? = null,
    val focalLength: String? = null,
    val dateTaken: String? = null
)

data class StudioPhotoRecord(
    val id: String,
    val contentUri: Uri,
    val displayName: String,
    val width: Int,
    val height: Int,
    val dateModifiedEpochSec: Long,
    val bucketName: String,
    val isFavorite: Boolean = false,
    val exif: ExifSummary = ExifSummary()
)
