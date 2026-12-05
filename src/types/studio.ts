export type NavTab = 'home' | 'camera' | 'editor' | 'presets' | 'gallery';

export type HslColorKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'aqua'
  | 'blue'
  | 'purple'
  | 'magenta';

export interface HslChannel {
  hue: number; // -100 to 100
  saturation: number; // -100 to 100
  luminance: number; // -100 to 100
}

export type CurvePoint = [number, number]; // normalized 0..1

export interface ColorWheelValue {
  hue: number; // 0..360
  strength: number; // 0..100
}

export interface CropRect {
  x: number; // 0..1
  y: number; // 0..1
  width: number; // 0..1
  height: number; // 0..1
}

export type AspectRatioPreset = 'free' | 'original' | '1:1' | '4:3' | '3:2' | '16:9' | '4:5' | '9:16';

export type LightLeakStyle = 'none' | 'amber' | 'crimson' | 'prism' | 'vintage';

export type BlendOverlayMode = 'screen' | 'overlay' | 'multiply' | 'softlight';

export interface EditParams {
  // Basic Adjustments
  exposure: number; // -3.0 to 3.0 EV
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  whites: number; // -100 to 100
  blacks: number; // -100 to 100
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  saturation: number; // -100 to 100
  vibrance: number; // -100 to 100

  // Detail
  sharpness: number; // 0 to 100
  clarity: number; // -100 to 100
  texture: number; // -100 to 100
  dehaze: number; // -100 to 100
  noiseReduction: number; // 0 to 100
  filmGrain: number; // 0 to 100

  // Color & Grading
  hsl: Record<HslColorKey, HslChannel>;
  splitToning: {
    highlightHue: number; // 0..360
    highlightSat: number; // 0..100
    shadowHue: number; // 0..360
    shadowSat: number; // 0..100
    balance: number; // -100..100
  };
  colorWheels: {
    shadows: ColorWheelValue;
    midtones: ColorWheelValue;
    highlights: ColorWheelValue;
  };

  // Light Curves & Levels
  curves: {
    master: CurvePoint[];
    red: CurvePoint[];
    green: CurvePoint[];
    blue: CurvePoint[];
  };
  levels: {
    blackPoint: number; // 0..100
    midtoneGamma: number; // 0.3..2.5
    whitePoint: number; // 155..255
  };

  // Lens & Creative Effects
  vignette: number; // -100 to 100 (negative darkens edges)
  vignetteFeather: number; // 10 to 100
  lensBlur: number; // 0 to 100 (radial portrait/tilt-shift blur)
  blurRadiusCenter: [number, number]; // 0..1 focus target
  radialBlur: number; // 0 to 100
  motionBlur: number; // 0 to 100
  glow: number; // 0 to 100 (bloom/halation)
  chromaticAberration: number; // 0 to 100
  lensDistortion: number; // -100 (pincushion/wide) to 100 (fisheye barrel)
  lightLeakStyle: LightLeakStyle;
  lightLeakIntensity: number; // 0 to 100
  anamorphicFlare: number; // 0 to 100
  gradientFilter: {
    enabled: boolean;
    hue: number; // 0..360
    density: number; // 0..100
    angle: number; // -180..180
    offset: number; // -50..50
  };
  colorOverlay: {
    hue: number; // 0..360
    opacity: number; // 0..100
  };
  textureOverlay: number; // 0 to 100 (organic darkroom paper weave)
  doubleExposure: {
    imageUrl: string | null;
    opacity: number; // 0..100
    mode: BlendOverlayMode;
  };
  macroBoost: number; // 0 to 100

  // Transform
  crop: CropRect;
  aspectPreset: AspectRatioPreset;
  rotate90: number; // 0, 90, 180, 270
  straighten: number; // -45 to 45 deg
  flipH: boolean;
  flipV: boolean;
  perspectiveX: number; // -45 to 45
  perspectiveY: number; // -45 to 45

  // Monochrome toggle
  monochrome: boolean;
}

export type FilterCategoryId =
  | 'nature-landscape'
  | 'sunlight-golden-hour'
  | 'cinematic-movie'
  | 'vintage-analog-film'
  | 'portrait-skin'
  | 'black-and-white'
  | 'warm-cool-styles'
  | 'pastel-dreamy'
  | 'moody-dark'
  | 'street-urban'
  | 'night-neon'
  | 'food-product'
  | 'architecture-interior'
  | 'travel-adventure'
  | 'creative-special-effects';

export type PresetCollection =
  | 'Nature & Landscape'
  | 'Sunlight & Golden Hour'
  | 'Cinematic'
  | 'Film & Vintage'
  | 'Portrait & Beauty'
  | 'Black & White'
  | 'Warm & Cool'
  | 'Pastel & Dreamy'
  | 'Moody & Dark'
  | 'Street & Urban'
  | 'Night & Neon'
  | 'Food & Product'
  | 'Architecture & Interior'
  | 'Travel & Adventure'
  | 'Creative Effects';

export type FilterScope = 'all' | 'favorites' | 'recent' | 'custom' | FilterCategoryId;

export type FilterSortOption =
  | 'default'
  | 'az'
  | 'recent'
  | 'favorites'
  | 'category'
  | 'newest';

export interface FilterCategoryMeta {
  id: FilterCategoryId;
  name: PresetCollection;
  shortLabel: string;
  description: string;
  sampleImageUrl: string;
}

export interface PresetItem {
  id: string;
  categoryId: FilterCategoryId;
  subcategory: string;
  name: string;
  collection: PresetCollection;
  description: string;
  keywords: string[];
  previewImageUrl: string;
  orderIndex?: number;
  createdAt?: number;
  isCustom?: boolean;
  favorite?: boolean;
  params: Partial<EditParams>;
}

export interface DuplicateNameEntry {
  name: string;
  ids: string[];
  categories: PresetCollection[];
}

export interface FilterValidationReport {
  totalFilters: number;
  categoryCount: number;
  subcategoryCount: number;
  uncategorizedCount: number;
  categoryBreakdown: {
    categoryId: FilterCategoryId;
    name: PresetCollection;
    count: number;
    subcategories: {name: string; count: number}[];
  }[];
  uniqueIdCount: number;
  duplicateIdCount: number;
  uniqueSignatureCount: number;
  duplicateSignatureCount: number;
  duplicateNameEntries: DuplicateNameEntry[];
  allHaveParameters: boolean;
  valid: boolean;
}

export interface ExifMetadata {
  make?: string;
  model?: string;
  lens?: string;
  iso?: number;
  exposureTime?: string;
  aperture?: string;
  focalLength?: string;
  dateTaken?: string;
  fileSize?: number;
  format?: string;
}

export interface StudioPhoto {
  id: string;
  title: string;
  sourceType: 'camera' | 'import' | 'sample';
  createdAt: number;
  updatedAt: number;
  favorite: boolean;
  album: string;
  originalDataUrl: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
  editParams: EditParams;
  activePresetId?: string | null;
  activePresetIntensity?: number;
  exif: ExifMetadata;
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  params: EditParams;
  activePresetId?: string | null;
  activePresetIntensity?: number;
}
