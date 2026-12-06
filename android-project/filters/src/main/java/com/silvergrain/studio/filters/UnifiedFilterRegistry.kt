package com.silvergrain.studio.filters

import com.silvergrain.studio.core.model.EditParameters
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

enum class FilterCategory(val id: String, val displayName: String, val targetCount: Int) {
    NATURE_LANDSCAPE("nature_landscape", "Nature & Landscape", 40),
    SUNLIGHT_GOLDEN_HOUR("sunlight_golden_hour", "Sunlight & Golden Hour", 40),
    CINEMATIC_MOVIE("cinematic_movie", "Cinematic", 40),
    VINTAGE_ANALOG_FILM("vintage_analog_film", "Film & Vintage", 40),
    PORTRAIT_SKIN("portrait_skin", "Portrait & Beauty", 40),
    BLACK_AND_WHITE("black_and_white", "Black & White", 30),
    WARM_COOL_STYLES("warm_cool_styles", "Warm & Cool", 30),
    PASTEL_DREAMY("pastel_dreamy", "Pastel & Dreamy", 30),
    MOODY_DARK("moody_dark", "Moody & Dark", 30),
    STREET_URBAN("street_urban", "Street & Urban", 30),
    NIGHT_NEON("night_neon", "Night & Neon", 30),
    FOOD_PRODUCT("food_product", "Food & Product", 25),
    ARCHITECTURE_INTERIOR("architecture_interior", "Architecture & Interior", 25),
    TRAVEL_ADVENTURE("travel_adventure", "Travel & Adventure", 25),
    CREATIVE_SPECIAL_EFFECTS("creative_special_effects", "Creative Effects", 45)
}

enum class FilterSortOption(val label: String) {
    DEFAULT("Default"),
    ALPHABETICAL_AZ("Alphabetical A–Z"),
    MOST_RECENT("Most recently used"),
    FAVORITES_FIRST("Favorites first"),
    CATEGORY("Category"),
    RECENTLY_ADDED("Recently added")
}

data class SubcategoryCount(val name: String, val count: Int)

data class FilterAuditReport(
    val totalFilters: Int,
    val categoryCount: Int,
    val subcategoryCount: Int,
    val uncategorizedCount: Int,
    val duplicateIdCount: Int,
    val sharedNameGroups: Map<String, List<String>>
)

data class UnifiedFilter(
    val id: String,
    val name: String,
    val category: FilterCategory,
    val parameters: EditParameters,
    val subcategory: String = "",
    val keywords: List<String> = emptyList(),
    val description: String = "",
    val orderIndex: Int = 0,
    val isCustom: Boolean = false
)

/**
 * Single unified filter-blending engine shared by BOTH Live Camera and Photo Editor.
 * Performs lightweight pure parametric interpolation without allocating bitmaps or shaders.
 */
object FilterBlender {
    fun blend(base: EditParameters, filter: EditParameters, intensityPercent: Int): EditParameters {
        val t = (intensityPercent.coerceIn(0, 100)) / 100f
        if (t <= 0f) return base
        return base.copy(
            exposureEv = base.exposureEv + filter.exposureEv * t,
            brightness = base.brightness + filter.brightness * t,
            contrast = base.contrast + filter.contrast * t,
            highlights = base.highlights + filter.highlights * t,
            shadows = base.shadows + filter.shadows * t,
            whites = base.whites + filter.whites * t,
            blacks = base.blacks + filter.blacks * t,
            temperature = base.temperature + filter.temperature * t,
            tint = base.tint + filter.tint * t,
            saturation = if (filter.monochrome) {
                base.saturation + (-100f - base.saturation) * t
            } else {
                base.saturation + filter.saturation * t
            },
            vibrance = base.vibrance + filter.vibrance * t,
            sharpness = base.sharpness + filter.sharpness * t,
            clarity = base.clarity + filter.clarity * t,
            dehaze = base.dehaze + filter.dehaze * t,
            filmGrain = base.filmGrain + filter.filmGrain * t,
            vignette = base.vignette + filter.vignette * t,
            glow = base.glow + filter.glow * t,
            splitHighlightHue = if (filter.splitHighlightSat > 0f) filter.splitHighlightHue else base.splitHighlightHue,
            splitHighlightSat = base.splitHighlightSat + filter.splitHighlightSat * t,
            splitShadowHue = if (filter.splitShadowSat > 0f) filter.splitShadowHue else base.splitShadowHue,
            splitShadowSat = base.splitShadowSat + filter.splitShadowSat * t,
            lightLeakStyle = if (filter.lightLeakIntensity > 0f) filter.lightLeakStyle else base.lightLeakStyle,
            lightLeakIntensity = base.lightLeakIntensity + filter.lightLeakIntensity * t,
            monochrome = filter.monochrome && t >= 0.99f
        )
    }
}

/**
 * Central offline registry of 500 distinct, individually parameterized filters
 * shared identically by CameraScreen, EditorViewModel, and Presets library.
 */
object UnifiedFilterRegistry {

    val opticalNeutral = UnifiedFilter(
        id = "optical_neutral",
        name = "Original",
        category = FilterCategory.NATURE_LANDSCAPE,
        parameters = EditParameters()
    )

    private val categoryNames: Map<FilterCategory, List<String>> = mapOf(
        FilterCategory.SUNLIGHT_GOLDEN_HOUR to listOf(
            "Golden Sun", "Golden Hour", "Golden Sunset", "Soft Sunlight", "Warm Sunrise",
            "Summer Glow", "Sun Kissed", "Morning Light", "Evening Sun", "Golden Dream",
            "Amber Light", "Sunset Bliss", "Solar Warmth", "Honey Sun", "Golden Skin",
            "Summer Afternoon", "Orange Sun", "Radiant Day", "Sun Flare", "Soft Golden",
            "Warm Horizon", "Desert Sun", "Golden Memories", "Tropical Sun", "Peach Light",
            "Sunlit Garden", "Golden Beach", "Sun Glow", "Summer Romance", "Sunset Magic",
            "Warm Daylight", "Golden Sky", "Sunbeam", "Late Afternoon", "Vintage Sunshine",
            "Bright Summer", "Golden Film", "Sunset Portrait", "Warm Nature", "Sunlight Dream"
        ),
        FilterCategory.NATURE_LANDSCAPE to listOf(
            "Deep Forest", "Fresh Nature", "Emerald Valley", "Mountain Air", "Wilderness",
            "Pine Shadows", "Green Meadow", "Autumn Leaves", "Earth Tones", "Misty Forest",
            "Nordic Landscape", "Clear Sky", "Alpine Crisp", "Natural Greens", "River Mist",
            "Ocean Breeze", "Tropical Forest", "Soft Earth", "Wild Moss", "Forest Light",
            "Highland Mist", "National Park", "Nature Film", "Spring Bloom", "Summer Foliage",
            "Autumn Gold", "Winter Frost", "Earthy Mood", "Valley Morning", "Jungle Depth",
            "Canyon Warmth", "Coastal Air", "Sunset Mountains", "Organic Green", "Woodland",
            "Pure Landscape", "Rainforest", "Quiet Nature", "Horizon Blue", "Green Harmony"
        ),
        FilterCategory.CINEMATIC_MOVIE to listOf(
            "Teal & Orange", "Blockbuster", "Anamorphic Blue", "Cinema Classic", "Hollywood Warm",
            "Film Noir Color", "Indie Cinema", "Director's Cut", "Wide Screen", "Drama Tone",
            "Action Contrast", "Epic Cinema", "Silver Screen", "Modern Film", "Moody Cinema",
            "Sci-Fi Cold", "Thriller Dark", "Romance Soft", "Documentary Real", "Cinema Gold",
            "Desert Cinema", "Urban Cinema", "Neo Noir", "Cyber Cinema", "Retro Cinema",
            "Theater Grade", "Cinematic Shadows", "Muted Cinema", "Deep Cinema", "Dark Teal",
            "Golden Cinema", "Cinematic Fade", "Movie Poster", "Film Studio", "Dramatic Sky",
            "Night Cinema", "Festival Film", "Classic 35mm Cinema", "Soft Movie Tone", "Cinema Master"
        ),
        FilterCategory.VINTAGE_ANALOG_FILM to listOf(
            "Kodak Warm", "Fuji Greens", "Portra Soft", "Cinestill Glow", "Analog 1970",
            "Retro 1980", "Film 1990", "Old Camera", "Faded Film", "Dusty Vintage",
            "Warm Polaroid", "Instant Film", "Classic Negative", "Soft Grain", "Heavy Grain",
            "Sepia Nostalgia", "Vintage Fade", "Retro Warmth", "Antique Photo", "Nostalgic Tone",
            "Old Magazine", "Retro Summer", "Analog Memories", "Warm Matte", "Vintage Portrait",
            "Classic Print", "Agfa Tone", "Retro Daylight", "Lomo Color", "Cross Process",
            "Faded Memories", "Warm Retro", "Film Archive", "Soft Negative", "Old Postcard",
            "Vintage Travel", "Retro Glow", "Analog Sunset", "Film Dust", "Heritage Film"
        ),
        FilterCategory.PORTRAIT_SKIN to listOf(
            "Natural Skin", "Soft Portrait", "Studio Glow", "Editorial Portrait", "Clean Beauty",
            "Warm Portrait", "Porcelain Soft", "Golden Portrait", "Matte Portrait", "Fashion Studio",
            "Soft Contrast Portrait", "Intimate Light", "Classic Portrait", "Modern Beauty", "Creamy Skin",
            "Gentle Light", "Portrait Film", "Pure Portrait", "Soft Studio", "Velvet Skin",
            "Daylight Portrait", "Window Light", "Editorial Matte", "Elegant Portrait", "Warm Studio",
            "Minimal Portrait", "Portrait Fresh", "Soft Shadows", "Airy Portrait", "Natural Glow",
            "Magazine Cover", "Portrait Warmth", "Timeless Portrait", "Soft Focus Portrait", "Luxury Portrait",
            "Clear Portrait", "Portrait Harmony", "Fine Art Portrait", "Neutral Portrait", "Portrait Pro"
        ),
        FilterCategory.BLACK_AND_WHITE to listOf(
            "Classic B&W", "Silver Gelatin", "High Contrast B&W", "Soft Monochrome", "Noir Shadows",
            "Leica Mono", "Tri-X Grain", "Ilford Classic", "Matte Black", "Deep Blacks",
            "Crisp Monochrome", "Street B&W", "Portrait B&W", "Fine Art Mono", "Newspaper Print",
            "Faded Mono", "Darkroom Classic", "Pure Silver", "Dramatic B&W", "Minimal B&W",
            "Warm Selenium", "Cool Platinum", "Architectural B&W", "Documentary Mono", "Low Key B&W",
            "High Key B&W", "Soft Film B&W", "Vintage Mono", "Sharp Mono", "Timeless B&W"
        ),
        FilterCategory.PASTEL_DREAMY to listOf(
            "Soft Pastel", "Cotton Candy", "Peach Dream", "Lavender Mist", "Pink Cloud",
            "Creamy Light", "Airy White", "Pastel Morning", "Dream Glow", "Soft Blush",
            "Baby Blue", "Mint Breeze", "Fairy Light", "Romantic Haze", "Spring Pastel",
            "Dreamy Film", "Milky Matte", "Cloud Nine", "Sweet Summer", "Pastel Rose",
            "Warm Cream", "Soft Lilac", "Light & Airy", "Pastel Sunset", "Ethereal Glow",
            "Delicate Tone", "Whisper Light", "Pastel Sky", "Soft Whisper", "Dreamscape"
        ),
        FilterCategory.MOODY_DARK to listOf(
            "Dark Forest", "Moody Matte", "Shadow Depth", "Stormy Sky", "Deep Charcoal",
            "Rainy Mood", "Gothic Tone", "Dark Earth", "Muted Shadows", "Midnight Mood",
            "Cold Shadow", "Dark Minimal", "Foggy Mood", "Deep Slate", "Moody Green",
            "Moody Brown", "Dark Coffee", "Obsidian", "Velvet Dark", "Dramatic Fade",
            "Heavy Atmosphere", "Low Light Mood", "Dark Editorial", "Autumn Mood", "Winter Mood",
            "Silent Shadow", "Deep Dusk", "Moody Film", "Shadow Whisper", "Dark Studio"
        ),
        FilterCategory.STREET_URBAN to listOf(
            "Concrete Grit", "Urban Chrome", "City Rush", "Metro Shadows", "Asphalt Tone",
            "Subway Light", "Downtown", "Street Film", "Raw Urban", "Steel Blue",
            "Industrial", "Street Contrast", "Urban Warmth", "City Dusk", "Pavement",
            "Neon Street", "City Rain", "Tokyo Street", "New York Grit", "London Fog",
            "Paris Street", "Berlin Concrete", "Urban Minimal", "Street Classic", "Alley Shadow",
            "Crosswalk", "Urban Fade", "City Pulse", "Street Drama", "Urban Pro"
        ),
        FilterCategory.NIGHT_NEON to listOf(
            "Cyberpunk", "Tokyo Night", "Neon Pink", "Electric Blue", "Midnight Glow",
            "Night City", "Purple Haze", "Laser Lights", "Neon Rain", "After Hours",
            "Dark Neon", "Synthwave", "Ultraviolet", "Night Pulse", "Blade Glow",
            "Neon Contrast", "Night Street", "Club Lights", "Arcade Glow", "Deep Night",
            "Twilight Neon", "Blue Night", "Magenta Night", "Amber Streetlight", "Night Reflections",
            "Electric Dusk", "Urban Night", "Neon Shadows", "Midnight Film", "Night Vision Aesthetic"
        ),
        FilterCategory.WARM_COOL_STYLES to listOf(
            "Cozy Warmth", "Warm Honey", "Amber Dust", "Caramel Tone", "Warm Earth",
            "Terracotta", "Soft Ochre", "Warm Linen", "Golden Beige", "Warm Sand",
            "Espresso Warm", "Autumn Spice", "Warm Glow", "Cozy Cabin", "Cinnamon Tone",
            "Arctic Blue", "Ice Mist", "Nordic Cool", "Glacier", "Frost Tone",
            "Cool Slate", "Ocean Cold", "Winter Blue", "Crisp Cool", "Silver Frost",
            "Steel Mist", "Blue Hour", "Cool Breeze", "Fresh Mint", "Midnight Ice"
        ),
        FilterCategory.FOOD_PRODUCT to listOf(
            "Fresh Food", "Warm Bakery", "Coffee Shop", "Crisp Product", "Bright Kitchen",
            "Rich Chocolate", "Vibrant Fruit", "Minimal White", "Gourmet Contrast", "Organic Table",
            "Dark Culinary", "Cafe Morning", "Warm Pastry", "Clean Studio", "Commercial Crisp",
            "Food Magazine", "Soft Table Light", "Natural Culinary", "Espresso Bar", "Rustic Kitchen",
            "Luxury Product", "Warm Wood", "Bright Studio", "Clean E-Commerce", "Appetizing Glow"
        ),
        FilterCategory.ARCHITECTURE_INTERIOR to listOf(
            "Clean Lines", "Modern White", "Concrete Minimal", "Scandinavian Interior", "Warm Wood Home",
            "Architectural Contrast", "Glass & Steel", "Museum Light", "Gallery White", "Brutalist Tone",
            "Luxury Interior", "Soft Daylight Room", "Warm Minimalist", "Urban Geometry", "Neutral Stone",
            "Blueprint Cool", "Classic Marble", "Editorial Home", "Bright Loft", "Shadow Geometry",
            "Architectural Matte", "Natural Plaster", "Warm Concrete", "Interior Pro", "Minimal Structure"
        ),
        FilterCategory.TRAVEL_ADVENTURE to listOf(
            "Wanderlust", "Island Paradise", "Desert Nomad", "Coastal Road", "Mountain Trek",
            "Mediterranean", "Santorini Blue", "Sahara Gold", "Bali Green", "Iceland Cold",
            "California Sun", "Italian Summer", "Kyoto Calm", "Alpine Trail", "Road Trip",
            "Safari Warmth", "Tropical Breeze", "Passport Film", "Adventure Crisp", "Explorer Earth",
            "Coastal Sunset", "Backpack Diary", "Island Light", "Nomad Tone", "Horizon Explorer"
        ),
        FilterCategory.CREATIVE_SPECIAL_EFFECTS to listOf(
            "Infrared Red", "Infrared Aero", "Duotone Gold", "Duotone Cyan", "Split Neon",
            "Teal Dream", "Crimson Tint", "Emerald Glow", "Solarized", "Prism Shift",
            "Chromatic Glow", "Soft Halation", "Dream Bloom", "Retro VHS", "Vaporwave",
            "Cyber Pastel", "Amber Leak", "Rainbow Haze", "Color Pop Red", "Color Pop Blue",
            "Color Pop Green", "Bleach Bypass", "Cross Process Cyan", "Cross Process Warm", "Lomography",
            "Faded Polaroid", "Matte Pop", "Artistic Contrast", "Experimental Film", "Holographic Tone",
            "Surreal Warm", "Surreal Cold", "Abstract Color", "Glow Fantasy", "Creative Master",
            "Cyanotype Print", "Aerochrome Pine", "Bleach Silver", "Emerald Halation", "Amber Sunburst",
            "Velvet Duotone", "Orton Forest Glow", "Prism Edge", "Midnight Cobalt", "Darkroom Lith"
        )
    )

    val allFilters: List<UnifiedFilter> by lazy {
        val result = ArrayList<UnifiedFilter>(500)
        FilterCategory.entries.forEachIndexed { catIdx, category ->
            val names = categoryNames[category].orEmpty()
            names.forEachIndexed { i, name ->
                val slug = "${category.id}_${name.lowercase().replace(Regex("[^a-z0-9]+"), "_").trim('_')}"
                val phase = (i + 1) * 0.6180339887f + catIdx * 1.17f
                val waveA = sin(phase.toDouble()).toFloat()
                val waveB = cos((phase * 1.37f).toDouble()).toFloat()
                val step = ((i % 7) - 3) * 0.25f

                val base = when (category) {
                    FilterCategory.SUNLIGHT_GOLDEN_HOUR -> EditParameters(
                        exposureEv = 0.08f + step * 0.24f,
                        contrast = 8f + waveA * 14f,
                        highlights = -12f + waveB * 14f,
                        shadows = 16f + waveA * 12f,
                        temperature = 28f + waveB * 18f,
                        tint = 4f + waveA * 8f,
                        saturation = 10f + waveA * 14f,
                        vibrance = 16f + waveB * 12f,
                        glow = (12f + waveA * 10f).coerceAtLeast(0f)
                    )
                    FilterCategory.NATURE_LANDSCAPE -> EditParameters(
                        exposureEv = 0.02f + step * 0.18f,
                        contrast = 12f + waveA * 14f,
                        highlights = -14f + waveB * 10f,
                        shadows = 12f + waveA * 14f,
                        temperature = -4f + waveB * 16f,
                        tint = -8f + waveA * 10f,
                        saturation = 8f + waveB * 14f,
                        vibrance = 18f + waveA * 12f,
                        clarity = 12f + waveB * 10f
                    )
                    FilterCategory.CINEMATIC_MOVIE -> EditParameters(
                        exposureEv = -0.05f + step * 0.2f,
                        contrast = 20f + waveA * 16f,
                        highlights = -18f + waveB * 12f,
                        shadows = 8f + waveA * 14f,
                        temperature = -6f + waveB * 22f,
                        tint = -4f + waveA * 10f,
                        saturation = -10f + waveB * 14f,
                        vignette = -18f - (i % 5) * 4f,
                        filmGrain = 10f + (i % 6) * 3f
                    )
                    FilterCategory.VINTAGE_ANALOG_FILM -> EditParameters(
                        exposureEv = 0.05f + step * 0.2f,
                        contrast = -6f + waveA * 16f,
                        highlights = -16f + waveB * 12f,
                        shadows = 20f + waveA * 12f,
                        temperature = 14f + waveB * 18f,
                        tint = 6f + waveA * 10f,
                        saturation = -14f + waveA * 14f,
                        filmGrain = 24f + (i % 7) * 5f,
                        vignette = -14f - (i % 4) * 5f
                    )
                    FilterCategory.PORTRAIT_SKIN -> EditParameters(
                        exposureEv = 0.1f + step * 0.16f,
                        contrast = 4f + waveA * 12f,
                        highlights = -10f + waveB * 10f,
                        shadows = 14f + waveA * 10f,
                        temperature = 8f + waveB * 12f,
                        tint = 4f + waveA * 6f,
                        saturation = -4f + waveB * 10f,
                        clarity = -6f + waveA * 8f,
                        glow = (8f + waveB * 8f).coerceAtLeast(0f)
                    )
                    FilterCategory.BLACK_AND_WHITE -> EditParameters(
                        exposureEv = step * 0.25f,
                        contrast = 18f + waveA * 26f,
                        highlights = -8f + waveB * 20f,
                        shadows = 6f + waveA * 22f,
                        clarity = 14f + waveB * 16f,
                        filmGrain = 14f + (i % 8) * 5f,
                        vignette = -10f - (i % 6) * 4f,
                        monochrome = true
                    )
                    FilterCategory.PASTEL_DREAMY -> EditParameters(
                        exposureEv = 0.22f + step * 0.16f,
                        contrast = -14f + waveA * 10f,
                        highlights = -12f + waveB * 10f,
                        shadows = 26f + waveA * 12f,
                        temperature = 6f + waveB * 18f,
                        tint = 10f + waveA * 12f,
                        saturation = -12f + waveB * 12f,
                        glow = 18f + (i % 5) * 5f
                    )
                    FilterCategory.MOODY_DARK -> EditParameters(
                        exposureEv = -0.32f + step * 0.2f,
                        contrast = 22f + waveA * 16f,
                        highlights = -24f + waveB * 12f,
                        shadows = -10f + waveA * 14f,
                        temperature = -10f + waveB * 16f,
                        saturation = -24f + waveA * 12f,
                        clarity = 16f + waveB * 12f,
                        vignette = -24f - (i % 5) * 5f
                    )
                    FilterCategory.STREET_URBAN -> EditParameters(
                        exposureEv = -0.06f + step * 0.2f,
                        contrast = 24f + waveA * 14f,
                        highlights = -16f + waveB * 12f,
                        shadows = 10f + waveA * 12f,
                        temperature = -8f + waveB * 18f,
                        saturation = -16f + waveA * 14f,
                        clarity = 22f + waveB * 12f,
                        filmGrain = 14f + (i % 5) * 4f
                    )
                    FilterCategory.NIGHT_NEON -> EditParameters(
                        exposureEv = -0.14f + step * 0.2f,
                        contrast = 26f + waveA * 14f,
                        highlights = 8f + waveB * 14f,
                        shadows = -8f + waveA * 12f,
                        temperature = -26f + waveB * 20f,
                        tint = 18f + waveA * 18f,
                        saturation = 18f + waveB * 16f,
                        glow = 16f + (i % 5) * 5f,
                        vignette = -20f - (i % 4) * 5f
                    )
                    FilterCategory.WARM_COOL_STYLES -> {
                        val isWarm = i < 15
                        EditParameters(
                            exposureEv = 0.03f + step * 0.16f,
                            contrast = 8f + waveA * 14f,
                            temperature = (if (isWarm) 26f else -26f) + waveB * 14f,
                            tint = (if (isWarm) 4f else -4f) + waveA * 8f,
                            saturation = 4f + waveB * 14f,
                            vibrance = 10f + waveA * 10f
                        )
                    }
                    FilterCategory.FOOD_PRODUCT -> EditParameters(
                        exposureEv = 0.12f + step * 0.16f,
                        contrast = 14f + waveA * 12f,
                        highlights = -8f + waveB * 10f,
                        shadows = 14f + waveA * 10f,
                        temperature = 10f + waveB * 14f,
                        saturation = 12f + waveA * 12f,
                        clarity = 12f + waveB * 10f
                    )
                    FilterCategory.ARCHITECTURE_INTERIOR -> EditParameters(
                        exposureEv = 0.08f + step * 0.16f,
                        contrast = 14f + waveA * 14f,
                        highlights = -14f + waveB * 10f,
                        shadows = 16f + waveA * 12f,
                        temperature = -4f + waveB * 14f,
                        saturation = -12f + waveA * 12f,
                        clarity = 18f + waveB * 10f
                    )
                    FilterCategory.TRAVEL_ADVENTURE -> EditParameters(
                        exposureEv = 0.06f + step * 0.18f,
                        contrast = 14f + waveA * 14f,
                        highlights = -12f + waveB * 12f,
                        shadows = 16f + waveA * 12f,
                        temperature = 8f + waveB * 20f,
                        saturation = 12f + waveA * 14f,
                        vibrance = 20f + waveB * 12f
                    )
                    FilterCategory.CREATIVE_SPECIAL_EFFECTS -> EditParameters(
                        exposureEv = step * 0.24f,
                        contrast = 16f + waveA * 22f,
                        temperature = waveB * 40f,
                        tint = waveA * 38f,
                        saturation = 10f + waveB * 28f,
                        glow = (14f + waveA * 14f).coerceAtLeast(0f),
                        chromaticAberration = (10f + (i % 6) * 6f),
                        filmGrain = 12f + (i % 5) * 5f,
                        vignette = -12f - (i % 6) * 4f
                    )
                }

                // Ensure deterministic unique quantization per index
                val uniqueParams = base.copy(
                    exposureEv = ((base.exposureEv + i * 0.004f) * 100f).roundToInt() / 100f,
                    contrast = (base.contrast + (i % 5) * 0.7f).roundToInt().toFloat(),
                    temperature = (base.temperature + (i % 7) * 0.6f).roundToInt().toFloat(),
                    tint = (base.tint + (i % 9) * 0.5f).roundToInt().toFloat(),
                    saturation = (base.saturation + (i % 6) * 0.6f).roundToInt().toFloat(),
                    shadows = (base.shadows + i * 0.35f).roundToInt().toFloat()
                )

                val sub = assignSubcategory(category, name, i)
                val desc = "${category.displayName} — $sub optical grade calibrated for offline GPU rendering."
                val kw = buildKeywords(category, sub, name, uniqueParams)
                result.add(
                    UnifiedFilter(
                        id = slug,
                        name = name,
                        category = category,
                        parameters = uniqueParams,
                        subcategory = sub,
                        keywords = kw,
                        description = desc,
                        orderIndex = result.size
                    )
                )
            }
        }
        result
    }

    private val byId: Map<String, UnifiedFilter> by lazy {
        allFilters.associateBy { it.id }
    }

    private data class IndexedEntry(
        val filter: UnifiedFilter,
        val nameLower: String,
        val categoryLower: String,
        val subcategoryLower: String,
        val descriptionLower: String,
        val keywordsLower: String,
        val combinedLower: String
    )

    private val searchIndex: List<IndexedEntry> by lazy {
        allFilters.map { f ->
            val nameL = f.name.lowercase()
            val catL = f.category.displayName.lowercase()
            val subL = f.subcategory.lowercase()
            val descL = f.description.lowercase()
            val kwL = f.keywords.joinToString(" ").lowercase()
            IndexedEntry(
                filter = f,
                nameLower = nameL,
                categoryLower = catL,
                subcategoryLower = subL,
                descriptionLower = descL,
                keywordsLower = kwL,
                combinedLower = "$nameL $catL $subL $kwL $descL"
            )
        }
    }

    fun findById(id: String): UnifiedFilter = byId[id] ?: opticalNeutral

    fun subcategoriesFor(category: FilterCategory): List<SubcategoryCount> {
        val counts = LinkedHashMap<String, Int>()
        allFilters.forEach { f ->
            if (f.category == category && f.subcategory.isNotBlank()) {
                counts[f.subcategory] = (counts[f.subcategory] ?: 0) + 1
            }
        }
        return counts.entries.map { SubcategoryCount(it.key, it.value) }
    }

    fun searchAndSort(
        query: String = "",
        category: FilterCategory? = null,
        subcategory: String? = null,
        favoritesOnly: Boolean = false,
        recentOnly: Boolean = false,
        favoriteIds: Set<String> = emptySet(),
        recentIds: List<String> = emptyList(),
        sort: FilterSortOption = FilterSortOption.DEFAULT
    ): List<UnifiedFilter> {
        val tokens = query.trim().lowercase().split(Regex("\\s+")).filter { it.isNotEmpty() }
        val normalizedQuery = tokens.joinToString(" ")
        val recentRank = recentIds.withIndex().associate { (idx, id) -> id to idx }

        val scored = ArrayList<Pair<UnifiedFilter, Int>>(allFilters.size)
        for (entry in searchIndex) {
            val f = entry.filter
            if (category != null && f.category != category) continue
            if (subcategory != null && subcategory.isNotBlank() && f.subcategory != subcategory) continue
            if (favoritesOnly && !favoriteIds.contains(f.id)) continue
            if (recentOnly && !recentRank.containsKey(f.id)) continue

            if (tokens.isEmpty()) {
                scored.add(f to 0)
            } else {
                var allMatched = true
                var score = 0
                if (entry.nameLower == normalizedQuery) score += 260
                else if (entry.nameLower.startsWith(normalizedQuery)) score += 160
                else if (entry.nameLower.contains(normalizedQuery)) score += 110

                for (tok in tokens) {
                    if (!entry.combinedLower.contains(tok)) {
                        allMatched = false
                        break
                    }
                    when {
                        entry.nameLower == tok -> score += 140
                        entry.nameLower.startsWith(tok) -> score += 95
                        entry.nameLower.contains(tok) -> score += 70
                        entry.subcategoryLower.contains(tok) -> score += 45
                        entry.categoryLower.contains(tok) -> score += 35
                        entry.keywordsLower.contains(tok) -> score += 25
                        else -> score += 12
                    }
                }
                if (allMatched) scored.add(f to score)
            }
        }

        val comparator = Comparator<Pair<UnifiedFilter, Int>> { a, b ->
            if (tokens.isNotEmpty() && sort == FilterSortOption.DEFAULT) {
                val scoreDiff = b.second - a.second
                if (scoreDiff != 0) return@Comparator scoreDiff
            }
            when (sort) {
                FilterSortOption.ALPHABETICAL_AZ -> a.first.name.compareTo(b.first.name, ignoreCase = true)
                FilterSortOption.MOST_RECENT -> {
                    val ra = recentRank[a.first.id] ?: Int.MAX_VALUE
                    val rb = recentRank[b.first.id] ?: Int.MAX_VALUE
                    if (ra != rb) ra - rb else a.first.orderIndex - b.first.orderIndex
                }
                FilterSortOption.FAVORITES_FIRST -> {
                    val fa = if (favoriteIds.contains(a.first.id)) 0 else 1
                    val fb = if (favoriteIds.contains(b.first.id)) 0 else 1
                    if (fa != fb) fa - fb else a.first.orderIndex - b.first.orderIndex
                }
                FilterSortOption.CATEGORY -> {
                    val ca = a.first.category.ordinal - b.first.category.ordinal
                    if (ca != 0) ca else a.first.name.compareTo(b.first.name, ignoreCase = true)
                }
                FilterSortOption.RECENTLY_ADDED -> b.first.orderIndex - a.first.orderIndex
                FilterSortOption.DEFAULT -> {
                    if (recentOnly) {
                        val ra = recentRank[a.first.id] ?: Int.MAX_VALUE
                        val rb = recentRank[b.first.id] ?: Int.MAX_VALUE
                        if (ra != rb) return@Comparator ra - rb
                    }
                    a.first.orderIndex - b.first.orderIndex
                }
            }
        }

        scored.sortWith(comparator)
        return scored.map { it.first }
    }

    fun suggestedCategories(query: String, limit: Int = 5): List<FilterCategory> {
        val tokens = query.trim().lowercase().split(Regex("\\s+")).filter { it.isNotEmpty() }
        if (tokens.isEmpty()) return FilterCategory.entries.take(limit)
        val ranked = FilterCategory.entries.map { cat ->
            val hits = searchIndex.count { e ->
                e.filter.category == cat && tokens.any { t -> e.combinedLower.contains(t) }
            }
            cat to hits
        }.filter { it.second > 0 }.sortedByDescending { it.second }.map { it.first }
        return if (ranked.isNotEmpty()) ranked.take(limit) else FilterCategory.entries.take(limit)
    }

    fun auditLibrary(): FilterAuditReport {
        val uniqueIds = allFilters.map { it.id }.toSet()
        val uncategorized = allFilters.count { it.subcategory.isBlank() }
        val totalSubcategories = FilterCategory.entries.sumOf { subcategoriesFor(it).size }
        val byName = allFilters.groupBy { it.name.trim().lowercase() }
            .filterValues { it.size > 1 }
            .mapValues { (_, list) -> list.map { "${it.name} (${it.category.displayName})" } }
        return FilterAuditReport(
            totalFilters = allFilters.size,
            categoryCount = FilterCategory.entries.size,
            subcategoryCount = totalSubcategories,
            uncategorizedCount = uncategorized,
            duplicateIdCount = allFilters.size - uniqueIds.size,
            sharedNameGroups = byName
        )
    }

    private fun assignSubcategory(category: FilterCategory, name: String, index: Int): String {
        val n = name.lowercase()
        return when (category) {
            FilterCategory.NATURE_LANDSCAPE -> when {
                Regex("forest|pine|moss|woodland|jungle|rainforest").containsMatchIn(n) -> "Forest"
                Regex("mountain|alpine|highland|canyon|valley|wilderness").containsMatchIn(n) -> "Mountain"
                Regex("ocean|coastal|river|horizon|sky").containsMatchIn(n) -> "Coastal & Sky"
                Regex("autumn|spring|winter|summer|meadow|foliage").containsMatchIn(n) -> "Seasonal"
                else -> "Lush Green"
            }
            FilterCategory.SUNLIGHT_GOLDEN_HOUR -> when {
                Regex("sunrise|morning|daylight").containsMatchIn(n) -> "Morning Light"
                Regex("sunset|evening|horizon|late afternoon").containsMatchIn(n) -> "Sunset"
                Regex("summer|beach|tropical|garden|desert").containsMatchIn(n) -> "Summer Sun"
                else -> "Golden Hour"
            }
            FilterCategory.CINEMATIC_MOVIE -> when {
                Regex("teal|anamorphic|sci-fi|cyber").containsMatchIn(n) -> "Teal & Anamorphic"
                Regex("noir|thriller|dark|moody|shadows|night").containsMatchIn(n) -> "Dark Cinema"
                Regex("blockbuster|hollywood|epic|action|poster|drama|wide").containsMatchIn(n) -> "Blockbuster"
                else -> "Indie & Film"
            }
            FilterCategory.VINTAGE_ANALOG_FILM -> when {
                Regex("kodak|fuji|portra|cinestill|agfa|negative|heritage|archive").containsMatchIn(n) -> "35mm Film"
                Regex("polaroid|instant|lomo|cross process|postcard").containsMatchIn(n) -> "Instant & Lomo"
                Regex("1970|1980|1990|retro|old|antique|sepia|nostalg").containsMatchIn(n) -> "Retro & Nostalgia"
                else -> "Faded & Grain"
            }
            FilterCategory.PORTRAIT_SKIN -> when {
                Regex("editorial|fashion|magazine|luxury|fine art").containsMatchIn(n) -> "Editorial"
                Regex("studio|window|classic|timeless").containsMatchIn(n) -> "Studio Light"
                Regex("natural|skin|beauty|fresh|clear|neutral").containsMatchIn(n) -> "Natural Skin"
                else -> "Soft Glow"
            }
            FilterCategory.BLACK_AND_WHITE -> when {
                Regex("high contrast|noir|dramatic|deep|low key|sharp").containsMatchIn(n) -> "High Contrast"
                Regex("tri-x|ilford|leica|silver|darkroom|selenium|platinum|grain").containsMatchIn(n) -> "Silver Film"
                Regex("street|documentary|architectural|portrait|newspaper").containsMatchIn(n) -> "Street & Editorial"
                else -> "Soft Monochrome"
            }
            FilterCategory.WARM_COOL_STYLES -> when {
                index < 15 -> if (Regex("amber|honey|golden|warm glow").containsMatchIn(n)) "Warm Amber" else "Earthy Warm"
                Regex("arctic|ice|glacier|frost|winter").containsMatchIn(n) -> "Arctic & Frost"
                else -> "Cool Slate & Blue"
            }
            FilterCategory.PASTEL_DREAMY -> when {
                Regex("airy|white|cloud|cream|milky|whisper").containsMatchIn(n) -> "Airy & Creamy"
                Regex("cotton|peach|lavender|pink|blush|rose|lilac").containsMatchIn(n) -> "Rose & Lavender"
                else -> "Dreamy Haze"
            }
            FilterCategory.MOODY_DARK -> when {
                Regex("forest|green|earth|autumn|brown|coffee").containsMatchIn(n) -> "Dark Earth"
                Regex("storm|rain|cold|fog|slate|winter").containsMatchIn(n) -> "Storm & Mist"
                else -> "Deep Shadows"
            }
            FilterCategory.STREET_URBAN -> when {
                Regex("concrete|grit|asphalt|industrial|raw|pavement|alley").containsMatchIn(n) -> "Concrete Grit"
                Regex("tokyo|new york|london|paris|berlin|downtown|metro|subway").containsMatchIn(n) -> "Global Cities"
                else -> "Urban Contrast"
            }
            FilterCategory.NIGHT_NEON -> when {
                Regex("cyber|synth|blade|laser|arcade|club|pink|magenta|purple|ultra").containsMatchIn(n) -> "Cyber & Neon"
                Regex("blue|midnight|twilight|deep night|electric").containsMatchIn(n) -> "Midnight Blue"
                else -> "City After Hours"
            }
            FilterCategory.FOOD_PRODUCT -> when {
                Regex("bakery|coffee|chocolate|cafe|pastry|espresso|culinary|fruit|food|table|kitchen").containsMatchIn(n) -> "Food & Cafe"
                else -> "Product & Studio"
            }
            FilterCategory.ARCHITECTURE_INTERIOR -> when {
                Regex("interior|home|room|loft|wood|scandinavian|plaster").containsMatchIn(n) -> "Interiors"
                Regex("concrete|brutalist|glass|steel|geometry|marble|stone").containsMatchIn(n) -> "Modern Structure"
                else -> "Minimal Lines"
            }
            FilterCategory.TRAVEL_ADVENTURE -> when {
                Regex("island|coastal|mediterranean|santorini|tropical|california|italian").containsMatchIn(n) -> "Coastal & Island"
                Regex("desert|sahara|safari|nomad|road|mountain|alpine|iceland|explorer").containsMatchIn(n) -> "Expedition"
                else -> "Wanderlust Film"
            }
            FilterCategory.CREATIVE_SPECIAL_EFFECTS -> when {
                Regex("infrared|aero|cyanotype|solarized|bleach|cross|lith").containsMatchIn(n) -> "Darkroom & Infrared"
                Regex("duotone|color pop|neon|vaporwave|cyber|holographic|prism").containsMatchIn(n) -> "Duotone & Pop"
                else -> "Glow & Experimental"
            }
        }
    }

    private fun buildKeywords(
        category: FilterCategory,
        subcategory: String,
        name: String,
        p: EditParameters
    ): List<String> {
        val kw = LinkedHashSet<String>()
        kw.add(category.displayName.lowercase())
        kw.add(subcategory.lowercase())
        name.lowercase().split(Regex("[^a-z0-9]+")).filter { it.length >= 2 }.forEach { kw.add(it) }
        if (p.monochrome) kw.addAll(listOf("monochrome", "bw", "black and white", "grayscale"))
        if (p.temperature >= 12f) kw.addAll(listOf("warm", "golden", "amber", "sun"))
        if (p.temperature <= -12f) kw.addAll(listOf("cool", "blue", "cold", "teal"))
        if (p.filmGrain >= 15f) kw.addAll(listOf("grain", "film", "analog", "35mm"))
        if (p.glow >= 10f) kw.addAll(listOf("glow", "halation", "dreamy", "soft"))
        if (p.contrast >= 18f) kw.addAll(listOf("contrast", "dramatic", "punchy"))
        if (p.chromaticAberration >= 8f) kw.addAll(listOf("chromatic", "prism", "retro"))
        if (category == FilterCategory.NATURE_LANDSCAPE) kw.addAll(listOf("forest", "green", "nature", "landscape"))
        if (category == FilterCategory.CINEMATIC_MOVIE) kw.addAll(listOf("cinematic", "cinema", "movie", "film"))
        if (category == FilterCategory.VINTAGE_ANALOG_FILM) kw.addAll(listOf("vintage", "analog", "retro", "film"))
        return kw.toList()
    }
}

