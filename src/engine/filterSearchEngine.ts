import {CATEGORY_MAP, CATEGORY_ORDER_INDEX, FILTER_CATEGORIES} from '../data/filterCategoryBuilder';
import {FilterCategoryId, FilterScope, FilterSortOption, PresetItem} from '../types/studio';

interface IndexedFilterEntry {
  filter: PresetItem;
  nameLower: string;
  nameWords: string[];
  categoryLower: string;
  shortCategoryLower: string;
  subcategoryLower: string;
  keywordsLower: string[];
  descLower: string;
  combinedHaystack: string;
}

const indexCache = new WeakMap<PresetItem[], IndexedFilterEntry[]>();

function getSearchIndex(filters: PresetItem[]): IndexedFilterEntry[] {
  const cached = indexCache.get(filters);
  if (cached) return cached;

  const built: IndexedFilterEntry[] = filters.map((filter) => {
    const meta = CATEGORY_MAP[filter.categoryId];
    const nameLower = filter.name.toLowerCase();
    const categoryLower = (meta?.name || filter.collection).toLowerCase();
    const shortCategoryLower = (meta?.shortLabel || filter.collection).toLowerCase();
    const subcategoryLower = (filter.subcategory || '').toLowerCase();
    const keywordsLower = (filter.keywords || []).map((k) => k.toLowerCase());
    const descLower = (filter.description || '').toLowerCase();
    const nameWords = nameLower.split(/[^a-z0-9]+/).filter(Boolean);

    return {
      filter,
      nameLower,
      nameWords,
      categoryLower,
      shortCategoryLower,
      subcategoryLower,
      keywordsLower,
      descLower,
      combinedHaystack: `${nameLower} ${categoryLower} ${shortCategoryLower} ${subcategoryLower} ${keywordsLower.join(' ')} ${descLower}`,
    };
  });

  indexCache.set(filters, built);
  return built;
}

export function tokenizeQuery(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

/**
 * Scores a single pre-indexed filter entry against tokenized search terms.
 * Returns 0 when the filter does not match ALL query terms (AND semantics).
 */
function scoreEntry(entry: IndexedFilterEntry, fullQuery: string, tokens: string[]): number {
  for (let i = 0; i < tokens.length; i++) {
    if (!entry.combinedHaystack.includes(tokens[i])) {
      return 0;
    }
  }

  let score = 1;

  // Full-phrase boost for best-match ranking
  if (entry.nameLower === fullQuery) {
    score += 220;
  } else if (entry.nameLower.startsWith(fullQuery)) {
    score += 145;
  } else if (entry.nameLower.includes(fullQuery)) {
    score += 95;
  }

  if (entry.subcategoryLower === fullQuery) {
    score += 70;
  } else if (entry.subcategoryLower.includes(fullQuery)) {
    score += 42;
  }

  if (entry.categoryLower.includes(fullQuery) || entry.shortCategoryLower.includes(fullQuery)) {
    score += 36;
  }

  // Per-token field weighting
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (entry.nameWords.includes(token)) {
      score += 44;
    } else if (entry.nameWords.some((w) => w.startsWith(token))) {
      score += 30;
    } else if (entry.nameLower.includes(token)) {
      score += 20;
    }

    if (entry.subcategoryLower.includes(token)) {
      score += 24;
    }
    if (entry.categoryLower.includes(token) || entry.shortCategoryLower.includes(token)) {
      score += 18;
    }
    if (entry.keywordsLower.some((k) => k === token)) {
      score += 20;
    } else if (entry.keywordsLower.some((k) => k.includes(token))) {
      score += 12;
    }
    if (entry.descLower.includes(token)) {
      score += 8;
    }
  }

  return score;
}

export interface FilterQueryOptions {
  filters: PresetItem[];
  scope: FilterScope;
  subcategory?: string; // 'all' or subcategory display name
  favoritesOnly?: boolean;
  query?: string;
  sortBy?: FilterSortOption;
  favoriteIds: string[];
  recentIds: string[];
}

export interface FilterQueryResult {
  items: PresetItem[];
  totalInScope: number;
  isSearching: boolean;
}

/**
 * Unified local filter query, search, and sorting engine shared identically by
 * Photo Editor, Presets Library, and Live Camera. Zero network calls.
 */
export function queryFilterLibrary(options: FilterQueryOptions): FilterQueryResult {
  const {
    filters,
    scope,
    subcategory = 'all',
    favoritesOnly = false,
    query = '',
    sortBy = 'default',
    favoriteIds,
    recentIds,
  } = options;

  const indexed = getSearchIndex(filters);
  const favSet = new Set(favoriteIds);
  const recentRank = new Map<string, number>();
  recentIds.forEach((id, idx) => recentRank.set(id, idx));

  const fullQuery = query.trim().toLowerCase();
  const tokens = tokenizeQuery(fullQuery);
  const isSearching = tokens.length > 0;

  let totalInScope = 0;
  const matched: {entry: IndexedFilterEntry; score: number; catalogIdx: number}[] = [];

  for (let i = 0; i < indexed.length; i++) {
    const entry = indexed[i];
    const f = entry.filter;

    // 1. Scope filtering
    if (scope === 'favorites') {
      if (!favSet.has(f.id)) continue;
    } else if (scope === 'recent') {
      if (!recentRank.has(f.id)) continue;
    } else if (scope === 'custom') {
      if (!f.isCustom) continue;
    } else if (scope !== 'all') {
      if (f.categoryId !== scope) continue;
    }

    // 2. Combinable Favorites-only filter
    if (favoritesOnly && !favSet.has(f.id)) {
      continue;
    }

    // 3. Subcategory filtering (only when scoped to a main category)
    if (
      subcategory !== 'all' &&
      scope !== 'all' &&
      scope !== 'favorites' &&
      scope !== 'recent' &&
      scope !== 'custom'
    ) {
      if (f.subcategory !== subcategory) continue;
    }

    totalInScope++;

    // 4. Live local search scoring
    if (isSearching) {
      const score = scoreEntry(entry, fullQuery, tokens);
      if (score <= 0) continue;
      matched.push({entry, score, catalogIdx: i});
    } else {
      matched.push({entry, score: 0, catalogIdx: i});
    }
  }

  // 5. Sorting
  matched.sort((a, b) => {
    const fa = a.entry.filter;
    const fb = b.entry.filter;

    // When searching with 'default' sort, always prioritize highest search relevance
    if (isSearching && sortBy === 'default') {
      if (b.score !== a.score) return b.score - a.score;
      return a.catalogIdx - b.catalogIdx;
    }

    // In 'recent' scope with default sort, honor recency order
    if (scope === 'recent' && sortBy === 'default') {
      const ra = recentRank.get(fa.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = recentRank.get(fb.id) ?? Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
    }

    switch (sortBy) {
      case 'az':
        return fa.name.localeCompare(fb.name) || a.catalogIdx - b.catalogIdx;

      case 'recent': {
        const ra = recentRank.get(fa.id) ?? Number.MAX_SAFE_INTEGER;
        const rb = recentRank.get(fb.id) ?? Number.MAX_SAFE_INTEGER;
        if (ra !== rb) return ra - rb;
        if (isSearching && b.score !== a.score) return b.score - a.score;
        return a.catalogIdx - b.catalogIdx;
      }

      case 'favorites': {
        const favA = favSet.has(fa.id) ? 0 : 1;
        const favB = favSet.has(fb.id) ? 0 : 1;
        if (favA !== favB) return favA - favB;
        if (isSearching && b.score !== a.score) return b.score - a.score;
        return a.catalogIdx - b.catalogIdx;
      }

      case 'category': {
        const catA = CATEGORY_ORDER_INDEX[fa.categoryId] ?? 99;
        const catB = CATEGORY_ORDER_INDEX[fb.categoryId] ?? 99;
        if (catA !== catB) return catA - catB;
        const subCmp = (fa.subcategory || '').localeCompare(fb.subcategory || '');
        if (subCmp !== 0) return subCmp;
        return fa.name.localeCompare(fb.name);
      }

      case 'newest': {
        const customA = fa.isCustom ? 1 : 0;
        const customB = fb.isCustom ? 1 : 0;
        if (customA !== customB) return customB - customA;
        const tsA = fa.createdAt ?? fa.orderIndex ?? a.catalogIdx;
        const tsB = fb.createdAt ?? fb.orderIndex ?? b.catalogIdx;
        if (tsA !== tsB) return tsB - tsA;
        return b.catalogIdx - a.catalogIdx;
      }

      case 'default':
      default:
        return a.catalogIdx - b.catalogIdx;
    }
  });

  return {
    items: matched.map((m) => m.entry.filter),
    totalInScope,
    isSearching,
  };
}

/**
 * Returns non-empty subcategories with filter counts for the currently selected
 * main category. Returns an empty array for virtual scopes (All/Favorites/Recent).
 */
export function getSubcategoriesForCategory(
  filters: PresetItem[],
  scope: FilterScope
): {name: string; count: number}[] {
  if (scope === 'all' || scope === 'favorites' || scope === 'recent' || scope === 'custom') {
    return [];
  }

  const counts = new Map<string, number>();
  for (let i = 0; i < filters.length; i++) {
    const f = filters[i];
    if (f.categoryId !== scope) continue;
    const sub = f.subcategory || 'General';
    counts.set(sub, (counts.get(sub) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({name, count}))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface CategorySuggestion {
  categoryId: FilterCategoryId;
  name: string;
  shortLabel: string;
  matchCount: number;
}

/**
 * Suggests related categories when an empty search state occurs:
 * - First checks which categories across the full library actually match the current query.
 * - If nothing matches anywhere, suggests popular curated starter categories.
 */
export function getSuggestedCategories(
  filters: PresetItem[],
  query: string,
  excludeScope?: FilterScope
): CategorySuggestion[] {
  const fullQuery = query.trim().toLowerCase();
  const tokens = tokenizeQuery(fullQuery);
  const indexed = getSearchIndex(filters);

  if (tokens.length > 0) {
    const counts = new Map<FilterCategoryId, number>();
    for (let i = 0; i < indexed.length; i++) {
      const entry = indexed[i];
      if (entry.filter.categoryId === excludeScope) continue;
      if (scoreEntry(entry, fullQuery, tokens) > 0) {
        counts.set(
          entry.filter.categoryId,
          (counts.get(entry.filter.categoryId) || 0) + 1
        );
      }
    }

    const hits = Array.from(counts.entries())
      .map(([categoryId, matchCount]) => {
        const meta = CATEGORY_MAP[categoryId];
        return {
          categoryId,
          name: meta.name,
          shortLabel: meta.shortLabel,
          matchCount,
        };
      })
      .sort((a, b) => b.matchCount - a.matchCount)
      .slice(0, 4);

    if (hits.length > 0) return hits;
  }

  // Fallback curated categories when query matches nothing in any category
  const fallbackIds: FilterCategoryId[] = [
    'nature-landscape',
    'sunlight-golden-hour',
    'cinematic-movie',
    'vintage-analog-film',
  ];
  return fallbackIds
    .filter((id) => id !== excludeScope)
    .slice(0, 4)
    .map((id) => {
      const meta = FILTER_CATEGORIES.find((c) => c.id === id)!;
      const count = filters.filter((f) => f.categoryId === id).length;
      return {
        categoryId: id,
        name: meta.name,
        shortLabel: meta.shortLabel,
        matchCount: count,
      };
    });
}
