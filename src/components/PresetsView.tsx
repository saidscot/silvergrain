import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Star,
  Trash2,
  Edit3,
  Check,
  Eye,
  Sliders,
  ArrowRight,
  BookmarkPlus,
  Shuffle,
  SplitSquareHorizontal,
  Download,
  Upload,
  ShieldCheck,
  X,
  Pin,
  Clock,
  ArrowUpDown,
} from 'lucide-react';
import {CATEGORY_MAP, FILTER_CATEGORIES} from '../data/filterCategoryBuilder';
import {validateFilterRegistry} from '../data/filterRegistry';
import {applyPresetWithIntensity, createDefaultEditParams} from '../engine/defaultParams';
import {
  getSubcategoriesForCategory,
  getSuggestedCategories,
  queryFilterLibrary,
} from '../engine/filterSearchEngine';
import {PerformanceProfileSpec} from '../engine/performanceProfiles';
import {StudioWebGLRenderer} from '../engine/webglPipeline';
import {
  EditParams,
  FilterCategoryId,
  FilterScope,
  FilterSortOption,
  PresetItem,
  StudioPhoto,
} from '../types/studio';
import {FilterEmptyState, FilterSearchBar, SORT_OPTIONS} from './FilterSearchBar';
import {FilterThumbnailCard} from './FilterThumbnailCard';

interface PresetsViewProps {
  photo: StudioPhoto | null;
  presets: PresetItem[];
  favoritePresetIds: string[];
  favoriteCollectionIds: FilterCategoryId[];
  recentFilterIds: string[];
  strengthMemory: Record<string, number>;
  activeProfile: PerformanceProfileSpec;
  initialCategoryId?: FilterCategoryId | 'all';
  onToggleFavorite: (id: string) => void;
  onToggleFavoriteCollection: (categoryId: FilterCategoryId) => void;
  onRecordRecentFilter: (id: string) => void;
  onClearRecentFilters: () => void;
  onRememberFilterStrength: (id: string, strength: number) => void;
  onApplyPresetToPhoto: (preset: PresetItem, intensity: number) => Promise<void>;
  onSaveCustomPreset: (preset: PresetItem) => Promise<void>;
  onUpdateCustomPreset: (preset: PresetItem) => Promise<void>;
  onImportCustomPresets: (presets: PresetItem[]) => Promise<void>;
  onDeleteCustomPreset: (id: string) => Promise<void>;
}

export const PresetsView: React.FC<PresetsViewProps> = ({
  photo,
  presets,
  favoritePresetIds,
  favoriteCollectionIds,
  recentFilterIds,
  strengthMemory,
  activeProfile,
  initialCategoryId = 'all',
  onToggleFavorite,
  onToggleFavoriteCollection,
  onRecordRecentFilter,
  onClearRecentFilters,
  onRememberFilterStrength,
  onApplyPresetToPhoto,
  onSaveCustomPreset,
  onUpdateCustomPreset,
  onImportCustomPresets,
  onDeleteCustomPreset,
}) => {
  const [scope, setScope] = useState<FilterScope>(initialCategoryId);
  const [subcategory, setSubcategory] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<FilterSortOption>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(presets[0]?.id || '');
  const [comparePresetId, setComparePresetId] = useState<string | null>(null);
  const [splitPos, setSplitPos] = useState<number>(50);
  const [intensity, setIntensity] = useState<number>(100);
  const [showOriginal, setShowOriginal] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(48);
  const [thumbMode, setThumbMode] = useState<'samples' | 'photo'>('samples');

  // Custom preset create/edit + JSON import/export + validation report modals
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetCategory, setNewPresetCategory] = useState<FilterCategoryId>('cinematic-movie');
  const [editingCustom, setEditingCustom] = useState<PresetItem | null>(null);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const canvasARef = useRef<HTMLCanvasElement | null>(null);
  const canvasBRef = useRef<HTMLCanvasElement | null>(null);
  const rendererARef = useRef<StudioWebGLRenderer | null>(null);
  const rendererBRef = useRef<StudioWebGLRenderer | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    setScope(initialCategoryId);
    setSubcategory('all');
  }, [initialCategoryId]);

  const presetLookup = useMemo(() => {
    const map = new Map<string, PresetItem>();
    presets.forEach((p) => map.set(p.id, p));
    return map;
  }, [presets]);

  const activePreset = useMemo(
    () => presetLookup.get(selectedPresetId) || presets[0],
    [presetLookup, presets, selectedPresetId]
  );

  const comparePreset = useMemo(
    () => (comparePresetId ? presetLookup.get(comparePresetId) || null : null),
    [comparePresetId, presetLookup]
  );

  const orderedCategories = useMemo(() => {
    const pinned = FILTER_CATEGORIES.filter((c) => favoriteCollectionIds.includes(c.id));
    const rest = FILTER_CATEGORIES.filter((c) => !favoriteCollectionIds.includes(c.id));
    return [...pinned, ...rest];
  }, [favoriteCollectionIds]);

  const activeSubcategories = useMemo(
    () =>
      scope !== 'all' && scope !== 'favorites' && scope !== 'recent' && scope !== 'custom'
        ? getSubcategoriesForCategory(presets, scope)
        : [],
    [presets, scope]
  );

  const queryResult = useMemo(
    () =>
      queryFilterLibrary({
        filters: presets,
        scope,
        subcategory,
        query: searchQuery,
        sortBy,
        favoriteIds: favoritePresetIds,
        recentIds: recentFilterIds,
        favoritesOnly,
      }),
    [presets, scope, subcategory, searchQuery, sortBy, favoritePresetIds, recentFilterIds, favoritesOnly]
  );

  const filteredPresets = queryResult.items;

  const emptySuggestions = useMemo(
    () => (filteredPresets.length === 0 ? getSuggestedCategories(presets, searchQuery, scope) : []),
    [filteredPresets.length, presets, scope, searchQuery]
  );

  const scopeLabel = useMemo(() => {
    if (scope === 'all') return 'All Filters';
    if (scope === 'favorites') return 'Favorites';
    if (scope === 'recent') return 'Recent';
    if (scope === 'custom') return 'Custom';
    return CATEGORY_MAP[scope]?.name ?? 'All Filters';
  }, [scope]);

  const hasActiveControls =
    scope !== 'all' ||
    subcategory !== 'all' ||
    favoritesOnly ||
    sortBy !== 'default' ||
    searchQuery.trim().length > 0;

  const handleResetLibraryControls = () => {
    setScope('all');
    setSubcategory('all');
    setFavoritesOnly(false);
    setSortBy('default');
    setSearchQuery('');
  };

  useEffect(() => {
    setSubcategory('all');
  }, [scope]);

  useEffect(() => {
    setVisibleLimit(48);
  }, [scope, subcategory, favoritesOnly, sortBy, searchQuery]);

  const validationReport = useMemo(() => validateFilterRegistry(), []);

  // Load preview source image
  useEffect(() => {
    const srcUrl = photo?.originalDataUrl || activePreset?.previewImageUrl;
    if (!srcUrl) return;
    setImgLoaded(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.src = srcUrl;
  }, [photo?.id, photo?.originalDataUrl]);

  // Setup primary WebGL canvas
  useEffect(() => {
    const canvas = canvasARef.current;
    if (!canvas) return;
    try {
      rendererARef.current = new StudioWebGLRenderer(canvas);
    } catch {
      rendererARef.current = null;
    }
    return () => {
      rendererARef.current?.dispose();
      rendererARef.current = null;
    };
  }, [photo?.id]);

  // Setup secondary WebGL canvas only when A/B compare is active
  useEffect(() => {
    if (!comparePreset) {
      rendererBRef.current?.dispose();
      rendererBRef.current = null;
      return;
    }
    const canvas = canvasBRef.current;
    if (!canvas) return;
    try {
      rendererBRef.current = new StudioWebGLRenderer(canvas);
    } catch {
      rendererBRef.current = null;
    }
    return () => {
      rendererBRef.current?.dispose();
      rendererBRef.current = null;
    };
  }, [comparePreset?.id, photo?.id]);

  const previewParamsA: EditParams = useMemo(() => {
    if (!activePreset || showOriginal) return createDefaultEditParams();
    return applyPresetWithIntensity(createDefaultEditParams(), activePreset.params, intensity);
  }, [activePreset, intensity, showOriginal]);

  const previewParamsB: EditParams | null = useMemo(() => {
    if (!comparePreset) return null;
    return applyPresetWithIntensity(createDefaultEditParams(), comparePreset.params, 100);
  }, [comparePreset]);

  useEffect(() => {
    const rendererA = rendererARef.current;
    const img = imgRef.current;
    if (!rendererA || !img || !imgLoaded) return;
    const maxEdge = Math.min(1080, activeProfile.editorProxyMaxEdge);
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(64, Math.round(img.naturalWidth * scale));
    const h = Math.max(64, Math.round(img.naturalHeight * scale));
    rendererA.render(img, previewParamsA, w, h, 0.25);

    if (rendererBRef.current && previewParamsB) {
      rendererBRef.current.render(img, previewParamsB, w, h, 0.25);
    }
  }, [activeProfile.editorProxyMaxEdge, imgLoaded, previewParamsA, previewParamsB]);

  const handleSelectPreset = (preset: PresetItem) => {
    setSelectedPresetId(preset.id);
    const mem = strengthMemory[preset.id];
    setIntensity(typeof mem === 'number' ? mem : 100);
    onRecordRecentFilter(preset.id);
  };

  const handleRandomDiscovery = () => {
    const pool = filteredPresets.length > 0 ? filteredPresets : presets;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) handleSelectPreset(pick);
  };

  const handleSaveSnapshotAsCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPresetName.trim();
    if (!name || !activePreset) return;
    const cat = FILTER_CATEGORIES.find((c) => c.id === newPresetCategory) || FILTER_CATEGORIES[0];
    await onSaveCustomPreset({
      id: `custom-${Date.now()}`,
      name,
      categoryId: cat.id,
      subcategory: 'Custom',
      collection: cat.name,
      description: `Derived from ${activePreset.name} (${intensity}%)`,
      keywords: ['custom', cat.shortLabel.toLowerCase(), activePreset.name.toLowerCase()],
      previewImageUrl: photo?.originalDataUrl || cat.sampleImageUrl,
      createdAt: Date.now(),
      isCustom: true,
      favorite: true,
      params: previewParamsA,
    });
    setNewPresetName('');
    setShowCreateForm(false);
    setStatusNotice(`Saved custom filter "${name}"`);
    setTimeout(() => setStatusNotice(null), 2400);
  };

  const handleExportCustomJson = () => {
    const customList = presets.filter((p) => p.isCustom);
    const payload = {
      app: 'Silvergrain Studio',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      filters: customList,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silvergrain-custom-filters-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusNotice(`Exported ${customList.length} custom filters locally`);
    setTimeout(() => setStatusNotice(null), 2400);
  };

  const handleImportCustomJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawList: unknown[] = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.filters) ? parsed.filters : [];
      const sanitized: PresetItem[] = rawList
        .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item: Record<string, unknown>, idx: number) => {
          const cat =
            FILTER_CATEGORIES.find((c) => c.id === item.categoryId) || FILTER_CATEGORIES[0];
          return {
            id: `custom-imp-${Date.now()}-${idx}`,
            name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : `Imported Look ${idx + 1}`,
            categoryId: cat.id,
            subcategory: typeof item.subcategory === 'string' && item.subcategory.trim() ? item.subcategory.trim() : 'Custom',
            collection: cat.name,
            description:
              typeof item.description === 'string'
                ? item.description
                : 'Imported offline custom filter',
            keywords: Array.isArray(item.keywords)
              ? item.keywords.filter((k): k is string => typeof k === 'string')
              : ['custom', 'imported', cat.shortLabel.toLowerCase()],
            previewImageUrl: cat.sampleImageUrl,
            createdAt: Date.now(),
            isCustom: true,
            favorite: true,
            params: (item.params && typeof item.params === 'object' ? item.params : {}) as Partial<EditParams>,
          };
        });
      if (sanitized.length > 0) {
        await onImportCustomPresets(sanitized);
        setScope('custom');
        setStatusNotice(`Imported ${sanitized.length} custom filters`);
        setTimeout(() => setStatusNotice(null), 2600);
      }
    } catch {
      setStatusNotice('Invalid filter pack JSON file');
      setTimeout(() => setStatusNotice(null), 2600);
    } finally {
      e.target.value = '';
    }
  };

  const activeCategoryMeta =
    scope !== 'all' && scope !== 'favorites' && scope !== 'recent' && scope !== 'custom'
      ? FILTER_CATEGORIES.find((c) => c.id === scope) || null
      : null;

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 pb-24 md:px-6 md:pb-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#151D18] dark:text-[#F1F0E8]">
            Filter Library
          </h1>
          <p className="mt-1 text-xs text-[#5A675F] dark:text-[#A7B2A8] font-mono-tabular">
            {presets.length} unified filters · {validationReport.categoryCount} categories · {validationReport.subcategoryCount} subcategories · Shared across Editor &amp; Live Camera
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {statusNotice && (
            <span className="text-xs font-medium text-[#536D5C] dark:text-[#B7C5B4]">
              {statusNotice}
            </span>
          )}

          <button
            type="button"
            onClick={() => setScope((s) => (s === 'favorites' ? 'all' : 'favorites'))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              scope === 'favorites'
                ? 'border-[#78947D] bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                : 'border-[#D6DDD7] text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${scope === 'favorites' ? 'fill-current' : ''}`} />
            Favorites ({favoritePresetIds.length})
          </button>

          <button
            type="button"
            onClick={() => setScope((s) => (s === 'recent' ? 'all' : 'recent'))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              scope === 'recent'
                ? 'border-[#78947D] bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                : 'border-[#D6DDD7] text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Recent ({recentFilterIds.length})
          </button>

          <button
            type="button"
            onClick={() => setShowValidationModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8] whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#78947D]" />
            Library Audit
          </button>

          <button
            type="button"
            onClick={handleExportCustomJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportCustomJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#536D5C] px-3.5 py-2 text-xs font-medium text-[#F1F0E8] hover:bg-[#465E4F] dark:bg-[#78947D] dark:text-[#101713] dark:hover:bg-[#8AA68F] whitespace-nowrap"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save Custom
          </button>
        </div>
      </div>

      {/* Create Custom Filter Form */}
      {showCreateForm && (
        <form
          onSubmit={handleSaveSnapshotAsCustom}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[#D6DDD7] bg-white p-4 dark:border-[#303D34] dark:bg-[#18221C]"
        >
          <input
            type="text"
            required
            placeholder="Custom filter name..."
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            className="flex-1 min-w-[200px] rounded-lg border border-[#D6DDD7] bg-transparent px-3 py-2 text-xs text-[#151D18] outline-none focus:border-[#78947D] dark:border-[#303D34] dark:text-[#F1F0E8]"
          />
          <select
            value={newPresetCategory}
            onChange={(e) => setNewPresetCategory(e.target.value as FilterCategoryId)}
            aria-label="Custom filter collection"
            className="rounded-lg border border-[#D6DDD7] bg-white px-3 py-2 text-xs text-[#151D18] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#F1F0E8]"
          >
            {FILTER_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-[#536D5C] px-4 py-2 text-xs font-medium text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]"
          >
            Save Filter
          </button>
        </form>
      )}

      {/* Search + Sort + Category + Subcategory Navigation */}
      <div className="space-y-3 rounded-2xl border border-[#D6DDD7] bg-white p-4 dark:border-[#303D34] dark:bg-[#18221C]">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <FilterSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search 500+ filters..."
            matchCount={filteredPresets.length}
            className="flex-1 min-w-[240px] max-w-lg"
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#6B776F] dark:text-[#A7B2A8]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as FilterSortOption)}
                aria-label="Sort filters"
                className="appearance-none rounded-lg border border-[#D6DDD7] bg-[#F7F9F7] py-2 pl-8 pr-3 text-xs font-medium text-[#151D18] outline-none focus:border-[#78947D] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#F1F0E8]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {scope !== 'favorites' && (
              <button
                type="button"
                onClick={() => setFavoritesOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  favoritesOnly
                    ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                    : 'border-[#D6DDD7] text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-current text-[#78947D]' : ''}`} />
                Favorites only
              </button>
            )}

            <button
              type="button"
              onClick={handleRandomDiscovery}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027] whitespace-nowrap"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Random
            </button>

            <button
              type="button"
              onClick={() => setThumbMode((m) => (m === 'samples' ? 'photo' : 'samples'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027] whitespace-nowrap"
            >
              Previews: {thumbMode === 'samples' ? 'Samples' : 'My Photo'}
            </button>

            {activeCategoryMeta && (
              <button
                type="button"
                onClick={() => onToggleFavoriteCollection(activeCategoryMeta.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  favoriteCollectionIds.includes(activeCategoryMeta.id)
                    ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                    : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
                }`}
              >
                <Pin className="h-3.5 w-3.5" />
                {favoriteCollectionIds.includes(activeCategoryMeta.id) ? 'Pinned' : 'Pin'}
              </button>
            )}
          </div>
        </div>

        {/* 18 Main Category Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll">
          {(
            [
              {id: 'all', label: `All (${presets.length})`},
              {id: 'favorites', label: `Favorites (${favoritePresetIds.length})`},
              {id: 'recent', label: `Recent (${recentFilterIds.length})`},
              ...orderedCategories.map((c) => ({
                id: c.id,
                label: `${favoriteCollectionIds.includes(c.id) ? '★ ' : ''}${c.name}`,
              })),
              ...(presets.some((p) => p.isCustom)
                ? [{id: 'custom' as const, label: `Custom (${presets.filter((p) => p.isCustom).length})`}]
                : []),
            ] as {id: FilterScope; label: string}[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === tab.id
                  ? 'bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                  : 'border border-[#D6DDD7] text-[#5A675F] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Subcategory Bar when a main category is active */}
        {activeSubcategories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#E6ECE7] pt-2.5 pb-0.5 studio-scroll dark:border-[#24332A]">
            <span className="text-[11px] text-[#6B776F] dark:text-[#7E8C81] whitespace-nowrap mr-1">
              Subcategory:
            </span>
            <button
              type="button"
              onClick={() => setSubcategory('all')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                subcategory === 'all'
                  ? 'bg-[#1D3027] text-[#F1F0E8] dark:bg-[#24392F] dark:text-[#F1F0E8]'
                  : 'text-[#5A675F] hover:bg-[#E8EFE9] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
              }`}
            >
              All ({queryResult.totalInScope})
            </button>
            {activeSubcategories.map((sub) => (
              <button
                key={sub.name}
                type="button"
                onClick={() => setSubcategory(sub.name)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  subcategory === sub.name
                    ? 'bg-[#1D3027] text-[#F1F0E8] dark:bg-[#24392F] dark:text-[#F1F0E8]'
                    : 'text-[#5A675F] hover:bg-[#E8EFE9] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
                }`}
              >
                {sub.name}
                <span className="ml-1 font-mono-tabular text-[10px] opacity-70">{sub.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Preview + Visual Filter Grid Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Preview Canvas (Supports Single or Side-by-Side A vs B Comparison) */}
        <div className="space-y-4 lg:col-span-6">
          <div className="relative flex min-h-[360px] h-[52vh] items-center justify-center overflow-hidden rounded-2xl border border-[#D6DDD7] bg-[#0B110E] dark:border-[#303D34]">
            <canvas ref={canvasARef} className="max-h-full max-w-full object-contain" />

            {comparePreset && (
              <>
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                  style={{clipPath: `inset(0 0 0 ${splitPos}%)`}}
                >
                  <canvas ref={canvasBRef} className="max-h-full max-w-full object-contain" />
                </div>
                <div
                  className="absolute inset-y-0 z-10 w-0.5 bg-[#78947D]"
                  style={{left: `${splitPos}%`}}
                >
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPos}
                    onChange={(e) => setSplitPos(Number(e.target.value))}
                    aria-label="Filter A vs B split position"
                    className="absolute inset-y-0 -left-5 w-10 cursor-ew-resize opacity-0"
                  />
                  <div className="pointer-events-none absolute top-1/2 -left-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[#78947D] text-[10px] font-bold text-[#101713] shadow">
                    ↔
                  </div>
                </div>
                <span className="pointer-events-none absolute left-3 top-3 rounded bg-[#101713]/80 px-2 py-0.5 text-[11px] font-medium text-[#F1F0E8]">
                  A: {activePreset?.name}
                </span>
                <span className="pointer-events-none absolute right-3 top-3 rounded bg-[#101713]/80 px-2 py-0.5 text-[11px] font-medium text-[#B7C5B4]">
                  B: {comparePreset.name}
                </span>
              </>
            )}

            {!comparePreset && (
              <button
                type="button"
                onPointerDown={() => setShowOriginal(true)}
                onPointerUp={() => setShowOriginal(false)}
                onPointerLeave={() => setShowOriginal(false)}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg border border-[#303D34] bg-[#101713]/80 px-3 py-1.5 text-xs font-medium text-[#F1F0E8] backdrop-blur-sm"
              >
                <Eye className="h-3.5 w-3.5" />
                {showOriginal ? 'Original' : 'Hold to Compare'}
              </button>
            )}
          </div>

          {activePreset && (
            <div className="space-y-4 rounded-xl border border-[#D6DDD7] bg-white p-4 dark:border-[#303D34] dark:bg-[#18221C]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#5A675F] dark:text-[#A7B2A8]">
                    <span>{activePreset.collection}</span>
                    {activePreset.subcategory && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{activePreset.subcategory}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{activePreset.isCustom ? 'Custom' : 'Built-in'}</span>
                  </div>
                  <h2 className="mt-0.5 text-base font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    {activePreset.name}
                  </h2>
                  <p className="text-xs text-[#5A675F] dark:text-[#A7B2A8]">
                    {activePreset.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(activePreset.id)}
                    className={`rounded-lg border p-2 transition-colors ${
                      favoritePresetIds.includes(activePreset.id)
                        ? 'border-[#78947D] bg-[#E8EFE9] text-[#536D5C] dark:bg-[#1D3027] dark:text-[#B7C5B4]'
                        : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
                    }`}
                    title="Favorite filter"
                  >
                    <Star
                      className={`h-4 w-4 ${favoritePresetIds.includes(activePreset.id) ? 'fill-current' : ''}`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setComparePresetId((prev) =>
                        prev ? null : presets.find((p) => p.id !== activePreset.id)?.id || null
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                      comparePreset
                        ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                        : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
                    }`}
                  >
                    <SplitSquareHorizontal className="h-3.5 w-3.5" />
                    {comparePreset ? 'Exit A/B' : 'Compare A/B'}
                  </button>

                  {activePreset.isCustom && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditingCustom(activePreset)}
                        title="Edit custom filter"
                        className="rounded-lg border border-[#D6DDD7] p-2 text-[#5A675F] hover:text-[#151D18] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPreset(activePreset.id)}
                        title="Delete custom filter"
                        className="rounded-lg border border-[#D6DDD7] p-2 text-[#5A675F] hover:text-red-500 dark:border-[#303D34] dark:text-[#A7B2A8]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {comparePreset && (
                <div className="flex items-center gap-2 rounded-lg border border-[#D6DDD7] bg-[#F4F7F4] p-2.5 text-xs dark:border-[#303D34] dark:bg-[#101713]">
                  <span className="text-[#5A675F] dark:text-[#A7B2A8] whitespace-nowrap">
                    Compare against B:
                  </span>
                  <select
                    value={comparePreset.id}
                    onChange={(e) => setComparePresetId(e.target.value)}
                    className="flex-1 rounded border border-[#D6DDD7] bg-white px-2 py-1 text-xs text-[#151D18] dark:border-[#303D34] dark:bg-[#18221C] dark:text-[#F1F0E8]"
                  >
                    {filteredPresets.slice(0, 120).map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.collection})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6ECE7] pt-3 dark:border-[#24332A]">
                <div className="flex items-center gap-2.5">
                  <Sliders className="h-3.5 w-3.5 text-[#5A675F] dark:text-[#A7B2A8]" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={intensity}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setIntensity(v);
                      onRememberFilterStrength(activePreset.id, v);
                    }}
                    className="studio-slider w-32"
                    aria-label="Filter intensity"
                  />
                  <span className="font-mono-tabular text-xs text-[#536D5C] dark:text-[#B7C5B4] w-9 text-right">
                    {intensity}%
                  </span>
                </div>

                {photo && (
                  <button
                    type="button"
                    onClick={() => onApplyPresetToPhoto(activePreset, intensity)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#536D5C] px-4 py-2 text-xs font-medium text-[#F1F0E8] hover:bg-[#465E4F] dark:bg-[#78947D] dark:text-[#101713] dark:hover:bg-[#8AA68F]"
                  >
                    Apply &amp; Open Editor
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Visual GPU Thumbnail Grid */}
        <div className="flex h-[68vh] flex-col overflow-hidden rounded-2xl border border-[#D6DDD7] bg-white dark:border-[#303D34] dark:bg-[#18221C] lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6ECE7] px-4 py-2.5 text-xs text-[#5A675F] dark:border-[#24332A] dark:text-[#A7B2A8]">
            <span>
              {queryResult.isSearching
                ? `${filteredPresets.length} ${filteredPresets.length === 1 ? 'match' : 'matches'} in ${scopeLabel}`
                : `Showing ${Math.min(visibleLimit, filteredPresets.length)} of ${filteredPresets.length} filters`}
            </span>
            <div className="flex items-center gap-3">
              {scope === 'recent' && recentFilterIds.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecentFilters}
                  className="text-[11px] text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
                >
                  Clear recent
                </button>
              )}
              {queryResult.isSearching && scope !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setScope('all');
                    setSubcategory('all');
                    setFavoritesOnly(false);
                  }}
                  className="text-[11px] font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4]"
                >
                  Search all categories
                </button>
              )}
              {hasActiveControls && (
                <button
                  type="button"
                  onClick={handleResetLibraryControls}
                  className="text-[11px] text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 studio-scroll">
            {filteredPresets.length === 0 ? (
              <FilterEmptyState
                query={searchQuery}
                scope={scope}
                scopeLabel={scopeLabel}
                favoritesOnly={favoritesOnly}
                suggestions={emptySuggestions}
                onClearSearch={() => setSearchQuery('')}
                onSearchAllCategories={() => {
                  setScope('all');
                  setSubcategory('all');
                  setFavoritesOnly(false);
                }}
                onSelectCategory={(categoryId) => {
                  setScope(categoryId);
                  setSubcategory('all');
                  setFavoritesOnly(false);
                  setSearchQuery('');
                }}
                onResetAll={handleResetLibraryControls}
              />
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {filteredPresets.slice(0, visibleLimit).map((preset) => (
                    <FilterThumbnailCard
                      key={preset.id}
                      filter={preset}
                      sourceImageUrl={
                        thumbMode === 'photo' && photo ? photo.originalDataUrl : undefined
                      }
                      selected={activePreset?.id === preset.id}
                      isFavorite={favoritePresetIds.includes(preset.id)}
                      thumbSize={activeProfile.staticThumbSize}
                      highlightQuery={searchQuery}
                      onSelect={() => handleSelectPreset(preset)}
                      onToggleFavorite={() => onToggleFavorite(preset.id)}
                    />
                  ))}
                </div>

                {visibleLimit < filteredPresets.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 48)}
                    className="w-full rounded-lg border border-[#D6DDD7] py-2.5 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027]"
                  >
                    Load 48 more filters ({filteredPresets.length - visibleLimit} remaining)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Custom Filter Modal */}
      {editingCustom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#D6DDD7] bg-white p-5 dark:border-[#303D34] dark:bg-[#18221C] space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6ECE7] pb-3 dark:border-[#24332A]">
              <h3 className="text-sm font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                Edit Custom Filter
              </h3>
              <button
                type="button"
                onClick={() => setEditingCustom(null)}
                className="text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="text-[#5A675F] dark:text-[#A7B2A8]">Filter Name</span>
                <input
                  type="text"
                  value={editingCustom.name}
                  onChange={(e) => setEditingCustom({...editingCustom, name: e.target.value})}
                  className="w-full rounded-lg border border-[#D6DDD7] bg-transparent px-3 py-2 text-[#151D18] outline-none focus:border-[#78947D] dark:border-[#303D34] dark:text-[#F1F0E8]"
                />
              </label>

              {(
                [
                  {key: 'exposure', label: 'Exposure', min: -2, max: 2, step: 0.05},
                  {key: 'contrast', label: 'Contrast', min: -60, max: 60, step: 1},
                  {key: 'temperature', label: 'Temperature', min: -60, max: 60, step: 1},
                  {key: 'saturation', label: 'Saturation', min: -100, max: 60, step: 1},
                  {key: 'filmGrain', label: 'Film Grain', min: 0, max: 80, step: 1},
                  {key: 'vignette', label: 'Vignette', min: -60, max: 60, step: 1},
                ] as const
              ).map((field) => {
                const val = Number(editingCustom.params[field.key] ?? 0);
                return (
                  <div key={field.key} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#2C3730] dark:text-[#A7B2A8]">{field.label}</span>
                      <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                        {field.step < 1 ? val.toFixed(2) : Math.round(val)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={val}
                      onChange={(e) =>
                        setEditingCustom({
                          ...editingCustom,
                          params: {...editingCustom.params, [field.key]: Number(e.target.value)},
                        })
                      }
                      className="studio-slider w-full"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCustom(null)}
                className="rounded-lg border border-[#D6DDD7] px-3 py-1.5 text-xs text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateCustomPreset(editingCustom);
                  setEditingCustom(null);
                  setStatusNotice(`Updated "${editingCustom.name}"`);
                  setTimeout(() => setStatusNotice(null), 2200);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#536D5C] px-4 py-1.5 text-xs font-medium text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]"
              >
                <Check className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Registry Audit / Validation Modal */}
      {showValidationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[84vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#D6DDD7] bg-white p-5 dark:border-[#303D34] dark:bg-[#18221C] space-y-4 studio-scroll">
            <div className="flex items-center justify-between border-b border-[#E6ECE7] pb-3 dark:border-[#24332A]">
              <h3 className="text-sm font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                Filter Library Organization Audit
              </h3>
              <button
                type="button"
                onClick={() => setShowValidationModal(false)}
                className="text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#D6DDD7] p-3 dark:border-[#303D34] dark:bg-[#101713]">
                <p className="text-[#5A675F] dark:text-[#A7B2A8]">Built-in Filters</p>
                <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                  {validationReport.totalFilters}
                </p>
              </div>
              <div className="rounded-xl border border-[#D6DDD7] p-3 dark:border-[#303D34] dark:bg-[#101713]">
                <p className="text-[#5A675F] dark:text-[#A7B2A8]">Main Categories</p>
                <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                  {validationReport.categoryCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#D6DDD7] p-3 dark:border-[#303D34] dark:bg-[#101713]">
                <p className="text-[#5A675F] dark:text-[#A7B2A8]">Subcategories</p>
                <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                  {validationReport.subcategoryCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#D6DDD7] p-3 dark:border-[#303D34] dark:bg-[#101713]">
                <p className="text-[#5A675F] dark:text-[#A7B2A8]">Uncategorized</p>
                <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#536D5C] dark:text-[#B7C5B4]">
                  {validationReport.uncategorizedCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#D6DDD7] p-3 dark:border-[#303D34] dark:bg-[#101713]">
                <p className="text-[#5A675F] dark:text-[#A7B2A8]">Duplicate IDs</p>
                <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#536D5C] dark:text-[#B7C5B4]">
                  {validationReport.duplicateIdCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#D6DDD7] p-3 dark:border-[#303D34] dark:bg-[#101713]">
                <p className="text-[#5A675F] dark:text-[#A7B2A8]">Shared Names</p>
                <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#536D5C] dark:text-[#B7C5B4]">
                  {validationReport.duplicateNameEntries.length}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#E6ECE7] rounded-xl border border-[#D6DDD7] px-3 text-xs dark:divide-[#24332A] dark:border-[#303D34] dark:bg-[#101713]">
              {validationReport.categoryBreakdown.map((c) => (
                <div key={c.categoryId} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#2C3730] dark:text-[#F1F0E8]">{c.name}</span>
                    <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                      {c.count} filters · {c.subcategories.length} subcategories
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B776F] dark:text-[#A7B2A8]">
                    {c.subcategories.map((s) => `${s.name} (${s.count})`).join(' · ')}
                  </p>
                </div>
              ))}
            </div>

            {validationReport.duplicateNameEntries.length > 0 && (
              <div className="rounded-xl border border-[#D6DDD7] p-3 text-xs dark:border-[#303D34] dark:bg-[#101713] space-y-1.5">
                <p className="font-medium text-[#151D18] dark:text-[#F1F0E8]">
                  Cross-category shared names preserved (distinct IDs &amp; grading formulas)
                </p>
                <p className="text-[11px] text-[#5A675F] dark:text-[#A7B2A8]">
                  {validationReport.duplicateNameEntries
                    .map((d) => `${d.name} (${d.categories.join(' / ')})`)
                    .join(' · ')}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
