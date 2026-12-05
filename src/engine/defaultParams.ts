import {EditParams, HslChannel, HslColorKey} from '../types/studio';

const defaultHslChannel = (): HslChannel => ({
  hue: 0,
  saturation: 0,
  luminance: 0,
});

export function createDefaultEditParams(): EditParams {
  return {
    exposure: 0,
    brightness: 0,
    contrast: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    temperature: 0,
    tint: 0,
    saturation: 0,
    vibrance: 0,

    sharpness: 0,
    clarity: 0,
    texture: 0,
    dehaze: 0,
    noiseReduction: 0,
    filmGrain: 0,

    hsl: {
      red: defaultHslChannel(),
      orange: defaultHslChannel(),
      yellow: defaultHslChannel(),
      green: defaultHslChannel(),
      aqua: defaultHslChannel(),
      blue: defaultHslChannel(),
      purple: defaultHslChannel(),
      magenta: defaultHslChannel(),
    },
    splitToning: {
      highlightHue: 42,
      highlightSat: 0,
      shadowHue: 215,
      shadowSat: 0,
      balance: 0,
    },
    colorWheels: {
      shadows: {hue: 210, strength: 0},
      midtones: {hue: 35, strength: 0},
      highlights: {hue: 45, strength: 0},
    },

    curves: {
      master: [
        [0, 0],
        [0.25, 0.25],
        [0.5, 0.5],
        [0.75, 0.75],
        [1, 1],
      ],
      red: [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
      ],
      green: [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
      ],
      blue: [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
      ],
    },
    levels: {
      blackPoint: 0,
      midtoneGamma: 1.0,
      whitePoint: 255,
    },

    vignette: 0,
    vignetteFeather: 55,
    lensBlur: 0,
    blurRadiusCenter: [0.5, 0.45],
    radialBlur: 0,
    motionBlur: 0,
    glow: 0,
    chromaticAberration: 0,
    lensDistortion: 0,
    lightLeakStyle: 'none',
    lightLeakIntensity: 0,
    anamorphicFlare: 0,
    gradientFilter: {
      enabled: false,
      hue: 210,
      density: 35,
      angle: 0,
      offset: 0,
    },
    colorOverlay: {
      hue: 32,
      opacity: 0,
    },
    textureOverlay: 0,
    doubleExposure: {
      imageUrl: null,
      opacity: 35,
      mode: 'screen',
    },
    macroBoost: 0,

    crop: {x: 0, y: 0, width: 1, height: 1},
    aspectPreset: 'free',
    rotate90: 0,
    straighten: 0,
    flipH: false,
    flipV: false,
    perspectiveX: 0,
    perspectiveY: 0,

    monochrome: false,
  };
}

export function cloneEditParams(params: EditParams): EditParams {
  return JSON.parse(JSON.stringify(params)) as EditParams;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const PARAM_LIMITS: Partial<Record<keyof EditParams, [number, number]>> = {
  exposure: [-3, 3],
  brightness: [-100, 100],
  contrast: [-100, 100],
  highlights: [-100, 100],
  shadows: [-100, 100],
  whites: [-100, 100],
  blacks: [-100, 100],
  temperature: [-100, 100],
  tint: [-100, 100],
  saturation: [-100, 100],
  vibrance: [-100, 100],
  sharpness: [0, 100],
  clarity: [-100, 100],
  texture: [-100, 100],
  dehaze: [-100, 100],
  noiseReduction: [0, 100],
  filmGrain: [0, 100],
  vignette: [-100, 100],
  lensBlur: [0, 100],
  radialBlur: [0, 100],
  motionBlur: [0, 100],
  glow: [0, 100],
  chromaticAberration: [0, 100],
  lensDistortion: [-100, 100],
  lightLeakIntensity: [0, 100],
  anamorphicFlare: [0, 100],
  textureOverlay: [0, 100],
  macroBoost: [0, 100],
};

/**
 * True parametric interpolation of a filter preset at 0..100% intensity.
 * - At 0%: returns an unchanged copy of `base` (preserving transforms/manual edits when `combineWithBase` is true).
 * - At 100%: applies full preset parameters.
 * - Intermediate values smoothly interpolate every scalar, curve, gamma, HSL band, split tone, and color wheel.
 */
export function applyPresetWithIntensity(
  base: EditParams,
  preset: Partial<EditParams>,
  intensityPercent: number,
  combineWithBase = false
): EditParams {
  const t = clamp(intensityPercent / 100, 0, 1);
  if (t <= 0.0001) {
    return combineWithBase ? cloneEditParams(base) : {
      ...createDefaultEditParams(),
      crop: {...base.crop},
      aspectPreset: base.aspectPreset,
      rotate90: base.rotate90,
      straighten: base.straighten,
      flipH: base.flipH,
      flipV: base.flipV,
      perspectiveX: base.perspectiveX,
      perspectiveY: base.perspectiveY,
      doubleExposure: {...base.doubleExposure},
    };
  }

  const def = createDefaultEditParams();
  const out = cloneEditParams(base);

  const numericKeys = Object.keys(PARAM_LIMITS) as (keyof EditParams)[];

  for (const key of numericKeys) {
    const [min, max] = PARAM_LIMITS[key]!;
    const targetVal = preset[key];
    const presetDelta = typeof targetVal === 'number' ? (targetVal - (def[key] as number)) * t : 0;
    if (combineWithBase) {
      (out[key] as number) = clamp((base[key] as number) + presetDelta, min, max);
    } else {
      (out[key] as number) = clamp((def[key] as number) + presetDelta, min, max);
    }
  }

  // Smooth monochrome transition: if preset is monochrome, desaturate smoothly up to full mono at t >= 0.85
  if (preset.monochrome) {
    if (t >= 0.85) {
      out.monochrome = true;
    } else {
      out.monochrome = false;
      out.saturation = clamp(lerp(combineWithBase ? base.saturation : 0, -100, t), -100, 100);
    }
  } else if (!combineWithBase) {
    out.monochrome = false;
  }

  if (preset.lightLeakStyle && preset.lightLeakStyle !== 'none') {
    out.lightLeakStyle = t > 0.02 ? preset.lightLeakStyle : (combineWithBase ? base.lightLeakStyle : 'none');
  } else if (!combineWithBase) {
    out.lightLeakStyle = 'none';
  }

  if (preset.colorOverlay) {
    out.colorOverlay = {
      hue: preset.colorOverlay.hue,
      opacity: clamp(lerp(combineWithBase ? base.colorOverlay.opacity : 0, preset.colorOverlay.opacity, t), 0, 100),
    };
  } else if (!combineWithBase) {
    out.colorOverlay = def.colorOverlay;
  }

  if (preset.splitToning) {
    out.splitToning = {
      highlightHue: preset.splitToning.highlightHue,
      highlightSat: lerp(combineWithBase ? base.splitToning.highlightSat : 0, preset.splitToning.highlightSat, t),
      shadowHue: preset.splitToning.shadowHue,
      shadowSat: lerp(combineWithBase ? base.splitToning.shadowSat : 0, preset.splitToning.shadowSat, t),
      balance: lerp(combineWithBase ? base.splitToning.balance : 0, preset.splitToning.balance, t),
    };
  } else if (!combineWithBase) {
    out.splitToning = def.splitToning;
  }

  if (preset.colorWheels) {
    out.colorWheels = {
      shadows: {
        hue: preset.colorWheels.shadows.hue,
        strength: lerp(combineWithBase ? base.colorWheels.shadows.strength : 0, preset.colorWheels.shadows.strength, t),
      },
      midtones: {
        hue: preset.colorWheels.midtones.hue,
        strength: lerp(combineWithBase ? base.colorWheels.midtones.strength : 0, preset.colorWheels.midtones.strength, t),
      },
      highlights: {
        hue: preset.colorWheels.highlights.hue,
        strength: lerp(combineWithBase ? base.colorWheels.highlights.strength : 0, preset.colorWheels.highlights.strength, t),
      },
    };
  } else if (!combineWithBase) {
    out.colorWheels = def.colorWheels;
  }

  if (preset.hsl) {
    (Object.keys(def.hsl) as HslColorKey[]).forEach((c) => {
      const src = preset.hsl?.[c];
      if (src) {
        out.hsl[c] = {
          hue: clamp(combineWithBase ? base.hsl[c].hue + src.hue * t : src.hue * t, -100, 100),
          saturation: clamp(
            combineWithBase ? base.hsl[c].saturation + src.saturation * t : src.saturation * t,
            -100,
            100
          ),
          luminance: clamp(
            combineWithBase ? base.hsl[c].luminance + src.luminance * t : src.luminance * t,
            -100,
            100
          ),
        };
      } else if (!combineWithBase) {
        out.hsl[c] = defaultHslChannel();
      }
    });
  } else if (!combineWithBase) {
    out.hsl = def.hsl;
  }

  if (preset.curves) {
    const blendCurve = (
      fallbackPts: [number, number][],
      targetPts?: [number, number][]
    ): [number, number][] => {
      if (!targetPts || targetPts.length < 2) return fallbackPts;
      return targetPts.map(([x, y]) => [x, clamp(lerp(x, y, t), 0, 1)]);
    };
    out.curves = {
      master: blendCurve(combineWithBase ? base.curves.master : def.curves.master, preset.curves.master),
      red: blendCurve(combineWithBase ? base.curves.red : def.curves.red, preset.curves.red),
      green: blendCurve(combineWithBase ? base.curves.green : def.curves.green, preset.curves.green),
      blue: blendCurve(combineWithBase ? base.curves.blue : def.curves.blue, preset.curves.blue),
    };
  } else if (!combineWithBase) {
    out.curves = def.curves;
  }

  if (preset.levels) {
    out.levels = {
      blackPoint: clamp(lerp(combineWithBase ? base.levels.blackPoint : def.levels.blackPoint, preset.levels.blackPoint, t), 0, 100),
      midtoneGamma: clamp(lerp(combineWithBase ? base.levels.midtoneGamma : def.levels.midtoneGamma, preset.levels.midtoneGamma, t), 0.3, 2.5),
      whitePoint: clamp(lerp(combineWithBase ? base.levels.whitePoint : def.levels.whitePoint, preset.levels.whitePoint, t), 155, 255),
    };
  } else if (!combineWithBase) {
    out.levels = def.levels;
  }

  return out;
}
