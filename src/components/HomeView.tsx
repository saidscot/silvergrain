import React from 'react';
import {
  Camera,
  FolderOpen,
  Sliders,
  Sparkles,
  Sun,
  Moon,
  ArrowRight,
  Layers,
  Crop,
  Aperture,
  Gauge,
} from 'lucide-react';
import {FILTER_CATEGORIES} from '../data/filterCategoryBuilder';
import {SAMPLE_ASSETS} from '../data/samplePhotos';
import {
  DeviceCapabilitySummary,
  PerformanceProfileSetting,
  PerformanceProfileSpec,
} from '../engine/performanceProfiles';
import {FilterCategoryId, NavTab, StudioPhoto} from '../types/studio';

interface HomeViewProps {
  photos: StudioPhoto[];
  totalFilterCount: number;
  theme: 'dark' | 'light';
  profileSetting: PerformanceProfileSetting;
  activeProfile: PerformanceProfileSpec;
  deviceCaps: DeviceCapabilitySummary;
  onChangeProfileSetting: (next: PerformanceProfileSetting) => void;
  onToggleTheme: () => void;
  onNavigate: (tab: NavTab) => void;
  onOpenPhotoInEditor: (photoId: string, initialTool?: string) => void;
  onSelectFilterCategory: (categoryId: FilterCategoryId) => void;
  onTriggerImport: () => void;
}

const FEATURED_TOOLS = [
  {
    id: 'filters',
    title: '500+ Optical Filters',
    detail: '15 curated collections with GPU previews and intensity blending',
    icon: Layers,
  },
  {
    id: 'basic',
    title: 'Exposure & Tone',
    detail: 'EV stops, highlights, shadows, temperature, and vibrance',
    icon: Sun,
  },
  {
    id: 'light',
    title: 'RGB Tone Curves',
    detail: 'Master, red, green, blue splines and 3-point levels',
    icon: Sliders,
  },
  {
    id: 'color',
    title: 'HSL & Color Wheels',
    detail: '8-band selective grading, split toning, and 3-way wheels',
    icon: Aperture,
  },
  {
    id: 'effects',
    title: 'Optical & Lens FX',
    detail: 'Portrait blur, anamorphic flare, light leaks, double exposure',
    icon: Sparkles,
  },
  {
    id: 'transform',
    title: 'Geometry & Crop',
    detail: 'Keystone perspective, straighten, aspect ratios, and flip',
    icon: Crop,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  photos,
  totalFilterCount,
  theme,
  profileSetting,
  activeProfile,
  deviceCaps,
  onChangeProfileSetting,
  onToggleTheme,
  onNavigate,
  onOpenPhotoInEditor,
  onSelectFilterCategory,
  onTriggerImport,
}) => {
  // Always anchor the Home hero with the cinematic lush green sunlit forest landscape photograph
  const heroForestPhoto =
    photos.find((p) => p.id === 'sample-forest-6' || p.originalDataUrl === SAMPLE_ASSETS.forestMist) ||
    null;

  const recentPhotos = photos.slice(0, 6);
  const featuredCategories = FILTER_CATEGORIES.slice(0, 6);

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-8 pb-24 md:px-6 md:py-10 md:pb-12">
      {/* Split Hero — Preserves exact geometry & proportions with lush sunlit forest hero */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#D6DDD7] bg-white p-6 dark:border-[#303D34] dark:bg-[#18221C] md:p-8 lg:col-span-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium tracking-wide text-[#5C6960] dark:text-[#A7B2A8]">
                On-Device Darkroom &amp; Optical Camera
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-2.5 py-1.5 text-xs font-medium text-[#2C3730] hover:bg-[#EDF1EE] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>

            <h1 className="font-editorial text-4xl font-medium tracking-tight text-[#151D18] dark:text-[#F1F0E8] sm:text-5xl text-balance">
              Precision optical capture and non-destructive grading.
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-[#5C6960] dark:text-[#A7B2A8]">
              Shoot with {totalFilterCount}+ real-time GPU lens filters, inspect hardware sensor capabilities, shape RGB tone curves, and export full-resolution photographs locally without cloud uploads.
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('camera')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#78947D] px-5 py-2.5 text-sm font-medium text-[#101713] transition-colors hover:bg-[#8BA590] active:bg-[#6A856F]"
              >
                <Camera className="h-4 w-4" />
                Open Camera
              </button>
              <button
                type="button"
                onClick={onTriggerImport}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D6DDD7] px-5 py-2.5 text-sm font-medium text-[#2C3730] transition-colors hover:bg-[#EDF1EE] dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
              >
                <FolderOpen className="h-4 w-4" />
                Import Photo
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#6B776F] dark:text-[#A7B2A8] font-mono-tabular">
              <span>{photos.length} local projects</span>
              <span aria-hidden="true">·</span>
              <span>{totalFilterCount} unified filters</span>
              <span aria-hidden="true">·</span>
              <span>15 collections</span>
            </div>

            {/* Automatic / Manual Performance Profile Switch */}
            <div className="border-t border-[#D6DDD7] pt-4 dark:border-[#303D34]">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C6960] dark:text-[#A7B2A8] mb-2">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Gauge className="h-3.5 w-3.5 text-[#78947D]" />
                  Performance Profile ({activeProfile.label})
                </span>
                <span className="font-mono-tabular">
                  {deviceCaps.webglSupported ? 'GPU Ready' : 'CPU Fallback'} · {deviceCaps.hardwareConcurrency} cores
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#EDF1EE] p-1 dark:bg-[#101713]">
                {(
                  [
                    {id: 'auto', label: 'Auto'},
                    {id: 'economy', label: 'Economy'},
                    {id: 'balanced', label: 'Balanced'},
                    {id: 'high_quality', label: 'High'},
                  ] as {id: PerformanceProfileSetting; label: string}[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeProfileSetting(opt.id)}
                    className={`rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                      profileSetting === opt.id
                        ? 'bg-[#1D3027] text-[#F1F0E8] shadow-xs dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                        : 'text-[#5C6960] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Hero Photograph Container — Optimized 275KB 1200x896 WebP lush sunlit green forest */}
        <div className="relative min-h-[300px] overflow-hidden rounded-2xl border border-[#D6DDD7] bg-[#101713] dark:border-[#303D34] lg:col-span-7">
          <img
            src={SAMPLE_ASSETS.forestHeroWebp}
            alt="Sunlit emerald evergreen forest with natural morning light filtering through pine trees"
            width={1200}
            height={896}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover lg:absolute lg:inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101713]/85 via-[#101713]/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6">
            <div>
              <p className="text-xs text-[#B7C5B4] font-mono-tabular">
                {heroForestPhoto?.exif.focalLength || '35mm'} · {heroForestPhoto?.exif.aperture || 'f/4'} ·{' '}
                {heroForestPhoto?.exif.exposureTime || '1/125s'} · ISO {heroForestPhoto?.exif.iso || 400}
              </p>
              <h2 className="mt-1 text-lg font-medium text-[#F1F0E8]">
                {heroForestPhoto?.title || 'Misty Evergreen Trail'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenPhotoInEditor(heroForestPhoto?.id || photos[0]?.id || 'sample-forest-6')
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#78947D] px-4 py-2 text-xs font-medium text-[#101713] transition-colors hover:bg-[#8BA590]"
            >
              Open in Editor
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Recent Darkroom Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-medium tracking-tight text-[#151D18] dark:text-[#F1F0E8]">
              Recent Darkroom Projects
            </h2>
            <p className="text-xs text-[#5C6960] dark:text-[#A7B2A8]">
              Select any photograph to resume non-destructive editing
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4]"
          >
            View all in Gallery
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {recentPhotos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => onOpenPhotoInEditor(photo.id)}
              className="group text-left focus-visible:outline-2 focus-visible:outline-[#78947D]"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#D6DDD7] bg-[#18221C] dark:border-[#303D34]">
                <img
                  src={photo.thumbnailDataUrl || photo.originalDataUrl}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <p className="mt-2 truncate text-xs font-medium text-[#151D18] dark:text-[#F1F0E8]">
                {photo.title}
              </p>
              <p className="text-[11px] text-[#6B776F] dark:text-[#A7B2A8] font-mono-tabular truncate">
                {photo.width} × {photo.height}
                {photo.exif.iso ? ` · ISO ${photo.exif.iso}` : ''}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Editing Tools & Filter Collections */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <h2 className="text-lg font-medium tracking-tight text-[#151D18] dark:text-[#F1F0E8]">
            Studio Editing Modules
          </h2>
          <div className="divide-y divide-[#D6DDD7] rounded-xl border border-[#D6DDD7] bg-white dark:divide-[#303D34] dark:border-[#303D34] dark:bg-[#18221C]">
            {FEATURED_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    const targetId = heroForestPhoto?.id || photos[0]?.id;
                    if (targetId) onOpenPhotoInEditor(targetId, tool.id);
                    else onNavigate('editor');
                  }}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-[#EDF1EE] dark:hover:bg-[#1D3027]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8EFE9] text-[#536D5C] dark:bg-[#1D3027] dark:text-[#B7C5B4]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#151D18] dark:text-[#F1F0E8]">
                        {tool.title}
                      </p>
                      <p className="truncate text-xs text-[#5C6960] dark:text-[#A7B2A8]">
                        {tool.detail}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#78947D]" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium tracking-tight text-[#151D18] dark:text-[#F1F0E8]">
              Curated Filter Collections
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('presets')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4]"
            >
              <Layers className="h-3.5 w-3.5" />
              Browse all 15 collections ({totalFilterCount})
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {featuredCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectFilterCategory(cat.id)}
                className="group flex items-center gap-3.5 rounded-xl border border-[#D6DDD7] bg-white p-3 text-left transition-colors hover:border-[#78947D] dark:border-[#303D34] dark:bg-[#18221C] dark:hover:bg-[#1D3027]"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#101713]">
                  <img
                    src={cat.sampleImageUrl}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#151D18] dark:text-[#F1F0E8]">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#5C6960] dark:text-[#A7B2A8]">
                    {cat.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
