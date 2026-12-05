import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Undo2,
  Redo2,
  History,
  SplitSquareHorizontal,
  Eye,
  RotateCcw,
  Download,
  Save,
  BookmarkPlus,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  Upload,
  X,
  BarChart2,
  Check,
  Shuffle,
  Image as ImageIcon,
  Layers,
  Star,
  Clock,
  ArrowUpDown,
  Trash2,
} from 'lucide-react';
import {
  AspectRatioPreset,
  BlendOverlayMode,
  EditParams,
  FilterCategoryId,
  FilterScope,
  FilterSortOption,
  HistoryEntry,
  HslColorKey,
  LightLeakStyle,
  PresetItem,
  StudioPhoto,
} from '../types/studio';
import {CATEGORY_MAP, FILTER_CATEGORIES} from '../data/filterCategoryBuilder';
import {
  applyPresetWithIntensity,
  cloneEditParams,
  createDefaultEditParams,
} from '../engine/defaultParams';
import {
  getSubcategoriesForCategory,
  getSuggestedCategories,
  queryFilterLibrary,
} from '../engine/filterSearchEngine';
import {PerformanceProfileSpec} from '../engine/performanceProfiles';
import {
  computeCanvasHistogram,
  HistogramData,
  StudioWebGLRenderer,
} from '../engine/webglPipeline';
import {PrecisionSlider} from './PrecisionSlider';
import {CurveEditor} from './CurveEditor';
import {ExportModal} from './ExportModal';
import {FilterThumbnailCard} from './FilterThumbnailCard';
import {FilterEmptyState, FilterSearchBar, SORT_OPTIONS} from './FilterSearchBar';

interface EditorViewProps {
  photo: StudioPhoto | null;
  filters: PresetItem[];
  favoriteFilterIds: string[];
  recentFilterIds: string[];
  strengthMemory: Record<string, number>;
  activeProfile: PerformanceProfileSpec;
  initialTool?: string;
  onToggleFavoriteFilter: (id: string) => void;
  onRecordRecentFilter: (id: string) => void;
  onClearRecentFilters: () => void;
  onRememberFilterStrength: (id: string, strength: number) => void;
  onUpdatePhoto: (updated: StudioPhoto) => Promise<void>;
  onSaveNewCopy: (dataUrl: string, width: number, height: number, format: string) => Promise<void>;
  onSaveCustomPreset: (preset: PresetItem) => Promise<void>;
  onOpenGallery: () => void;
}

type ToolSection = 'filters' | 'basic' | 'detail' | 'color' | 'light' | 'effects' | 'transform';

const TOOL_TABS: {id: ToolSection; label: string}[] = [
  {id: 'filters', label: 'Filters'},
  {id: 'basic', label: 'Basic'},
  {id: 'detail', label: 'Detail'},
  {id: 'color', label: 'Color'},
  {id: 'light', label: 'Light'},
  {id: 'effects', label: 'Effects'},
  {id: 'transform', label: 'Transform'},
];

const HSL_BANDS: {key: HslColorKey; label: string; dot: string}[] = [
  {key: 'red', label: 'Red', dot: '#EF4444'},
  {key: 'orange', label: 'Orange', dot: '#F97316'},
  {key: 'yellow', label: 'Yellow', dot: '#EAB308'},
  {key: 'green', label: 'Green', dot: '#22C55E'},
  {key: 'aqua', label: 'Aqua', dot: '#06B6D4'},
  {key: 'blue', label: 'Blue', dot: '#3B82F6'},
  {key: 'purple', label: 'Purple', dot: '#8B5CF6'},
  {key: 'magenta', label: 'Magenta', dot: '#EC4899'},
];

export const EditorView: React.FC<EditorViewProps> = ({
  photo,
  filters,
  favoriteFilterIds,
  recentFilterIds,
  strengthMemory,
  activeProfile,
  initialTool,
  onToggleFavoriteFilter,
  onRecordRecentFilter,
  onClearRecentFilters,
  onRememberFilterStrength,
  onUpdatePhoto,
  onSaveNewCopy,
  onSaveCustomPreset,
  onOpenGallery,
}) => {
  const [params, setParams] = useState<EditParams>(() =>
    photo ? cloneEditParams(photo.editParams) : createDefaultEditParams()
  );
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [activeTool, setActiveTool] = useState<ToolSection>(
    (initialTool as ToolSection) || 'filters'
  );
  const [selectedHsl, setSelectedHsl] = useState<HslColorKey>('orange');

  // Filter browser + non-destructive staging state
  const [filterScope, setFilterScope] = useState<FilterScope>('all');
  const [filterSubcategory, setFilterSubcategory] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<FilterSortOption>('default');
  const [filterQuery, setFilterQuery] = useState('');
  const [thumbSubject, setThumbSubject] = useState<'samples' | 'current'>('samples');
  const [visibleFilterLimit, setVisibleFilterLimit] = useState(36);
  const [stagedFilter, setStagedFilter] = useState<PresetItem | null>(null);
  const [stagedIntensity, setStagedIntensity] = useState<number>(100);
  const [combineWithManual, setCombineWithManual] = useState<boolean>(true);

  // View & comparison states
  const [splitMode, setSplitMode] = useState(false);
  const [splitPos, setSplitPos] = useState(50);
  const [holdingOriginal, setHoldingOriginal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showHistogram, setShowHistogram] = useState(true);
  const [histogram, setHistogram] = useState<HistogramData | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPresetPrompt, setShowPresetPrompt] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetCategoryId, setPresetCategoryId] = useState<FilterCategoryId>('cinematic-movie');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<StudioWebGLRenderer | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [imageReady, setImageReady] = useState(false);

  const filterLookup = useMemo(() => {
    const m = new Map<string, PresetItem>();
    filters.forEach((f) => m.set(f.id, f));
    return m;
  }, [filters]);

  // Sync when switching photo
  useEffect(() => {
    if (!photo) return;
    const initial = cloneEditParams(photo.editParams);
    setParams(initial);
    setStagedFilter(null);
    const seedEntry: HistoryEntry = {
      id: `h-${Date.now()}`,
      label: 'Original State',
      timestamp: Date.now(),
      params: cloneEditParams(initial),
    };
    setHistory([seedEntry]);
    setHistoryIdx(0);
    setImageReady(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageRef.current = img;
      setImageReady(true);
    };
    img.src = photo.originalDataUrl;
  }, [photo?.id]);

  useEffect(() => {
    if (initialTool && TOOL_TABS.some((t) => t.id === initialTool)) {
      setActiveTool(initialTool as ToolSection);
    }
  }, [initialTool]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      rendererRef.current = new StudioWebGLRenderer(canvas);
    } catch {
      rendererRef.current = null;
    }
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [photo?.id]);

  // Effective parameters include non-destructive staged filter preview when comparing
  const displayedParams = useMemo(() => {
    if (holdingOriginal) return createDefaultEditParams();
    if (stagedFilter) {
      return applyPresetWithIntensity(
        params,
        stagedFilter.params,
        stagedIntensity,
        combineWithManual
      );
    }
    return params;
  }, [combineWithManual, holdingOriginal, params, stagedFilter, stagedIntensity]);

  // Render whenever displayedParams or performance profile changes; debounce histogram readback
  useEffect(() => {
    const renderer = rendererRef.current;
    const img = imageRef.current;
    const canvas = canvasRef.current;
    if (!renderer || !img || !canvas || !imageReady) return;

    const maxEdge = activeProfile.editorProxyMaxEdge;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const proxyW = Math.max(64, Math.round(img.naturalWidth * scale));
    const proxyH = Math.max(64, Math.round(img.naturalHeight * scale));

    renderer.render(img, displayedParams, proxyW, proxyH, 0.35);

    if (!showHistogram) return;
    const timer = window.setTimeout(() => {
      if (canvasRef.current) {
        setHistogram(computeCanvasHistogram(canvasRef.current));
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [displayedParams, imageReady, showHistogram, activeProfile.editorProxyMaxEdge]);

  const commitHistory = useCallback(
    (label: string, snapshot?: EditParams) => {
      const target = cloneEditParams(snapshot || params);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        const next = [
          ...sliced,
          {id: `h-${Date.now()}-${Math.random()}`, label, timestamp: Date.now(), params: target},
        ].slice(-40);
        setHistoryIdx(next.length - 1);
        return next;
      });
    },
    [historyIdx, params]
  );

  const handleStageFilter = (filter: PresetItem) => {
    setStagedFilter(filter);
    const remembered = strengthMemory[filter.id];
    setStagedIntensity(typeof remembered === 'number' ? remembered : 100);
    onRecordRecentFilter(filter.id);
  };

  const handleApplyStagedFilter = () => {
    if (!stagedFilter) return;
    const merged = applyPresetWithIntensity(
      params,
      stagedFilter.params,
      stagedIntensity,
      combineWithManual
    );
    setParams(merged);
    commitHistory(`Filter: ${stagedFilter.name} (${stagedIntensity}%)`, merged);
    setSaveNotice(`Applied ${stagedFilter.name}`);
    setTimeout(() => setSaveNotice(null), 2000);
    setStagedFilter(null);
  };

  const handleRandomFilter = () => {
    const pool = filteredEditorFilters.length > 0 ? filteredEditorFilters : filters;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) handleStageFilter(pick);
  };

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    setStagedFilter(null);
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setParams(cloneEditParams(history[nextIdx].params));
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    setStagedFilter(null);
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setParams(cloneEditParams(history[nextIdx].params));
  };

  const handleResetAll = () => {
    setStagedFilter(null);
    const clean = createDefaultEditParams();
    setParams(clean);
    commitHistory('Reset All Adjustments', clean);
  };

  const handleSaveProject = async () => {
    if (!photo || !canvasRef.current) return;
    const finalParams = stagedFilter
      ? applyPresetWithIntensity(params, stagedFilter.params, stagedIntensity, combineWithManual)
      : params;
    if (stagedFilter) {
      setParams(finalParams);
      commitHistory(`Filter: ${stagedFilter.name} (${stagedIntensity}%)`, finalParams);
      setStagedFilter(null);
    }
    const thumb = canvasRef.current.toDataURL('image/jpeg', 0.85);
    await onUpdatePhoto({
      ...photo,
      updatedAt: Date.now(),
      editParams: cloneEditParams(finalParams),
      activePresetId: stagedFilter ? stagedFilter.id : photo.activePresetId,
      activePresetIntensity: stagedFilter ? stagedIntensity : photo.activePresetIntensity,
      thumbnailDataUrl: thumb,
    });
    setSaveNotice('Saved non-destructive project');
    setTimeout(() => setSaveNotice(null), 2200);
  };

  const handleSavePresetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetNameInput.trim();
    if (!trimmed) return;
    const catMeta =
      FILTER_CATEGORIES.find((c) => c.id === presetCategoryId) || FILTER_CATEGORIES[0];
    await onSaveCustomPreset({
      id: `custom-${Date.now()}`,
      name: trimmed,
      categoryId: catMeta.id,
      subcategory: 'Custom',
      collection: catMeta.name,
      description: 'Custom darkroom grading formula',
      keywords: ['custom', catMeta.shortLabel.toLowerCase()],
      previewImageUrl: photo?.originalDataUrl || catMeta.sampleImageUrl,
      createdAt: Date.now(),
      isCustom: true,
      favorite: true,
      params: cloneEditParams(displayedParams),
    });
    setPresetNameInput('');
    setShowPresetPrompt(false);
    setSaveNotice(`Saved filter "${trimmed}"`);
    setTimeout(() => setSaveNotice(null), 2200);
  };

  const applyAspectCrop = (preset: AspectRatioPreset) => {
    if (!photo) return;
    if (preset === 'free' || preset === 'original') {
      const next = {
        ...params,
        aspectPreset: preset,
        crop: {x: 0, y: 0, width: 1, height: 1},
      };
      setParams(next);
      commitHistory(`Aspect ${preset}`, next);
      return;
    }

    const imgRatio = photo.width / Math.max(1, photo.height);
    const [rw, rh] = preset.split(':').map(Number);
    const targetRatio = rw / rh;

    let w = 1;
    let h = 1;
    if (imgRatio > targetRatio) {
      w = targetRatio / imgRatio;
    } else {
      h = imgRatio / targetRatio;
    }
    const next = {
      ...params,
      aspectPreset: preset,
      crop: {
        x: (1 - w) / 2,
        y: (1 - h) / 2,
        width: w,
        height: h,
      },
    };
    setParams(next);
    commitHistory(`Crop ${preset}`, next);
  };

  const handleDoubleExposureFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = {
        ...params,
        doubleExposure: {
          ...params.doubleExposure,
          imageUrl: String(reader.result),
        },
      };
      setParams(next);
      commitHistory('Add Double Exposure Layer', next);
    };
    reader.readAsDataURL(file);
  };

  const editorSubcategories = useMemo(
    () => getSubcategoriesForCategory(filters, filterScope),
    [filters, filterScope]
  );

  const editorQueryResult = useMemo(
    () =>
      queryFilterLibrary({
        filters,
        scope: filterScope,
        subcategory: filterSubcategory,
        favoritesOnly,
        query: filterQuery,
        sortBy,
        favoriteIds: favoriteFilterIds,
        recentIds: recentFilterIds,
      }),
    [
      favoriteFilterIds,
      favoritesOnly,
      filterQuery,
      filterScope,
      filterSubcategory,
      filters,
      recentFilterIds,
      sortBy,
    ]
  );

  const filteredEditorFilters = editorQueryResult.items;

  const editorEmptySuggestions = useMemo(
    () =>
      filteredEditorFilters.length === 0
        ? getSuggestedCategories(filters, filterQuery, filterScope)
        : [],
    [filteredEditorFilters.length, filterQuery, filterScope, filters]
  );

  const editorScopeLabel = useMemo(() => {
    if (filterScope === 'all') return 'All Categories';
    if (filterScope === 'favorites') return 'Favorites';
    if (filterScope === 'recent') return 'Recent';
    if (filterScope === 'custom') return 'Custom';
    return CATEGORY_MAP[filterScope]?.name || filterScope;
  }, [filterScope]);

  const hasActiveEditorControls =
    filterQuery.trim().length > 0 ||
    filterScope !== 'all' ||
    filterSubcategory !== 'all' ||
    favoritesOnly ||
    sortBy !== 'default';

  const handleResetEditorControls = () => {
    setFilterQuery('');
    setFilterScope('all');
    setFilterSubcategory('all');
    setFavoritesOnly(false);
    setSortBy('default');
  };

  useEffect(() => {
    setFilterSubcategory('all');
  }, [filterScope]);

  useEffect(() => {
    setVisibleFilterLimit(36);
  }, [filterScope, filterSubcategory, favoritesOnly, filterQuery, sortBy]);

  const histogramPaths = useMemo(() => {
    if (!histogram) return null;
    const toPath = (bins: number[]) =>
      bins
        .map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i * 2.5).toFixed(1)} ${(48 - v * 44).toFixed(1)}`)
        .join(' ');
    return {
      r: toPath(histogram.r),
      g: toPath(histogram.g),
      b: toPath(histogram.b),
      l: toPath(histogram.l),
    };
  }, [histogram]);

  if (!photo) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-24 text-center px-4">
        <h2 className="text-lg font-semibold text-[#151D18] dark:text-[#F1F0E8]">
          No Photograph Selected
        </h2>
        <p className="mt-2 text-xs text-[#5A675F] dark:text-[#A7B2A8]">
          Open a photograph from your local Gallery or import a file to begin editing.
        </p>
        <button
          type="button"
          onClick={onOpenGallery}
          className="mt-5 rounded-lg bg-[#536D5C] px-4 py-2 text-xs font-medium text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]"
        >
          Browse Gallery
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 pb-20 md:px-6 md:pb-6">
      {/* Editor Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6DDD7] bg-white px-4 py-2.5 dark:border-[#303D34] dark:bg-[#18221C]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#151D18] dark:text-[#F1F0E8]">
              {photo.title}
            </h1>
            <p className="text-[11px] font-mono-tabular text-[#5A675F] dark:text-[#A7B2A8]">
              {photo.width} × {photo.height}
              {photo.exif.focalLength ? ` · ${photo.exif.focalLength}` : ''}
              {photo.exif.aperture ? ` · ${photo.exif.aperture}` : ''}
            </p>
          </div>
          {saveNotice && (
            <span className="inline-flex items-center gap-1 text-xs text-[#536D5C] dark:text-[#B7C5B4]">
              <Check className="h-3.5 w-3.5" />
              {saveNotice}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={historyIdx <= 0}
            onClick={handleUndo}
            title="Undo"
            className="rounded-lg border border-[#D6DDD7] p-2 text-[#2C3730] hover:bg-[#E8EFE9] disabled:opacity-35 dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={historyIdx >= history.length - 1}
            onClick={handleRedo}
            title="Redo"
            className="rounded-lg border border-[#D6DDD7] p-2 text-[#2C3730] hover:bg-[#E8EFE9] disabled:opacity-35 dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            title="Edit History"
            className={`rounded-lg border p-2 ${
              showHistory
                ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                : 'border-[#D6DDD7] text-[#2C3730] dark:border-[#303D34] dark:text-[#A7B2A8]'
            }`}
          >
            <History className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowHistogram((v) => !v)}
            title="Toggle Histogram"
            className={`rounded-lg border p-2 ${
              showHistogram
                ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                : 'border-[#D6DDD7] text-[#2C3730] dark:border-[#303D34] dark:text-[#A7B2A8]'
            }`}
          >
            <BarChart2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSplitMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              splitMode
                ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                : 'border-[#D6DDD7] text-[#2C3730] dark:border-[#303D34] dark:text-[#A7B2A8]'
            }`}
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            Split
          </button>

          <button
            type="button"
            onPointerDown={() => setHoldingOriginal(true)}
            onPointerUp={() => setHoldingOriginal(false)}
            onPointerLeave={() => setHoldingOriginal(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-2.5 py-1.5 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]"
          >
            <Eye className="h-3.5 w-3.5" />
            {holdingOriginal ? 'Original' : 'Hold Original'}
          </button>

          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-2.5 py-1.5 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => setShowPresetPrompt(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-2.5 py-1.5 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save Filter
          </button>

          <button
            type="button"
            onClick={handleSaveProject}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-1.5 text-xs font-medium text-[#151D18] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#536D5C] px-3.5 py-1.5 text-xs font-medium text-[#F1F0E8] hover:bg-[#465E4F] dark:bg-[#78947D] dark:text-[#101713] dark:hover:bg-[#8AA68F]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Canvas Viewport + Inspector Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left/Center Canvas Viewport */}
        <div className="relative flex min-h-[420px] h-[66vh] items-center justify-center overflow-hidden rounded-2xl border border-[#D6DDD7] bg-[#0B110E] dark:border-[#303D34] lg:col-span-8">
          <canvas
            ref={canvasRef}
            onClick={(e) => {
              if (activeTool === 'effects' && params.lensBlur > 0) {
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                const next = {...params, blurRadiusCenter: [nx, ny] as [number, number]};
                setParams(next);
                commitHistory('Move Blur Focus', next);
              }
            }}
            className="max-h-full max-w-full object-contain"
          />

          {/* Interactive Before / After Split Wipe Overlay */}
          {splitMode && (
            <>
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                style={{clipPath: `inset(0 ${100 - splitPos}% 0 0)`}}
              >
                <img
                  src={photo.originalDataUrl}
                  alt="Original reference"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div
                className="absolute inset-y-0 z-10 w-0.5 bg-[#78947D]"
                style={{left: `${splitPos}%`}}
              >
                <input
                  type="range"
                  min={2}
                  max={98}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="Before and after split position"
                  className="absolute inset-y-0 -left-5 w-10 cursor-ew-resize opacity-0"
                />
                <div className="pointer-events-none absolute top-1/2 -left-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[#78947D] text-[10px] font-bold text-[#101713] shadow">
                  ↔
                </div>
              </div>
              <span className="pointer-events-none absolute left-3 top-3 rounded bg-[#101713]/80 px-2 py-0.5 text-[11px] font-medium text-[#F1F0E8]">
                Before
              </span>
              <span className="pointer-events-none absolute right-3 top-3 rounded bg-[#101713]/80 px-2 py-0.5 text-[11px] font-medium text-[#B7C5B4]">
                {stagedFilter ? `${stagedFilter.name} (${stagedIntensity}%)` : 'After'}
              </span>
            </>
          )}

          {/* Staged Filter Preview Banner */}
          {stagedFilter && !splitMode && (
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-[#303D34] bg-[#101713]/85 px-3 py-1.5 text-xs text-[#F1F0E8] backdrop-blur-sm">
              <span className="text-[#B7C5B4] font-medium">Previewing: {stagedFilter.name}</span>
              <span className="font-mono-tabular text-[#A7B2A8]">{stagedIntensity}%</span>
            </div>
          )}

          {/* Live Histogram Overlay */}
          {showHistogram && histogramPaths && (
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-[#303D34] bg-[#101713]/85 p-2 backdrop-blur-sm">
              <svg viewBox="0 0 160 48" className="h-11 w-36">
                <path d={histogramPaths.r} fill="none" stroke="rgba(239,68,68,0.75)" strokeWidth="1.2" />
                <path d={histogramPaths.g} fill="none" stroke="rgba(120,148,125,0.85)" strokeWidth="1.2" />
                <path d={histogramPaths.b} fill="none" stroke="rgba(96,165,250,0.75)" strokeWidth="1.2" />
                <path d={histogramPaths.l} fill="none" stroke="rgba(241,240,232,0.85)" strokeWidth="1.3" />
              </svg>
            </div>
          )}

          {/* History Drawer Overlay */}
          {showHistory && (
            <div className="absolute right-3 top-3 z-20 max-h-72 w-60 overflow-y-auto rounded-xl border border-[#303D34] bg-[#18221C]/95 p-3 shadow-xl backdrop-blur-md studio-scroll">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#F1F0E8]">Edit History</span>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="text-[#A7B2A8] hover:text-[#F1F0E8]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1">
                {history.map((entry, idx) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setStagedFilter(null);
                      setHistoryIdx(idx);
                      setParams(cloneEditParams(entry.params));
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                      idx === historyIdx
                        ? 'bg-[#1D3027] text-[#F1F0E8] font-medium border border-[#536D5C]'
                        : 'text-[#A7B2A8] hover:bg-[#1D3027]/60 hover:text-[#F1F0E8]'
                    }`}
                  >
                    <span className="truncate">{entry.label}</span>
                    <span className="font-mono-tabular text-[10px] opacity-60">#{idx + 1}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Inspector Sidebar */}
        <aside className="flex h-[66vh] flex-col overflow-hidden rounded-2xl border border-[#D6DDD7] bg-white dark:border-[#303D34] dark:bg-[#18221C] lg:col-span-4">
          {/* Tool Section Tabs */}
          <div className="flex items-center overflow-x-auto border-b border-[#E6ECE7] dark:border-[#303D34] studio-scroll">
            {TOOL_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTool(tab.id)}
                className={`flex-1 px-2.5 py-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  activeTool === tab.id
                    ? 'border-b-2 border-[#78947D] text-[#151D18] dark:text-[#F1F0E8]'
                    : 'text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 studio-scroll">
            {/* 500+ UNIFIED FILTERS TAB */}
            {activeTool === 'filters' && (
              <div className="space-y-3.5">
                {/* Active Staged Filter Bar */}
                {stagedFilter && (
                  <div className="rounded-xl border border-[#78947D] bg-[#E8EFE9] p-3 space-y-2.5 dark:bg-[#1D3027]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                          {stagedFilter.name}
                        </p>
                        <p className="truncate text-[10px] text-[#5A675F] dark:text-[#A7B2A8]">
                          {stagedFilter.collection}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-medium text-[#536D5C] dark:text-[#B7C5B4]">
                        {stagedIntensity}%
                      </span>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={stagedIntensity}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setStagedIntensity(v);
                        onRememberFilterStrength(stagedFilter.id, v);
                      }}
                      className="studio-slider w-full"
                      aria-label="Filter strength"
                    />

                    <label className="flex items-center justify-between text-[11px] text-[#2C3730] dark:text-[#A7B2A8] cursor-pointer">
                      <span>Combine with manual adjustments</span>
                      <input
                        type="checkbox"
                        checked={combineWithManual}
                        onChange={(e) => setCombineWithManual(e.target.checked)}
                        className="accent-[#78947D]"
                      />
                    </label>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleApplyStagedFilter}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#536D5C] py-1.5 text-xs font-medium text-[#F1F0E8] hover:bg-[#465E4F] dark:bg-[#78947D] dark:text-[#101713] dark:hover:bg-[#8AA68F]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Apply Filter
                      </button>
                      <button
                        type="button"
                        onClick={() => setStagedFilter(null)}
                        className="rounded-lg border border-[#C7D2C9] px-3 py-1.5 text-xs font-medium text-[#2C3730] hover:bg-white/60 dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#18221C]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Filter Library Header & Shortcuts */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-xs font-semibold tracking-tight text-[#151D18] dark:text-[#F1F0E8]">
                      Filter Library
                    </h2>
                    <p className="font-mono-tabular text-[11px] text-[#5A675F] dark:text-[#A7B2A8]">
                      {filters.length} filters · 15 categories
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setFilterScope((s) => (s === 'favorites' ? 'all' : 'favorites'))
                      }
                      title="Favorites shortcut"
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        filterScope === 'favorites'
                          ? 'border-[#78947D] bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                          : 'border-[#D6DDD7] text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027]'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${filterScope === 'favorites' ? 'fill-current' : ''}`} />
                      <span className="font-mono-tabular">{favoriteFilterIds.length}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterScope((s) => (s === 'recent' ? 'all' : 'recent'))}
                      title="Recently used shortcut"
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        filterScope === 'recent'
                          ? 'border-[#78947D] bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                          : 'border-[#D6DDD7] text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027]'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      <span className="font-mono-tabular">{recentFilterIds.length}</span>
                    </button>
                  </div>
                </div>

                {/* Dark Sage-Focused Search Bar */}
                <FilterSearchBar
                  value={filterQuery}
                  onChange={setFilterQuery}
                  placeholder="Search 500+ filters..."
                  compact
                  matchCount={filteredEditorFilters.length}
                />

                {/* Sorting + Combinable Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative flex items-center flex-1 min-w-[130px]">
                    <ArrowUpDown className="pointer-events-none absolute left-2 h-3 w-3 text-[#6B776F] dark:text-[#A7B2A8]" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as FilterSortOption)}
                      aria-label="Sort filters"
                      className="w-full appearance-none rounded-lg border border-[#D6DDD7] bg-[#F7F9F7] py-1.5 pl-6 pr-2 text-[11px] font-medium text-[#151D18] outline-none focus:border-[#78947D] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#F1F0E8]"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          Sort: {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filterScope !== 'favorites' && (
                    <button
                      type="button"
                      onClick={() => setFavoritesOnly((v) => !v)}
                      title="Combine with favorites only"
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        favoritesOnly
                          ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                          : 'border-[#D6DDD7] text-[#5A675F] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${favoritesOnly ? 'fill-current text-[#78947D]' : ''}`} />
                      Favs
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRandomFilter}
                    title="Random filter discovery"
                    className="rounded-lg border border-[#D6DDD7] p-1.5 text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setThumbSubject((s) => (s === 'samples' ? 'current' : 'samples'))
                    }
                    title={
                      thumbSubject === 'samples'
                        ? 'Switch thumbnails to your active photograph'
                        : 'Switch thumbnails to category sample photographs'
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D6DDD7] px-2 py-1.5 text-[11px] font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027] whitespace-nowrap"
                  >
                    {thumbSubject === 'samples' ? (
                      <>
                        <Layers className="h-3 w-3" />
                        Samples
                      </>
                    ) : (
                      <>
                        <ImageIcon className="h-3 w-3" />
                        Photo
                      </>
                    )}
                  </button>
                </div>

                {/* 18-Category Horizontal Navigation */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 studio-scroll">
                  {(
                    [
                      {id: 'all', label: 'All'},
                      {id: 'favorites', label: 'Favorites'},
                      {id: 'recent', label: 'Recent'},
                      ...FILTER_CATEGORIES.map((c) => ({id: c.id, label: c.shortLabel})),
                      ...(filters.some((f) => f.isCustom) ? [{id: 'custom' as const, label: 'Custom'}] : []),
                    ] as {id: FilterScope; label: string}[]
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFilterScope(cat.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        filterScope === cat.id
                          ? 'bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                          : 'text-[#5A675F] hover:bg-[#E8EFE9] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Subcategory Selector when inside a Main Category */}
                {editorSubcategories.length > 0 && (
                  <div className="flex items-center gap-1 overflow-x-auto pb-1 studio-scroll border-t border-[#E6ECE7] pt-2 dark:border-[#24332A]">
                    <button
                      type="button"
                      onClick={() => setFilterSubcategory('all')}
                      className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        filterSubcategory === 'all'
                          ? 'bg-[#1D3027] text-[#F1F0E8] dark:bg-[#24392F] dark:text-[#F1F0E8]'
                          : 'text-[#5A675F] hover:bg-[#E8EFE9] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
                      }`}
                    >
                      All {editorScopeLabel.split(' ')[0]}
                    </button>
                    {editorSubcategories.map((sub) => (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => setFilterSubcategory(sub.name)}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          filterSubcategory === sub.name
                            ? 'bg-[#1D3027] text-[#F1F0E8] dark:bg-[#24392F] dark:text-[#F1F0E8]'
                            : 'text-[#5A675F] hover:bg-[#E8EFE9] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
                        }`}
                      >
                        {sub.name}
                        <span className="ml-1 font-mono-tabular opacity-70">{sub.count}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Result Count + Scope / Clear Controls */}
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A675F] dark:text-[#A7B2A8]">
                  <span className="font-mono-tabular truncate">
                    {editorQueryResult.isSearching
                      ? `${filteredEditorFilters.length} match${filteredEditorFilters.length === 1 ? '' : 'es'} in ${editorScopeLabel}`
                      : `${filteredEditorFilters.length} in ${editorScopeLabel}`}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {filterScope === 'recent' && recentFilterIds.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearRecentFilters}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4]"
                      >
                        <Trash2 className="h-3 w-3" />
                        Clear recent
                      </button>
                    )}
                    {editorQueryResult.isSearching && filterScope !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setFilterScope('all')}
                        className="text-[11px] font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4] whitespace-nowrap"
                      >
                        All categories
                      </button>
                    )}
                    {hasActiveEditorControls && (
                      <button
                        type="button"
                        onClick={handleResetEditorControls}
                        className="text-[11px] font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4]"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Lazy GPU Visual Thumbnail Grid */}
                {filteredEditorFilters.length === 0 ? (
                  <FilterEmptyState
                    query={filterQuery}
                    scope={filterScope}
                    scopeLabel={editorScopeLabel}
                    favoritesOnly={favoritesOnly}
                    suggestions={editorEmptySuggestions}
                    compact
                    onClearSearch={() => setFilterQuery('')}
                    onSearchAllCategories={() => {
                      setFilterScope('all');
                      setFilterSubcategory('all');
                      setFavoritesOnly(false);
                    }}
                    onSelectCategory={(catId) => {
                      setFilterScope(catId);
                      setFilterSubcategory('all');
                      setFavoritesOnly(false);
                    }}
                    onResetAll={handleResetEditorControls}
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      {filteredEditorFilters.slice(0, visibleFilterLimit).map((filter) => (
                        <FilterThumbnailCard
                          key={filter.id}
                          filter={filter}
                          sourceImageUrl={
                            thumbSubject === 'current' ? photo.originalDataUrl : undefined
                          }
                          selected={stagedFilter?.id === filter.id}
                          isFavorite={favoriteFilterIds.includes(filter.id)}
                          thumbSize={activeProfile.staticThumbSize}
                          compact
                          highlightQuery={filterQuery}
                          onSelect={() => handleStageFilter(filter)}
                          onToggleFavorite={() => onToggleFavoriteFilter(filter.id)}
                        />
                      ))}
                    </div>

                    {visibleFilterLimit < filteredEditorFilters.length && (
                      <button
                        type="button"
                        onClick={() => setVisibleFilterLimit((n) => n + 36)}
                        className="w-full rounded-lg border border-[#D6DDD7] py-2 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027]"
                      >
                        Load more filters ({filteredEditorFilters.length - visibleFilterLimit} remaining)
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTool === 'basic' && (
              <>
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Light &amp; Exposure
                  </h3>
                  <PrecisionSlider
                    label="Exposure"
                    value={params.exposure}
                    min={-3}
                    max={3}
                    step={0.05}
                    unit=" EV"
                    onChange={(v) => setParams((p) => ({...p, exposure: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Brightness"
                    value={params.brightness}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, brightness: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Contrast"
                    value={params.contrast}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, contrast: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Highlights"
                    value={params.highlights}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, highlights: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Shadows"
                    value={params.shadows}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, shadows: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Whites"
                    value={params.whites}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, whites: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Blacks"
                    value={params.blacks}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, blacks: v}))}
                    onCommit={commitHistory}
                  />
                </div>

                <div className="space-y-2 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    White Balance &amp; Presence
                  </h3>
                  <PrecisionSlider
                    label="Temperature"
                    value={params.temperature}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, temperature: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Tint"
                    value={params.tint}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, tint: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Vibrance"
                    value={params.vibrance}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, vibrance: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Saturation"
                    value={params.saturation}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, saturation: v}))}
                    onCommit={commitHistory}
                  />
                </div>
              </>
            )}

            {activeTool === 'detail' && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                  Acutance &amp; Texture
                </h3>
                <PrecisionSlider
                  label="Sharpness"
                  value={params.sharpness}
                  min={0}
                  max={100}
                  onChange={(v) => setParams((p) => ({...p, sharpness: v}))}
                  onCommit={commitHistory}
                />
                <PrecisionSlider
                  label="Clarity"
                  value={params.clarity}
                  min={-100}
                  max={100}
                  onChange={(v) => setParams((p) => ({...p, clarity: v}))}
                  onCommit={commitHistory}
                />
                <PrecisionSlider
                  label="Texture"
                  value={params.texture}
                  min={-100}
                  max={100}
                  onChange={(v) => setParams((p) => ({...p, texture: v}))}
                  onCommit={commitHistory}
                />
                <PrecisionSlider
                  label="Dehaze"
                  value={params.dehaze}
                  min={-100}
                  max={100}
                  onChange={(v) => setParams((p) => ({...p, dehaze: v}))}
                  onCommit={commitHistory}
                />
                <PrecisionSlider
                  label="Noise Reduction"
                  value={params.noiseReduction}
                  min={0}
                  max={100}
                  onChange={(v) => setParams((p) => ({...p, noiseReduction: v}))}
                  onCommit={commitHistory}
                />
                <PrecisionSlider
                  label="Film Grain"
                  value={params.filmGrain}
                  min={0}
                  max={100}
                  onChange={(v) => setParams((p) => ({...p, filmGrain: v}))}
                  onCommit={commitHistory}
                />
                <PrecisionSlider
                  label="Macro Micro-Contrast"
                  value={params.macroBoost}
                  min={0}
                  max={100}
                  onChange={(v) => setParams((p) => ({...p, macroBoost: v}))}
                  onCommit={commitHistory}
                />
              </div>
            )}

            {activeTool === 'color' && (
              <div className="space-y-5">
                <label className="flex items-center justify-between rounded-lg border border-[#D6DDD7] px-3 py-2 text-xs font-medium text-[#151D18] dark:border-[#303D34] dark:text-[#F1F0E8] cursor-pointer">
                  <span>Monochrome Conversion</span>
                  <input
                    type="checkbox"
                    checked={params.monochrome}
                    onChange={(e) => {
                      const next = {...params, monochrome: e.target.checked};
                      setParams(next);
                      commitHistory('Toggle Monochrome', next);
                    }}
                    className="accent-[#78947D]"
                  />
                </label>

                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    HSL Selective Color
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {HSL_BANDS.map((b) => (
                      <button
                        key={b.key}
                        type="button"
                        onClick={() => setSelectedHsl(b.key)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                          selectedHsl === b.key
                            ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                            : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{backgroundColor: b.dot}} />
                        {b.label}
                      </button>
                    ))}
                  </div>

                  <PrecisionSlider
                    label={`${selectedHsl.toUpperCase()} Hue`}
                    value={params.hsl[selectedHsl].hue}
                    min={-100}
                    max={100}
                    onChange={(v) =>
                      setParams((p) => ({
                        ...p,
                        hsl: {...p.hsl, [selectedHsl]: {...p.hsl[selectedHsl], hue: v}},
                      }))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label={`${selectedHsl.toUpperCase()} Saturation`}
                    value={params.hsl[selectedHsl].saturation}
                    min={-100}
                    max={100}
                    onChange={(v) =>
                      setParams((p) => ({
                        ...p,
                        hsl: {...p.hsl, [selectedHsl]: {...p.hsl[selectedHsl], saturation: v}},
                      }))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label={`${selectedHsl.toUpperCase()} Luminance`}
                    value={params.hsl[selectedHsl].luminance}
                    min={-100}
                    max={100}
                    onChange={(v) =>
                      setParams((p) => ({
                        ...p,
                        hsl: {...p.hsl, [selectedHsl]: {...p.hsl[selectedHsl], luminance: v}},
                      }))
                    }
                    onCommit={commitHistory}
                  />
                </div>

                <div className="space-y-3 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    3-Way Color Wheels
                  </h3>
                  {(['shadows', 'midtones', 'highlights'] as const).map((zone) => (
                    <div
                      key={zone}
                      className="rounded-lg border border-[#D6DDD7] p-2.5 dark:border-[#303D34] space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="capitalize font-medium text-[#2C3730] dark:text-[#F1F0E8]">
                          {zone}
                        </span>
                        <span
                          className="h-3 w-3 rounded-full border border-white/20"
                          style={{
                            backgroundColor: `hsl(${params.colorWheels[zone].hue}, 80%, 55%)`,
                            opacity: Math.max(0.25, params.colorWheels[zone].strength / 100),
                          }}
                        />
                      </div>
                      <PrecisionSlider
                        label="Hue Angle"
                        value={params.colorWheels[zone].hue}
                        min={0}
                        max={360}
                        unit="°"
                        onChange={(v) =>
                          setParams((p) => ({
                            ...p,
                            colorWheels: {
                              ...p.colorWheels,
                              [zone]: {...p.colorWheels[zone], hue: v},
                            },
                          }))
                        }
                        onCommit={commitHistory}
                      />
                      <PrecisionSlider
                        label="Strength"
                        value={params.colorWheels[zone].strength}
                        min={0}
                        max={100}
                        onChange={(v) =>
                          setParams((p) => ({
                            ...p,
                            colorWheels: {
                              ...p.colorWheels,
                              [zone]: {...p.colorWheels[zone], strength: v},
                            },
                          }))
                        }
                        onCommit={commitHistory}
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Split Toning
                  </h3>
                  <PrecisionSlider
                    label="Highlight Hue"
                    value={params.splitToning.highlightHue}
                    min={0}
                    max={360}
                    unit="°"
                    defaultValue={42}
                    onChange={(v) =>
                      setParams((p) => ({...p, splitToning: {...p.splitToning, highlightHue: v}}))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Highlight Saturation"
                    value={params.splitToning.highlightSat}
                    min={0}
                    max={100}
                    onChange={(v) =>
                      setParams((p) => ({...p, splitToning: {...p.splitToning, highlightSat: v}}))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Shadow Hue"
                    value={params.splitToning.shadowHue}
                    min={0}
                    max={360}
                    unit="°"
                    defaultValue={215}
                    onChange={(v) =>
                      setParams((p) => ({...p, splitToning: {...p.splitToning, shadowHue: v}}))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Shadow Saturation"
                    value={params.splitToning.shadowSat}
                    min={0}
                    max={100}
                    onChange={(v) =>
                      setParams((p) => ({...p, splitToning: {...p.splitToning, shadowSat: v}}))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Balance"
                    value={params.splitToning.balance}
                    min={-100}
                    max={100}
                    onChange={(v) =>
                      setParams((p) => ({...p, splitToning: {...p.splitToning, balance: v}}))
                    }
                    onCommit={commitHistory}
                  />
                </div>
              </div>
            )}

            {activeTool === 'light' && (
              <div className="space-y-5">
                <CurveEditor
                  curves={params.curves}
                  onChange={(channel, points) =>
                    setParams((p) => ({
                      ...p,
                      curves: {...p.curves, [channel]: points},
                    }))
                  }
                  onCommit={(label) => commitHistory(label)}
                />

                <div className="space-y-2 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Levels
                  </h3>
                  <PrecisionSlider
                    label="Black Point"
                    value={params.levels.blackPoint}
                    min={0}
                    max={100}
                    defaultValue={0}
                    onChange={(v) =>
                      setParams((p) => ({...p, levels: {...p.levels, blackPoint: v}}))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Midtone Gamma"
                    value={params.levels.midtoneGamma}
                    min={0.4}
                    max={2.2}
                    step={0.05}
                    defaultValue={1.0}
                    onChange={(v) =>
                      setParams((p) => ({...p, levels: {...p.levels, midtoneGamma: v}}))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="White Point"
                    value={params.levels.whitePoint}
                    min={155}
                    max={255}
                    defaultValue={255}
                    onChange={(v) =>
                      setParams((p) => ({...p, levels: {...p.levels, whitePoint: v}}))
                    }
                    onCommit={commitHistory}
                  />
                </div>
              </div>
            )}

            {activeTool === 'effects' && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Optics &amp; Lens Simulation
                  </h3>
                  <PrecisionSlider
                    label="Vignette"
                    value={params.vignette}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, vignette: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Vignette Feather"
                    value={params.vignetteFeather}
                    min={15}
                    max={95}
                    defaultValue={55}
                    onChange={(v) => setParams((p) => ({...p, vignetteFeather: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Portrait / Tilt Lens Blur"
                    value={params.lensBlur}
                    min={0}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, lensBlur: v}))}
                    onCommit={commitHistory}
                  />
                  {params.lensBlur > 0 && (
                    <p className="text-[11px] text-[#536D5C] dark:text-[#B7C5B4]">
                      Click anywhere on the image canvas to reposition focal point.
                    </p>
                  )}
                  <PrecisionSlider
                    label="Radial Zoom Blur"
                    value={params.radialBlur}
                    min={0}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, radialBlur: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Motion Blur"
                    value={params.motionBlur}
                    min={0}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, motionBlur: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Optical Glow / Bloom"
                    value={params.glow}
                    min={0}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, glow: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Chromatic Aberration"
                    value={params.chromaticAberration}
                    min={0}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, chromaticAberration: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Wide / Fisheye Distortion"
                    value={params.lensDistortion}
                    min={-100}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, lensDistortion: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Anamorphic Blue Streak"
                    value={params.anamorphicFlare}
                    min={0}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, anamorphicFlare: v}))}
                    onCommit={commitHistory}
                  />
                </div>

                <div className="space-y-2 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Light Leaks &amp; Darkroom Textures
                  </h3>
                  <div className="grid grid-cols-5 gap-1">
                    {(['none', 'amber', 'crimson', 'prism', 'vintage'] as LightLeakStyle[]).map(
                      (style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => {
                            const next = {
                              ...params,
                              lightLeakStyle: style,
                              lightLeakIntensity:
                                style === 'none' ? 0 : Math.max(35, params.lightLeakIntensity),
                            };
                            setParams(next);
                            commitHistory(`Light Leak ${style}`, next);
                          }}
                          className={`rounded-md border py-1.5 text-[11px] capitalize ${
                            params.lightLeakStyle === style
                              ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                              : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
                          }`}
                        >
                          {style}
                        </button>
                      )
                    )}
                  </div>
                  {params.lightLeakStyle !== 'none' && (
                    <PrecisionSlider
                      label="Light Leak Intensity"
                      value={params.lightLeakIntensity}
                      min={0}
                      max={100}
                      onChange={(v) => setParams((p) => ({...p, lightLeakIntensity: v}))}
                      onCommit={commitHistory}
                    />
                  )}
                  <PrecisionSlider
                    label="Paper Texture Overlay"
                    value={params.textureOverlay}
                    min={0}
                    max={100}
                    onChange={(v) => setParams((p) => ({...p, textureOverlay: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Color Overlay Hue"
                    value={params.colorOverlay.hue}
                    min={0}
                    max={360}
                    unit="°"
                    defaultValue={32}
                    onChange={(v) =>
                      setParams((p) => ({...p, colorOverlay: {...p.colorOverlay, hue: v}}))
                    }
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Color Overlay Opacity"
                    value={params.colorOverlay.opacity}
                    min={0}
                    max={100}
                    onChange={(v) =>
                      setParams((p) => ({...p, colorOverlay: {...p.colorOverlay, opacity: v}}))
                    }
                    onCommit={commitHistory}
                  />
                </div>

                <div className="space-y-2 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <label className="flex items-center justify-between text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8] cursor-pointer">
                    <span>Graduated ND / Color Filter</span>
                    <input
                      type="checkbox"
                      checked={params.gradientFilter.enabled}
                      onChange={(e) => {
                        const next = {
                          ...params,
                          gradientFilter: {...params.gradientFilter, enabled: e.target.checked},
                        };
                        setParams(next);
                        commitHistory('Toggle Graduated Filter', next);
                      }}
                      className="accent-[#78947D]"
                    />
                  </label>
                  {params.gradientFilter.enabled && (
                    <>
                      <PrecisionSlider
                        label="Gradient Density"
                        value={params.gradientFilter.density}
                        min={0}
                        max={100}
                        defaultValue={35}
                        onChange={(v) =>
                          setParams((p) => ({
                            ...p,
                            gradientFilter: {...p.gradientFilter, density: v},
                          }))
                        }
                        onCommit={commitHistory}
                      />
                      <PrecisionSlider
                        label="Gradient Hue"
                        value={params.gradientFilter.hue}
                        min={0}
                        max={360}
                        unit="°"
                        defaultValue={210}
                        onChange={(v) =>
                          setParams((p) => ({
                            ...p,
                            gradientFilter: {...p.gradientFilter, hue: v},
                          }))
                        }
                        onCommit={commitHistory}
                      />
                      <PrecisionSlider
                        label="Gradient Angle"
                        value={params.gradientFilter.angle}
                        min={-180}
                        max={180}
                        unit="°"
                        onChange={(v) =>
                          setParams((p) => ({
                            ...p,
                            gradientFilter: {...p.gradientFilter, angle: v},
                          }))
                        }
                        onCommit={commitHistory}
                      />
                    </>
                  )}
                </div>

                <div className="space-y-2.5 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                      Double Exposure
                    </h3>
                    {params.doubleExposure.imageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = {
                            ...params,
                            doubleExposure: {...params.doubleExposure, imageUrl: null},
                          };
                          setParams(next);
                          commitHistory('Clear Double Exposure', next);
                        }}
                        className="text-[11px] text-red-500 hover:underline"
                      >
                        Remove Layer
                      </button>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#C7D2C9] px-3 py-2.5 text-xs text-[#2C3730] hover:border-[#78947D] dark:border-[#303D34] dark:text-[#A7B2A8]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {params.doubleExposure.imageUrl
                        ? 'Replace Overlay Image'
                        : 'Load Second Exposure'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleDoubleExposureFile}
                      className="hidden"
                    />
                  </label>
                  {params.doubleExposure.imageUrl && (
                    <>
                      <div className="grid grid-cols-4 gap-1">
                        {(['screen', 'overlay', 'multiply', 'softlight'] as BlendOverlayMode[]).map(
                          (m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => {
                                const next = {
                                  ...params,
                                  doubleExposure: {...params.doubleExposure, mode: m},
                                };
                                setParams(next);
                                commitHistory(`Blend ${m}`, next);
                              }}
                              className={`rounded-md border py-1 text-[11px] capitalize ${
                                params.doubleExposure.mode === m
                                  ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                                  : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
                              }`}
                            >
                              {m}
                            </button>
                          )
                        )}
                      </div>
                      <PrecisionSlider
                        label="Exposure Mix"
                        value={params.doubleExposure.opacity}
                        min={0}
                        max={100}
                        defaultValue={35}
                        onChange={(v) =>
                          setParams((p) => ({
                            ...p,
                            doubleExposure: {...p.doubleExposure, opacity: v},
                          }))
                        }
                        onCommit={commitHistory}
                      />
                    </>
                  )}
                </div>
              </div>
            )}

            {activeTool === 'transform' && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Aspect Ratio Crop
                  </h3>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      ['free', '1:1', '4:3', '3:2', '16:9', '4:5', '9:16'] as AspectRatioPreset[]
                    ).map((ar) => (
                      <button
                        key={ar}
                        type="button"
                        onClick={() => applyAspectCrop(ar)}
                        className={`rounded-lg border py-1.5 text-xs font-mono-tabular capitalize ${
                          params.aspectPreset === ar
                            ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                            : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
                        }`}
                      >
                        {ar}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Orientation &amp; Flip
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = {...params, rotate90: (params.rotate90 + 90) % 360};
                        setParams(next);
                        commitHistory('Rotate 90°', next);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D6DDD7] py-2 text-xs text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      90°
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = {...params, flipH: !params.flipH};
                        setParams(next);
                        commitHistory('Flip Horizontal', next);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs ${
                        params.flipH
                          ? 'border-[#78947D] bg-[#1D3027] text-[#F1F0E8]'
                          : 'border-[#D6DDD7] text-[#2C3730] dark:border-[#303D34] dark:text-[#F1F0E8]'
                      }`}
                    >
                      <FlipHorizontal className="h-3.5 w-3.5" />
                      Flip H
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = {...params, flipV: !params.flipV};
                        setParams(next);
                        commitHistory('Flip Vertical', next);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs ${
                        params.flipV
                          ? 'border-[#78947D] bg-[#1D3027] text-[#F1F0E8]'
                          : 'border-[#D6DDD7] text-[#2C3730] dark:border-[#303D34] dark:text-[#F1F0E8]'
                      }`}
                    >
                      <FlipVertical className="h-3.5 w-3.5" />
                      Flip V
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#E6ECE7] pt-4 dark:border-[#24332A]">
                  <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                    Straighten &amp; Perspective Keystone
                  </h3>
                  <PrecisionSlider
                    label="Straighten"
                    value={params.straighten}
                    min={-45}
                    max={45}
                    step={0.5}
                    unit="°"
                    onChange={(v) => setParams((p) => ({...p, straighten: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Vertical Keystone"
                    value={params.perspectiveX}
                    min={-45}
                    max={45}
                    onChange={(v) => setParams((p) => ({...p, perspectiveX: v}))}
                    onCommit={commitHistory}
                  />
                  <PrecisionSlider
                    label="Horizontal Keystone"
                    value={params.perspectiveY}
                    min={-45}
                    max={45}
                    onChange={(v) => setParams((p) => ({...p, perspectiveY: v}))}
                    onCommit={commitHistory}
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Save Custom Filter Modal */}
      {showPresetPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSavePresetConfirm}
            className="w-full max-w-sm rounded-xl border border-[#D6DDD7] bg-white p-5 dark:border-[#303D34] dark:bg-[#18221C] space-y-4"
          >
            <h3 className="text-sm font-semibold text-[#151D18] dark:text-[#F1F0E8]">
              Save Custom Filter Formula
            </h3>
            <input
              type="text"
              autoFocus
              required
              placeholder="e.g., Forest Canopy Film"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              className="w-full rounded-lg border border-[#D6DDD7] bg-transparent px-3 py-2 text-xs text-[#151D18] outline-none focus:border-[#78947D] dark:border-[#303D34] dark:text-[#F1F0E8]"
            />
            <select
              value={presetCategoryId}
              onChange={(e) => setPresetCategoryId(e.target.value as FilterCategoryId)}
              aria-label="Filter category"
              className="w-full rounded-lg border border-[#D6DDD7] bg-white px-3 py-2 text-xs text-[#151D18] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#F1F0E8]"
            >
              {FILTER_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPresetPrompt(false)}
                className="rounded-lg border border-[#D6DDD7] px-3 py-1.5 text-xs text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#536D5C] px-4 py-1.5 text-xs font-medium text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]"
              >
                Save Filter
              </button>
            </div>
          </form>
        </div>
      )}

      {showExportModal && (
        <ExportModal
          photo={photo}
          params={displayedParams}
          onClose={() => setShowExportModal(false)}
          onSaveNewToGallery={onSaveNewCopy}
        />
      )}
    </div>
  );
};
