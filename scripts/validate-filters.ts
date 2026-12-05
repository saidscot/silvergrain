import {performance} from 'node:perf_hooks';
import {statSync} from 'node:fs';
import {FILTER_CATEGORIES} from '../src/data/filterCategoryBuilder';
import {
  OPTICAL_NEUTRAL_FILTER,
  UNIFIED_FILTER_REGISTRY,
  validateFilterRegistry,
} from '../src/data/filterRegistry';
import {applyPresetWithIntensity, createDefaultEditParams} from '../src/engine/defaultParams';
import {
  getSubcategoriesForCategory,
  getSuggestedCategories,
  queryFilterLibrary,
} from '../src/engine/filterSearchEngine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

function main() {
  const heapStart = process.memoryUsage().heapUsed;

  const t0 = performance.now();
  const report = validateFilterRegistry();
  const validationMs = performance.now() - t0;

  console.log('=== SILVERGRAIN 500+ FILTER LIBRARY ORGANIZATION & AUDIT ===');
  console.log(`Total built-in filters:   ${report.totalFilters}`);
  console.log(`Main categories:          ${report.categoryCount} (+ All, Favorites, Recent = 18 nav entries)`);
  console.log(`Total subcategories:      ${report.subcategoryCount}`);
  console.log(`Uncategorized filters:    ${report.uncategorizedCount}`);
  console.log(`Unique IDs:               ${report.uniqueIdCount}`);
  console.log(`Duplicate IDs:            ${report.duplicateIdCount}`);
  console.log(`Unique signatures:        ${report.uniqueSignatureCount}`);
  console.log(`Duplicate signatures:     ${report.duplicateSignatureCount}`);
  console.log(`Cross-category names:     ${report.duplicateNameEntries.length}`);
  console.log(`All have parameters:      ${report.allHaveParameters}`);
  console.log(`Validation time:          ${validationMs.toFixed(2)} ms`);

  console.log('\nCategory & Subcategory Breakdown (exact navigation order):');
  for (const cat of report.categoryBreakdown) {
    const subs = cat.subcategories.map((s) => `${s.name} (${s.count})`).join(', ');
    console.log(`  - ${cat.name} [${cat.count}]: ${subs}`);
    assert(cat.subcategories.length > 0, `Category ${cat.name} must have subcategories`);
    assert(
      cat.subcategories.every((s) => s.count > 0),
      `Category ${cat.name} must not have empty subcategories`
    );
  }

  if (report.duplicateNameEntries.length > 0) {
    console.log('\nCross-category shared names (distinct IDs & grading parameters preserved):');
    for (const dup of report.duplicateNameEntries) {
      const pairs = dup.ids.map((id, idx) => `${dup.categories[idx]} [${id}]`).join(' | ');
      console.log(`  - "${dup.name}" -> ${pairs}`);
    }
  }

  // Verify exact category order
  const expectedCategoryOrder = [
    'Nature & Landscape',
    'Sunlight & Golden Hour',
    'Cinematic',
    'Film & Vintage',
    'Portrait & Beauty',
    'Black & White',
    'Warm & Cool',
    'Pastel & Dreamy',
    'Moody & Dark',
    'Street & Urban',
    'Night & Neon',
    'Food & Product',
    'Architecture & Interior',
    'Travel & Adventure',
    'Creative Effects',
  ];
  const actualCategoryOrder = FILTER_CATEGORIES.map((c) => c.name);
  assert(
    JSON.stringify(actualCategoryOrder) === JSON.stringify(expectedCategoryOrder),
    `Category order mismatch: ${actualCategoryOrder.join(', ')}`
  );

  // Verify 0%, 50%, 100% parametric interpolation accuracy
  const base = createDefaultEditParams();
  const sample = UNIFIED_FILTER_REGISTRY[0];
  const at0 = applyPresetWithIntensity(base, sample.params, 0);
  const at50 = applyPresetWithIntensity(base, sample.params, 50);
  const at100 = applyPresetWithIntensity(base, sample.params, 100);

  assert(Math.abs(at0.temperature - base.temperature) <= 0.001, '0% intensity blend failed');
  const expected50Temp =
    base.temperature + ((sample.params.temperature ?? 0) - base.temperature) * 0.5;
  assert(Math.abs(at50.temperature - expected50Temp) <= 0.05, '50% intensity blend mismatch');
  assert(Math.abs(at100.temperature - (sample.params.temperature ?? 0)) <= 0.05, '100% blend mismatch');

  // === ADVANCED SEARCH & SORTING TEST SUITE ===
  console.log('\n=== ADVANCED FILTER SEARCH & SORTING VERIFICATION ===');

  // 1. Exact filter name search
  const exactRes = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: 'Golden Sun',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  assert(exactRes.items.length > 0 && exactRes.items[0].name === 'Golden Sun', 'Exact name search failed');
  console.log(`  [PASS] Exact name ("Golden Sun"):       ${exactRes.items.length} matches, top="${exactRes.items[0].name}"`);

  // 2. Partial name searches (prompt examples)
  for (const term of ['sun', 'forest', 'cinematic', 'vintage', 'blue']) {
    const r = queryFilterLibrary({
      filters: UNIFIED_FILTER_REGISTRY,
      scope: 'all',
      query: term,
      sortBy: 'default',
      favoriteIds: [],
      recentIds: [],
    });
    assert(r.items.length >= 8, `Partial search "${term}" returned too few results (${r.items.length})`);
    console.log(
      `  [PASS] Partial search ("${term}"):${' '.repeat(Math.max(1, 13 - term.length))}${r.items.length} matches (top 3: ${r.items.slice(0, 3).map((x) => x.name).join(', ')})`
    );
  }

  // 3. Category search
  const catRes = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: 'Black & White',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  assert(catRes.items.length >= 30, 'Category search failed');
  console.log(`  [PASS] Category search ("Black & White"): ${catRes.items.length} matches`);

  // 4. Subcategory search
  const natureSubs = getSubcategoriesForCategory(UNIFIED_FILTER_REGISTRY, 'nature-landscape');
  assert(natureSubs.length >= 3, 'Nature subcategories missing');
  const subRes = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: 'Teal & Orange',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  assert(subRes.items.length > 0, 'Subcategory search ("Teal & Orange") failed');
  console.log(`  [PASS] Subcategory search ("Teal & Orange"): ${subRes.items.length} matches`);

  // 5. Keyword search
  const kwHalation = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: 'halation',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  const kw35mm = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: '35mm',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  assert(kwHalation.items.length > 0 && kw35mm.items.length > 0, 'Keyword search failed');
  console.log(`  [PASS] Keyword search ("halation"=${kwHalation.items.length}, "35mm"=${kw35mm.items.length})`);

  // 6. Multi-word search
  const multiWord = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: 'warm forest',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  const multiWord2 = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: 'dark cinema',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  assert(multiWord.items.length > 0 && multiWord2.items.length > 0, 'Multi-word search failed');
  console.log(`  [PASS] Multi-word search ("warm forest"=${multiWord.items.length}, "dark cinema"=${multiWord2.items.length})`);

  // 7. Empty results + category suggestions
  const emptyRes = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: 'xyznonexistentfilter',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  const suggestions = getSuggestedCategories(UNIFIED_FILTER_REGISTRY, 'xyznonexistentfilter', 'all');
  assert(emptyRes.items.length === 0 && suggestions.length === 4, 'Empty result / suggestions failed');
  console.log(`  [PASS] Empty results ("xyznonexistentfilter"): 0 matches, ${suggestions.length} suggested categories`);

  // 8. Clearing search
  const clearedRes = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: '',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  assert(clearedRes.items.length === 500, 'Clearing search did not restore all 500 filters');
  console.log(`  [PASS] Clear search: restored all ${clearedRes.items.length} filters`);

  // 9. Searching within a category
  const inCatRes = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'nature-landscape',
    query: 'green',
    sortBy: 'default',
    favoriteIds: [],
    recentIds: [],
  });
  assert(
    inCatRes.items.length > 0 && inCatRes.items.every((f) => f.categoryId === 'nature-landscape'),
    'In-category search failed'
  );
  console.log(`  [PASS] Search within category (Nature & Landscape + "green"): ${inCatRes.items.length} matches`);

  // 10. Searching within favorites
  const favSampleIds = [exactRes.items[0].id, UNIFIED_FILTER_REGISTRY[10].id];
  const inFavRes = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    favoritesOnly: true,
    query: 'golden',
    sortBy: 'default',
    favoriteIds: favSampleIds,
    recentIds: [],
  });
  assert(
    inFavRes.items.length === 1 && inFavRes.items[0].id === exactRes.items[0].id,
    'Favorites search failed'
  );
  console.log(`  [PASS] Search favorites ("golden"): ${inFavRes.items.length} match (${inFavRes.items[0].name})`);

  // 11. All 6 sorting modes
  const sampleRecentIds = [UNIFIED_FILTER_REGISTRY[499].id, UNIFIED_FILTER_REGISTRY[250].id];
  const sortAZ = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: '',
    sortBy: 'az',
    favoriteIds: favSampleIds,
    recentIds: sampleRecentIds,
  }).items;
  assert(sortAZ[0].name.localeCompare(sortAZ[sortAZ.length - 1].name) <= 0, 'A-Z sort failed');

  const sortRecent = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: '',
    sortBy: 'recent',
    favoriteIds: favSampleIds,
    recentIds: sampleRecentIds,
  }).items;
  assert(sortRecent[0].id === sampleRecentIds[0], 'Most recently used sort failed');

  const sortFav = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: '',
    sortBy: 'favorites',
    favoriteIds: favSampleIds,
    recentIds: sampleRecentIds,
  }).items;
  assert(favSampleIds.includes(sortFav[0].id), 'Favorites first sort failed');

  const sortCat = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: '',
    sortBy: 'category',
    favoriteIds: favSampleIds,
    recentIds: sampleRecentIds,
  }).items;
  assert(sortCat[0].categoryId === 'nature-landscape', 'Category sort failed');

  const sortNewest = queryFilterLibrary({
    filters: UNIFIED_FILTER_REGISTRY,
    scope: 'all',
    query: '',
    sortBy: 'newest',
    favoriteIds: favSampleIds,
    recentIds: sampleRecentIds,
  }).items;
  assert(sortNewest[0].id === UNIFIED_FILTER_REGISTRY[499].id, 'Recently added sort failed');
  console.log(
    `  [PASS] Sorting modes (Default, A-Z="${sortAZ[0].name}", Recent="${sortRecent[0].name}", Favorites="${sortFav[0].name}", Category="${sortCat[0].name}", Newest="${sortNewest[0].name}")`
  );

  // Benchmark: 5,000 live filter switches
  const blendStart = performance.now();
  let checksum = 0;
  const iterations = 10;
  for (let pass = 0; pass < iterations; pass++) {
    for (const f of UNIFIED_FILTER_REGISTRY) {
      const merged = applyPresetWithIntensity(base, f.params, 85);
      checksum += merged.exposure + merged.contrast + merged.temperature;
    }
  }
  const totalBlendMs = performance.now() - blendStart;
  const avgSwitchUs = (totalBlendMs * 1000) / (UNIFIED_FILTER_REGISTRY.length * iterations);

  // Benchmark: Pre-indexed multi-field local search across 500 filters (500 queries)
  const searchTerms = ['sun', 'forest', 'cinematic', 'vintage', 'blue', 'warm forest', '35mm', 'dark cinema'];
  const searchStart = performance.now();
  let matchTotal = 0;
  const searchRuns = 500;
  for (let i = 0; i < searchRuns; i++) {
    const q = searchTerms[i % searchTerms.length];
    matchTotal += queryFilterLibrary({
      filters: UNIFIED_FILTER_REGISTRY,
      scope: 'all',
      query: q,
      sortBy: 'default',
      favoriteIds: favSampleIds,
      recentIds: sampleRecentIds,
    }).items.length;
  }
  const searchMs = performance.now() - searchStart;
  const avgSearchMs = searchMs / searchRuns;

  // Hero asset byte-size check
  const jpgBytes = statSync('src/assets/images/sample_forest_mist_1796458822483.jpg').size;
  const webpBytes = statSync('src/assets/images/sample_forest_mist_hero.webp').size;
  const savingsPct = ((1 - webpBytes / jpgBytes) * 100).toFixed(1);
  const heapEnd = process.memoryUsage().heapUsed;
  const heapDeltaKb = ((heapEnd - heapStart) / 1024).toFixed(1);

  console.log('\n=== MEASURED ENGINE BENCHMARKS (SANDBOX NODE.JS) ===');
  console.log(`Optical neutral ID:      ${OPTICAL_NEUTRAL_FILTER.id}`);
  console.log(
    `5,000 filter blends:     ${totalBlendMs.toFixed(2)} ms (${avgSwitchUs.toFixed(2)} µs/switch, checksum=${checksum.toFixed(1)})`
  );
  console.log(
    `500 indexed searches:    ${searchMs.toFixed(2)} ms (${avgSearchMs.toFixed(3)} ms/query, total matches=${matchTotal})`
  );
  console.log(`Hero JPEG original:      ${(jpgBytes / 1024).toFixed(1)} KB (${jpgBytes} bytes)`);
  console.log(`Hero WebP optimized:     ${(webpBytes / 1024).toFixed(1)} KB (${webpBytes} bytes, -${savingsPct}%)`);
  console.log(`Heap delta during run:   ${heapDeltaKb} KB`);

  assert(report.valid, 'Filter registry validation failed');
  console.log('\nRESULT: ALL ORGANIZATION, SEARCH, SORTING, AND BENCHMARK CHECKS PASSED');
}

main();
