import {
  CurvePoint,
  EditParams,
  FilterCategoryId,
  FilterCategoryMeta,
  HslChannel,
  HslColorKey,
  LightLeakStyle,
  PresetCollection,
  PresetItem,
} from '../types/studio';
import {SAMPLE_ASSETS} from './samplePhotos';
import {assignFilterSubcategory, buildFilterKeywords} from './filterTaxonomy';

export const FILTER_CATEGORIES: FilterCategoryMeta[] = [
  {
    id: 'nature-landscape',
    name: 'Nature & Landscape',
    shortLabel: 'Nature',
    description: 'Deep evergreen foliage, alpine clarity, coastal waters, and earthy depth.',
    sampleImageUrl: SAMPLE_ASSETS.forestMist,
  },
  {
    id: 'sunlight-golden-hour',
    name: 'Sunlight & Golden Hour',
    shortLabel: 'Golden Hour',
    description: 'Warm amber radiance, honeyed highlights, and late-afternoon sun flare.',
    sampleImageUrl: SAMPLE_ASSETS.mountainSunset,
  },
  {
    id: 'cinematic-movie',
    name: 'Cinematic',
    shortLabel: 'Cinematic',
    description: 'Anamorphic color separation, theatrical shadow rolloff, and silver-screen drama.',
    sampleImageUrl: SAMPLE_ASSETS.nightStreet,
  },
  {
    id: 'vintage-analog-film',
    name: 'Film & Vintage',
    shortLabel: 'Film & Vintage',
    description: '40 distinct 35mm, retro, and classic darkroom emulsions with organic grain and curves.',
    sampleImageUrl: SAMPLE_ASSETS.architecture,
  },
  {
    id: 'portrait-skin',
    name: 'Portrait & Beauty',
    shortLabel: 'Portrait',
    description: 'Natural complexion protection, soft key light, and refined editorial skin tones.',
    sampleImageUrl: SAMPLE_ASSETS.pastelFlowers,
  },
  {
    id: 'black-and-white',
    name: 'Black & White',
    shortLabel: 'B&W',
    description: 'Panchromatic silver prints, high-contrast noir, darkroom selenium, and fine-art mono.',
    sampleImageUrl: SAMPLE_ASSETS.coastalCliffs,
  },
  {
    id: 'warm-cool-styles',
    name: 'Warm & Cool',
    shortLabel: 'Warm & Cool',
    description: 'Focused chromatic moods from caramel bronze and sepia to arctic frost and sage.',
    sampleImageUrl: SAMPLE_ASSETS.coastalCliffs,
  },
  {
    id: 'pastel-dreamy',
    name: 'Pastel & Dreamy',
    shortLabel: 'Pastel',
    description: 'Airy diffused highlights, blush roses, lavender shadows, and delicate softness.',
    sampleImageUrl: SAMPLE_ASSETS.pastelFlowers,
  },
  {
    id: 'moody-dark',
    name: 'Moody & Dark',
    shortLabel: 'Moody',
    description: 'Low-key obsidian shadows, subdued desaturated greens, and velvet contrast.',
    sampleImageUrl: SAMPLE_ASSETS.forestMist,
  },
  {
    id: 'street-urban',
    name: 'Street & Urban',
    shortLabel: 'Street',
    description: 'Reportage acutance, concrete neutrality, subway tungsten, and rainy asphalt grit.',
    sampleImageUrl: SAMPLE_ASSETS.architecture,
  },
  {
    id: 'night-neon',
    name: 'Night & Neon',
    shortLabel: 'Night & Neon',
    description: 'Electric violet-cyan urban glow, wet-street reflections, and low-light clarity.',
    sampleImageUrl: SAMPLE_ASSETS.nightStreet,
  },
  {
    id: 'food-product',
    name: 'Food & Product',
    shortLabel: 'Food & Product',
    description: 'Appetizing warm table light, rich espresso contrast, and clean commercial crispness.',
    sampleImageUrl: SAMPLE_ASSETS.artisanFood,
  },
  {
    id: 'architecture-interior',
    name: 'Architecture & Interior',
    shortLabel: 'Architecture',
    description: 'Neutral travertine whites, clean structural geometry, and Scandinavian wood warmth.',
    sampleImageUrl: SAMPLE_ASSETS.modernInterior,
  },
  {
    id: 'travel-adventure',
    name: 'Travel & Adventure',
    shortLabel: 'Travel',
    description: 'Sun-drenched Mediterranean coasts, desert gold, mountain air, and wanderlust film.',
    sampleImageUrl: SAMPLE_ASSETS.tropicalBeach,
  },
  {
    id: 'creative-special-effects',
    name: 'Creative Effects',
    shortLabel: 'Creative FX',
    description: 'Halation bloom, optical prism leaks, infrared shifts, duotones, and darkroom textures.',
    sampleImageUrl: SAMPLE_ASSETS.nightStreet,
  },
];

export const CATEGORY_ORDER_INDEX: Record<FilterCategoryId, number> = FILTER_CATEGORIES.reduce(
  (acc, item, idx) => {
    acc[item.id] = idx;
    return acc;
  },
  {} as Record<FilterCategoryId, number>
);

export const CATEGORY_MAP: Record<FilterCategoryId, FilterCategoryMeta> = FILTER_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FilterCategoryId, FilterCategoryMeta>
);

export const CATEGORY_SAMPLE_ROTATION: Record<FilterCategoryId, string[]> = {
  'sunlight-golden-hour': [SAMPLE_ASSETS.mountainSunset, SAMPLE_ASSETS.tropicalBeach, SAMPLE_ASSETS.forestHeroWebp],
  'nature-landscape': [SAMPLE_ASSETS.forestMist, SAMPLE_ASSETS.mountainSunset, SAMPLE_ASSETS.coastalCliffs, SAMPLE_ASSETS.tropicalBeach],
  'cinematic-movie': [SAMPLE_ASSETS.nightStreet, SAMPLE_ASSETS.architecture, SAMPLE_ASSETS.mountainSunset, SAMPLE_ASSETS.coastalCliffs],
  'vintage-analog-film': [SAMPLE_ASSETS.architecture, SAMPLE_ASSETS.tropicalBeach, SAMPLE_ASSETS.artisanFood, SAMPLE_ASSETS.modernInterior],
  'portrait-skin': [SAMPLE_ASSETS.pastelFlowers, SAMPLE_ASSETS.modernInterior, SAMPLE_ASSETS.forestHeroWebp],
  'black-and-white': [SAMPLE_ASSETS.coastalCliffs, SAMPLE_ASSETS.architecture, SAMPLE_ASSETS.forestMist],
  'pastel-dreamy': [SAMPLE_ASSETS.pastelFlowers, SAMPLE_ASSETS.tropicalBeach, SAMPLE_ASSETS.modernInterior],
  'moody-dark': [SAMPLE_ASSETS.forestMist, SAMPLE_ASSETS.coastalCliffs, SAMPLE_ASSETS.nightStreet],
  'street-urban': [SAMPLE_ASSETS.architecture, SAMPLE_ASSETS.nightStreet],
  'night-neon': [SAMPLE_ASSETS.nightStreet, SAMPLE_ASSETS.architecture],
  'warm-cool-styles': [SAMPLE_ASSETS.coastalCliffs, SAMPLE_ASSETS.artisanFood, SAMPLE_ASSETS.mountainSunset, SAMPLE_ASSETS.forestMist],
  'food-product': [SAMPLE_ASSETS.artisanFood, SAMPLE_ASSETS.modernInterior],
  'architecture-interior': [SAMPLE_ASSETS.modernInterior, SAMPLE_ASSETS.architecture],
  'travel-adventure': [SAMPLE_ASSETS.tropicalBeach, SAMPLE_ASSETS.mountainSunset, SAMPLE_ASSETS.coastalCliffs, SAMPLE_ASSETS.architecture],
  'creative-special-effects': [SAMPLE_ASSETS.nightStreet, SAMPLE_ASSETS.pastelFlowers, SAMPLE_ASSETS.tropicalBeach, SAMPLE_ASSETS.architecture],
};

export interface FilterSeedSpec {
  name: string;
  desc: string;
  sample?: string;
  exp?: number; // exposure EV
  con?: number; // contrast
  hi?: number; // highlights
  sh?: number; // shadows
  wh?: number; // whites
  bl?: number; // blacks
  temp?: number; // temperature
  tint?: number; // tint
  sat?: number; // saturation
  vib?: number; // vibrance
  clr?: number; // clarity
  tex?: number; // texture
  dhz?: number; // dehaze
  shp?: number; // sharpness
  grn?: number; // filmGrain
  nr?: number; // noiseReduction
  vig?: number; // vignette
  glow?: number; // glow/bloom
  fade?: number; // blackPoint lift 0..38
  gam?: number; // midtone gamma 0.72..1.35
  ca?: number; // chromaticAberration
  ana?: number; // anamorphicFlare
  leak?: LightLeakStyle;
  leakInt?: number;
  ovHue?: number;
  ovOp?: number;
  texOv?: number;
  blur?: number;
  radBlur?: number;
  motBlur?: number;
  mono?: boolean;
  sHiH?: number; // split highlight hue
  sHiS?: number; // split highlight sat
  sShH?: number; // split shadow hue
  sShS?: number; // split shadow sat
  sBal?: number; // split balance
  wShH?: number; // wheel shadow hue
  wShS?: number; // wheel shadow strength
  wMidH?: number;
  wMidS?: number;
  wHiH?: number;
  wHiS?: number;
  rCurve?: number; // -0.09..0.09 red mid shift
  gCurve?: number; // -0.09..0.09 green mid shift
  bCurve?: number; // -0.09..0.09 blue mid shift
  sCurve?: number; // -0.08..0.10 S-curve contrast bend
  hsl?: Partial<Record<HslColorKey, Partial<HslChannel>>>;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const r1 = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const emptyHsl = (): Record<HslColorKey, HslChannel> => ({
  red: {hue: 0, saturation: 0, luminance: 0},
  orange: {hue: 0, saturation: 0, luminance: 0},
  yellow: {hue: 0, saturation: 0, luminance: 0},
  green: {hue: 0, saturation: 0, luminance: 0},
  aqua: {hue: 0, saturation: 0, luminance: 0},
  blue: {hue: 0, saturation: 0, luminance: 0},
  purple: {hue: 0, saturation: 0, luminance: 0},
  magenta: {hue: 0, saturation: 0, luminance: 0},
});

export function buildCategoryFilters(
  categoryId: FilterCategoryId,
  base: Partial<FilterSeedSpec>,
  entries: FilterSeedSpec[]
): PresetItem[] {
  const meta = CATEGORY_MAP[categoryId];
  const samples = CATEGORY_SAMPLE_ROTATION[categoryId];

  return entries.map((spec, index) => {
    const pick = <K extends keyof FilterSeedSpec>(k: K, fallback: number): number => {
      const sv = spec[k];
      if (typeof sv === 'number') return sv;
      const bv = base[k];
      if (typeof bv === 'number') return bv;
      return fallback;
    };

    const fade = clamp(r1(pick('fade', 0)), 0, 42);
    const gamma = clamp(r2(pick('gam', 1.0)), 0.65, 1.45);
    const sCurve = clamp(r2(pick('sCurve', 0)), -0.1, 0.12);
    const rMid = clamp(r2(pick('rCurve', 0)), -0.12, 0.12);
    const gMid = clamp(r2(pick('gCurve', 0)), -0.12, 0.12);
    const bMid = clamp(r2(pick('bCurve', 0)), -0.12, 0.12);

    const toe = r2(clamp(fade / 255, 0, 0.18));
    const masterCurve: CurvePoint[] = [
      [0, toe],
      [0.25, r2(clamp(0.25 - sCurve * 0.65 + toe * 0.45, 0.02, 0.45))],
      [0.5, r2(clamp(0.5 + (gamma - 1) * 0.12, 0.35, 0.65))],
      [0.75, r2(clamp(0.75 + sCurve * 0.65, 0.55, 0.96))],
      [1, r2(clamp(1 - (fade > 14 ? 0.03 : 0), 0.92, 1))],
    ];

    const hslMerged = emptyHsl();
    const applyHslPartial = (src?: Partial<Record<HslColorKey, Partial<HslChannel>>>) => {
      if (!src) return;
      (Object.keys(src) as HslColorKey[]).forEach((band) => {
        const ch = src[band];
        if (!ch) return;
        if (typeof ch.hue === 'number') hslMerged[band].hue = clamp(r1(ch.hue), -100, 100);
        if (typeof ch.saturation === 'number') hslMerged[band].saturation = clamp(r1(ch.saturation), -100, 100);
        if (typeof ch.luminance === 'number') hslMerged[band].luminance = clamp(r1(ch.luminance), -100, 100);
      });
    };
    applyHslPartial(base.hsl);
    applyHslPartial(spec.hsl);

    const params: Partial<EditParams> = {
      exposure: clamp(r2(pick('exp', 0)), -1.5, 1.5),
      contrast: clamp(r1(pick('con', 0)), -60, 70),
      highlights: clamp(r1(pick('hi', 0)), -70, 50),
      shadows: clamp(r1(pick('sh', 0)), -50, 60),
      whites: clamp(r1(pick('wh', 0)), -40, 45),
      blacks: clamp(r1(pick('bl', 0)), -45, 45),
      temperature: clamp(r1(pick('temp', 0)), -65, 65),
      tint: clamp(r1(pick('tint', 0)), -50, 50),
      saturation: clamp(r1(pick('sat', 0)), -100, 60),
      vibrance: clamp(r1(pick('vib', 0)), -50, 65),
      clarity: clamp(r1(pick('clr', 0)), -40, 55),
      texture: clamp(r1(pick('tex', 0)), -40, 45),
      dehaze: clamp(r1(pick('dhz', 0)), -30, 45),
      sharpness: clamp(r1(pick('shp', 8)), 0, 65),
      filmGrain: clamp(r1(pick('grn', 0)), 0, 65),
      noiseReduction: clamp(r1(pick('nr', 0)), 0, 45),
      vignette: clamp(r1(pick('vig', 0)), -60, 35),
      glow: clamp(r1(pick('glow', 0)), 0, 75),
      chromaticAberration: clamp(r1(pick('ca', 0)), 0, 65),
      anamorphicFlare: clamp(r1(pick('ana', 0)), 0, 60),
      lensBlur: clamp(r1(pick('blur', 0)), 0, 55),
      radialBlur: clamp(r1(pick('radBlur', 0)), 0, 45),
      motionBlur: clamp(r1(pick('motBlur', 0)), 0, 45),
      textureOverlay: clamp(r1(pick('texOv', 0)), 0, 55),
      lightLeakStyle: spec.leak ?? base.leak ?? 'none',
      lightLeakIntensity: clamp(r1(pick('leakInt', 0)), 0, 65),
      monochrome: Boolean(spec.mono ?? base.mono ?? false),
      hsl: hslMerged,
      levels: {
        blackPoint: fade,
        midtoneGamma: gamma,
        whitePoint: fade > 18 ? 248 : 255,
      },
      curves: {
        master: masterCurve,
        red: [
          [0, 0],
          [0.5, r2(clamp(0.5 + rMid, 0.35, 0.65))],
          [1, 1],
        ],
        green: [
          [0, 0],
          [0.5, r2(clamp(0.5 + gMid, 0.35, 0.65))],
          [1, 1],
        ],
        blue: [
          [0, r2(clamp(bMid < 0 ? 0.02 : 0, 0, 0.06))],
          [0.5, r2(clamp(0.5 + bMid, 0.35, 0.65))],
          [1, r2(clamp(bMid < -0.02 ? 0.96 : 1, 0.92, 1))],
        ],
      },
      splitToning: {
        highlightHue: Math.round(pick('sHiH', 40)) % 360,
        highlightSat: clamp(r1(pick('sHiS', 0)), 0, 65),
        shadowHue: Math.round(pick('sShH', 210)) % 360,
        shadowSat: clamp(r1(pick('sShS', 0)), 0, 65),
        balance: clamp(r1(pick('sBal', 0)), -60, 60),
      },
      colorWheels: {
        shadows: {
          hue: Math.round(pick('wShH', 210)) % 360,
          strength: clamp(r1(pick('wShS', 0)), 0, 60),
        },
        midtones: {
          hue: Math.round(pick('wMidH', 35)) % 360,
          strength: clamp(r1(pick('wMidS', 0)), 0, 55),
        },
        highlights: {
          hue: Math.round(pick('wHiH', 42)) % 360,
          strength: clamp(r1(pick('wHiS', 0)), 0, 55),
        },
      },
      colorOverlay: {
        hue: Math.round(pick('ovHue', 32)) % 360,
        opacity: clamp(r1(pick('ovOp', 0)), 0, 45),
      },
    };

    const slug = `${categoryId}-${String(index + 1).padStart(2, '0')}`;
    const subcategory = assignFilterSubcategory(categoryId, {
      name: spec.name,
      desc: spec.desc,
      params,
    });
    const keywords = buildFilterKeywords(categoryId, subcategory, {
      name: spec.name,
      desc: spec.desc,
      params,
    });
    return {
      id: `flt-${slug}`,
      categoryId,
      subcategory,
      name: spec.name,
      collection: meta.name as PresetCollection,
      description: spec.desc,
      keywords,
      previewImageUrl: spec.sample || samples[index % samples.length],
      orderIndex: (CATEGORY_ORDER_INDEX[categoryId] ?? 0) * 100 + index,
      params,
    };
  });
}
