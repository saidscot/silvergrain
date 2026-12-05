package com.silvergrain.studio.filters

import com.silvergrain.studio.core.model.EditParameters
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class UnifiedFilterRegistryTest {

    @Test
    fun registryContainsAtLeast500DistinctFiltersAcross15Categories() {
        val all = UnifiedFilterRegistry.allFilters
        assertTrue("Expected >= 500 filters, found ${all.size}", all.size >= 500)
        assertEquals(15, FilterCategory.entries.size)

        val uniqueIds = all.map { it.id }.toSet()
        assertEquals("Duplicate filter IDs found", all.size, uniqueIds.size)

        val signatures = all.map { f ->
            val p = f.parameters
            "${p.exposureEv}|${p.contrast}|${p.highlights}|${p.shadows}|${p.temperature}|${p.tint}|${p.saturation}|${p.vibrance}|${p.clarity}|${p.filmGrain}|${p.vignette}|${p.glow}|${p.monochrome}"
        }.toSet()
        assertEquals("Duplicate parameter signatures found", all.size, signatures.size)
    }

    @Test
    fun filterBlenderInterpolatesZeroFiftyAndHundredPercent() {
        val base = EditParameters()
        val sample = UnifiedFilterRegistry.allFilters.first()

        val zero = FilterBlender.blend(base, sample.parameters, 0)
        assertEquals(base, zero)

        val fifty = FilterBlender.blend(base, sample.parameters, 50)
        assertEquals(sample.parameters.temperature * 0.5f, fifty.temperature, 0.01f)

        val full = FilterBlender.blend(base, sample.parameters, 100)
        assertEquals(sample.parameters.temperature, full.temperature, 0.01f)
    }

    @Test
    fun switchingAcrossAll500FiltersStaysUnderFastBudget() {
        val base = EditParameters()
        val all = UnifiedFilterRegistry.allFilters
        val startNs = System.nanoTime()
        var acc = 0f
        for (filter in all) {
            val blended = FilterBlender.blend(base, filter.parameters, 85)
            acc += blended.exposureEv + blended.contrast
        }
        val elapsedMs = (System.nanoTime() - startNs) / 1_000_000.0
        assertTrue("Blending 500 filters took ${elapsedMs}ms (expected < 150ms), checksum=$acc", elapsedMs < 150.0)
    }

    @Test
    fun everyCategoryHasNonEmptySubcategoriesAndZeroUncategorizedFilters() {
        val audit = UnifiedFilterRegistry.auditLibrary()
        assertEquals(500, audit.totalFilters)
        assertEquals(15, audit.categoryCount)
        assertEquals(0, audit.uncategorizedCount)
        assertEquals(0, audit.duplicateIdCount)
        assertTrue("Expected subcategories across all categories", audit.subcategoryCount >= 35)

        for (cat in FilterCategory.entries) {
            val subs = UnifiedFilterRegistry.subcategoriesFor(cat)
            assertTrue("Category ${cat.displayName} has no subcategories", subs.isNotEmpty())
            assertTrue("Category ${cat.displayName} has an empty subcategory", subs.all { it.count > 0 })
        }
    }

    @Test
    fun searchSupportsExactPartialCategorySubcategoryKeywordMultiWordAndEmptyStates() {
        val exact = UnifiedFilterRegistry.searchAndSort(query = "Golden Sun")
        assertTrue(exact.isNotEmpty())
        assertEquals("Golden Sun", exact.first().name)

        val partialSun = UnifiedFilterRegistry.searchAndSort(query = "sun")
        assertTrue(partialSun.size >= 15)

        val categoryMatch = UnifiedFilterRegistry.searchAndSort(query = "Cinematic")
        assertTrue(categoryMatch.size >= 40)

        val subcategoryMatch = UnifiedFilterRegistry.searchAndSort(query = "Silver Film")
        assertTrue(subcategoryMatch.isNotEmpty())

        val keywordMatch = UnifiedFilterRegistry.searchAndSort(query = "35mm")
        assertTrue(keywordMatch.isNotEmpty())

        val multiWord = UnifiedFilterRegistry.searchAndSort(query = "warm forest")
        assertTrue(multiWord.isNotEmpty())

        val empty = UnifiedFilterRegistry.searchAndSort(query = "xyznonexistentfilter")
        assertTrue(empty.isEmpty())
        assertTrue(UnifiedFilterRegistry.suggestedCategories("xyznonexistentfilter").isNotEmpty())

        val cleared = UnifiedFilterRegistry.searchAndSort(query = "")
        assertEquals(500, cleared.size)

        val inCategory = UnifiedFilterRegistry.searchAndSort(
            query = "forest",
            category = FilterCategory.NATURE_LANDSCAPE
        )
        assertTrue(inCategory.isNotEmpty())
        assertTrue(inCategory.all { it.category == FilterCategory.NATURE_LANDSCAPE })

        val favSet = setOf(exact.first().id)
        val inFavorites = UnifiedFilterRegistry.searchAndSort(
            query = "golden",
            favoritesOnly = true,
            favoriteIds = favSet
        )
        assertEquals(1, inFavorites.size)
        assertEquals(exact.first().id, inFavorites.first().id)
    }

    @Test
    fun sortingOptionsOrderResultsDeterministically() {
        val az = UnifiedFilterRegistry.searchAndSort(sort = FilterSortOption.ALPHABETICAL_AZ)
        assertTrue(az.first().name.compareTo(az.last().name, ignoreCase = true) <= 0)

        val sampleFav = UnifiedFilterRegistry.allFilters.last().id
        val favFirst = UnifiedFilterRegistry.searchAndSort(
            favoriteIds = setOf(sampleFav),
            sort = FilterSortOption.FAVORITES_FIRST
        )
        assertEquals(sampleFav, favFirst.first().id)

        val recentOrder = UnifiedFilterRegistry.searchAndSort(
            recentIds = listOf(sampleFav),
            sort = FilterSortOption.MOST_RECENT
        )
        assertEquals(sampleFav, recentOrder.first().id)
    }
}

