import {CurvePoint, EditParams, HslColorKey, LightLeakStyle} from '../types/studio';
import {createDefaultEditParams} from './defaultParams';

const VERTEX_SHADER = `
attribute vec2 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D u_image;
uniform sampler2D u_lut;
uniform sampler2D u_doubleTex;
uniform float u_hasDoubleTex;
uniform float u_doubleOpacity;
uniform int u_doubleMode;

uniform vec2 u_texelSize;
uniform float u_time;

// Transform uniforms
uniform vec4 u_crop; // x, y, w, h
uniform float u_rotateDeg;
uniform float u_flipH;
uniform float u_flipV;
uniform float u_perspX;
uniform float u_perspY;
uniform float u_lensDistortion;

// Basic Light & Color
uniform float u_exposure;
uniform float u_brightness;
uniform float u_contrast;
uniform float u_highlights;
uniform float u_shadows;
uniform float u_whites;
uniform float u_blacks;
uniform float u_temperature;
uniform float u_tint;
uniform float u_saturation;
uniform float u_vibrance;
uniform float u_monochrome;

// Detail
uniform float u_sharpness;
uniform float u_clarity;
uniform float u_texture;
uniform float u_dehaze;
uniform float u_noiseReduction;
uniform float u_filmGrain;
uniform float u_macroBoost;

// HSL 8 bands (hue, sat, lum)
uniform vec3 u_hsl[8];

// Split Toning & Color Wheels
uniform vec3 u_splitHighlight; // hue(0..1), sat(0..1), balance(-1..1)
uniform vec2 u_splitShadow;    // hue(0..1), sat(0..1)
uniform vec2 u_wheelShadow;    // hue(0..1), strength(0..1)
uniform vec2 u_wheelMid;
uniform vec2 u_wheelHigh;

// Effects
uniform float u_vignette;
uniform float u_vignetteFeather;
uniform float u_lensBlur;
uniform vec2 u_blurCenter;
uniform float u_radialBlur;
uniform float u_motionBlur;
uniform float u_glow;
uniform float u_chromaticAberration;
uniform int u_lightLeakStyle;
uniform float u_lightLeakIntensity;
uniform float u_anamorphicFlare;
uniform vec4 u_gradFilter; // enabled, hue(0..1), density, angleRad
uniform float u_gradOffset;
uniform vec2 u_colorOverlay; // hue(0..1), opacity
uniform float u_textureOverlay;

varying vec2 v_texCoord;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 hsl2rgb(vec3 c) {
  vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return c.z + c.y * (rgb - 0.5) * (1.0 - abs(2.0 * c.z - 1.0));
}

vec3 rgb2hsl(vec3 c) {
  float maxc = max(max(c.r, c.g), c.b);
  float minc = min(min(c.r, c.g), c.b);
  float l = (maxc + minc) * 0.5;
  if (maxc == minc) return vec3(0.0, 0.0, l);
  float d = maxc - minc;
  float s = l > 0.5 ? d / (2.0 - maxc - minc) : d / (maxc + minc);
  float h = 0.0;
  if (maxc == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
  else if (maxc == c.g) h = (c.b - c.r) / d + 2.0;
  else h = (c.r - c.g) / d + 4.0;
  return vec3(h / 6.0, s, l);
}

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec2 transformUV(vec2 uv) {
  // Apply crop window
  vec2 p = u_crop.xy + uv * u_crop.zw;
  // Flip
  if (u_flipH > 0.5) p.x = 1.0 - p.x;
  if (u_flipV > 0.5) p.y = 1.0 - p.y;

  // Perspective keystone
  vec2 centered = p - 0.5;
  float kx = 1.0 + u_perspX * centered.y * 0.55;
  float ky = 1.0 + u_perspY * centered.x * 0.55;
  centered.x /= max(0.35, kx);
  centered.y /= max(0.35, ky);

  // Straighten / Rotate
  float rad = radians(u_rotateDeg);
  float cs = cos(rad);
  float sn = sin(rad);
  centered = vec2(centered.x * cs - centered.y * sn, centered.x * sn + centered.y * cs);

  // Lens distortion (barrel fisheye > 0, pincushion wide < 0)
  if (abs(u_lensDistortion) > 0.001) {
    float r2 = dot(centered, centered);
    float k = u_lensDistortion * 0.65;
    float scale = 1.0 / (1.0 + max(0.0, -k) * 0.28);
    centered = centered * scale * (1.0 + k * r2);
  }

  return centered + 0.5;
}

vec3 sampleBase(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec3(0.03);
  }
  return texture2D(u_image, uv).rgb;
}

vec3 sampleBlurred(vec2 uv, float radiusPx) {
  vec2 stepUv = u_texelSize * radiusPx;
  vec3 sum = sampleBase(uv) * 0.24;
  sum += sampleBase(uv + vec2(stepUv.x, 0.0)) * 0.12;
  sum += sampleBase(uv - vec2(stepUv.x, 0.0)) * 0.12;
  sum += sampleBase(uv + vec2(0.0, stepUv.y)) * 0.12;
  sum += sampleBase(uv - vec2(0.0, stepUv.y)) * 0.12;
  sum += sampleBase(uv + vec2(stepUv.x, stepUv.y)) * 0.07;
  sum += sampleBase(uv + vec2(-stepUv.x, stepUv.y)) * 0.07;
  sum += sampleBase(uv + vec2(stepUv.x, -stepUv.y)) * 0.07;
  sum += sampleBase(uv + vec2(-stepUv.x, -stepUv.y)) * 0.07;
  return sum;
}

void main() {
  vec2 uv = transformUV(v_texCoord);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.04, 0.04, 0.045, 1.0);
    return;
  }

  // Chromatic aberration
  vec3 color;
  if (u_chromaticAberration > 0.001) {
    vec2 dir = (uv - 0.5) * u_chromaticAberration * 0.015;
    color.r = sampleBase(uv + dir).r;
    color.g = sampleBase(uv).g;
    color.b = sampleBase(uv - dir).b;
  } else {
    color = sampleBase(uv);
  }

  // Noise reduction (soft edge-preserving blend)
  if (u_noiseReduction > 0.001) {
    vec3 nr = sampleBlurred(uv, 1.4);
    float diff = length(color - nr);
    float weight = clamp(1.0 - diff * 5.5, 0.0, 1.0) * u_noiseReduction;
    color = mix(color, nr, weight * 0.75);
  }

  // Lens blur (portrait / tilt-shift depth)
  if (u_lensBlur > 0.001) {
    float dist = length(uv - u_blurCenter);
    float blurMask = smoothstep(0.18, 0.62, dist);
    vec3 blurred = sampleBlurred(uv, 2.5 + u_lensBlur * 6.5 * blurMask);
    color = mix(color, blurred, blurMask * u_lensBlur);
  }

  // Radial zoom blur
  if (u_radialBlur > 0.001) {
    vec2 dir = (uv - 0.5) * u_radialBlur * 0.035;
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float fi = float(i) / 5.0;
      acc += sampleBase(uv - dir * fi);
    }
    color = mix(color, acc / 6.0, 0.75);
  }

  // Motion blur
  if (u_motionBlur > 0.001) {
    vec2 dir = vec2(u_motionBlur * 0.025, 0.0);
    vec3 acc = vec3(0.0);
    for (int i = -2; i <= 2; i++) {
      acc += sampleBase(uv + dir * float(i) * 0.5);
    }
    color = mix(color, acc / 5.0, 0.72);
  }

  // Clarity, Texture, Sharpness, Macro micro-contrast
  if (abs(u_clarity) > 0.001 || abs(u_texture) > 0.001 || u_sharpness > 0.001 || u_macroBoost > 0.001) {
    vec3 blurFine = sampleBlurred(uv, 1.0);
    vec3 blurWide = sampleBlurred(uv, 3.2);
    vec3 highFreq = color - blurFine;
    vec3 midFreq = color - blurWide;

    float lum = luma(color);
    float midWeight = 1.0 - abs(lum - 0.5) * 1.6;
    midWeight = clamp(midWeight, 0.15, 1.0);

    color += highFreq * (u_sharpness * 1.15 + u_texture * 0.55 + u_macroBoost * 0.75);
    color += midFreq * (u_clarity * 0.65 * midWeight + u_macroBoost * 0.35);
  }

  // Glow / Bloom
  if (u_glow > 0.001) {
    vec3 bloom = sampleBlurred(uv, 4.5);
    float brightMask = smoothstep(0.45, 0.95, luma(bloom));
    color = color + bloom * brightMask * u_glow * 0.75;
  }

  // Exposure & Brightness
  color *= pow(2.0, u_exposure);
  color += u_brightness * 0.32;

  // Dehaze (atmospheric dark-channel contrast & saturation lift)
  if (abs(u_dehaze) > 0.001) {
    float minChan = min(min(color.r, color.g), color.b);
    color = (color - minChan * u_dehaze * 0.28) / max(0.45, 1.0 - u_dehaze * 0.28);
  }

  // Highlights / Shadows / Whites / Blacks
  float l = luma(color);
  float shadowMask = pow(1.0 - clamp(l, 0.0, 1.0), 2.0);
  float highlightMask = pow(clamp(l, 0.0, 1.0), 2.0);
  color += shadowMask * u_shadows * 0.38;
  color += highlightMask * u_highlights * 0.38;

  // Whites & Blacks
  float blackLift = u_blacks * 0.16;
  float whiteScale = 1.0 + u_whites * 0.25;
  color = color * whiteScale + blackLift * (1.0 - clamp(l, 0.0, 1.0));

  // Contrast (S-curve pivot at 0.5)
  float cFactor = 1.0 + u_contrast * 0.75;
  color = (color - 0.5) * cFactor + 0.5;

  // Temperature & Tint
  color.r += u_temperature * 0.16;
  color.b -= u_temperature * 0.16;
  color.g += u_tint * 0.12;
  color.r -= u_tint * 0.05;
  color.b -= u_tint * 0.05;

  color = clamp(color, 0.0, 1.0);

  // Apply Master + RGB Tone Curves & Levels LUT
  float rLut = texture2D(u_lut, vec2(color.r, 0.5)).r;
  float gLut = texture2D(u_lut, vec2(color.g, 0.5)).g;
  float bLut = texture2D(u_lut, vec2(color.b, 0.5)).b;
  color = vec3(rLut, gLut, bLut);

  // 8-Channel Selective HSL + Global Saturation / Vibrance
  vec3 hsl = rgb2hsl(color);
  float hDeg = hsl.x * 360.0;

  // Band centers: Red(0/360), Orange(28), Yellow(58), Green(120), Aqua(180), Blue(230), Purple(275), Magenta(320)
  float centers[8];
  centers[0] = 0.0; centers[1] = 28.0; centers[2] = 58.0; centers[3] = 120.0;
  centers[4] = 180.0; centers[5] = 230.0; centers[6] = 275.0; centers[7] = 320.0;

  float hShift = 0.0;
  float sShift = 0.0;
  float lShift = 0.0;
  for (int i = 0; i < 8; i++) {
    float dist = abs(hDeg - centers[i]);
    dist = min(dist, 360.0 - dist);
    float w = clamp(1.0 - dist / 38.0, 0.0, 1.0);
    w *= smoothstep(0.04, 0.22, hsl.y);
    hShift += u_hsl[i].x * w;
    sShift += u_hsl[i].y * w;
    lShift += u_hsl[i].z * w;
  }

  hsl.x = fract(hsl.x + hShift * 0.14);
  hsl.y = clamp(hsl.y * (1.0 + sShift), 0.0, 1.0);
  hsl.z = clamp(hsl.z + lShift * 0.22, 0.0, 1.0);
  color = hsl2rgb(hsl);

  // Global Vibrance & Saturation
  float avgLum = luma(color);
  float maxC = max(max(color.r, color.g), color.b);
  float minC = min(min(color.r, color.g), color.b);
  float satCurr = maxC - minC;
  float vibAmount = u_vibrance * (1.0 - satCurr);
  color = mix(vec3(avgLum), color, clamp(1.0 + u_saturation + vibAmount, 0.0, 2.2));

  // Color Wheels (Shadows / Midtones / Highlights)
  float lumNow = luma(color);
  float wShad = pow(1.0 - lumNow, 2.2);
  float wHigh = pow(lumNow, 2.2);
  float wMid = clamp(1.0 - wShad - wHigh, 0.0, 1.0);

  if (u_wheelShadow.y > 0.001) {
    vec3 tintS = hsl2rgb(vec3(u_wheelShadow.x, 0.75, 0.5));
    color = mix(color, color * (0.65 + tintS * 0.7), wShad * u_wheelShadow.y * 0.55);
  }
  if (u_wheelMid.y > 0.001) {
    vec3 tintM = hsl2rgb(vec3(u_wheelMid.x, 0.75, 0.5));
    color = mix(color, color * (0.65 + tintM * 0.7), wMid * u_wheelMid.y * 0.55);
  }
  if (u_wheelHigh.y > 0.001) {
    vec3 tintH = hsl2rgb(vec3(u_wheelHigh.x, 0.75, 0.5));
    color = mix(color, color * (0.65 + tintH * 0.7), wHigh * u_wheelHigh.y * 0.55);
  }

  // Split Toning
  if (u_splitHighlight.y > 0.001 || u_splitShadow.y > 0.001) {
    float splitPivot = 0.5 - u_splitHighlight.z * 0.28;
    float sMask = smoothstep(splitPivot + 0.15, 0.0, lumNow);
    float hMask = smoothstep(splitPivot - 0.15, 1.0, lumNow);
    vec3 sColor = hsl2rgb(vec3(u_splitShadow.x, 0.75, 0.5));
    vec3 hColor = hsl2rgb(vec3(u_splitHighlight.x, 0.75, 0.5));
    color = mix(color, mix(color, sColor, 0.35), sMask * u_splitShadow.y);
    color = mix(color, mix(color, hColor, 0.35), hMask * u_splitHighlight.y);
  }

  // Monochrome conversion
  if (u_monochrome > 0.5) {
    float mono = dot(color, vec3(0.299, 0.587, 0.114));
    color = vec3(mono);
  }

  // Graduated Filter
  if (u_gradFilter.x > 0.5) {
    vec2 gp = uv - 0.5;
    float ga = u_gradFilter.w;
    float proj = gp.x * sin(ga) + gp.y * cos(ga) + u_gradOffset;
    float mask = smoothstep(-0.22, 0.35, -proj);
    vec3 gradCol = hsl2rgb(vec3(u_gradFilter.y, 0.65, 0.45));
    color = mix(color, color * (0.55 + gradCol * 0.65), mask * u_gradFilter.z * 0.85);
  }

  // Color Overlay
  if (u_colorOverlay.y > 0.001) {
    vec3 ov = hsl2rgb(vec3(u_colorOverlay.x, 0.7, 0.5));
    color = mix(color, 1.0 - (1.0 - color) * (1.0 - ov * 0.65), u_colorOverlay.y);
  }

  // Double Exposure
  if (u_hasDoubleTex > 0.5 && u_doubleOpacity > 0.001) {
    vec3 dCol = texture2D(u_doubleTex, uv).rgb;
    vec3 blended = dCol;
    if (u_doubleMode == 0) { // screen
      blended = 1.0 - (1.0 - color) * (1.0 - dCol);
    } else if (u_doubleMode == 1) { // overlay
      blended = mix(2.0 * color * dCol, 1.0 - 2.0 * (1.0 - color) * (1.0 - dCol), step(0.5, color));
    } else if (u_doubleMode == 2) { // multiply
      blended = color * dCol;
    } else { // softlight
      blended = (1.0 - 2.0 * dCol) * color * color + 2.0 * dCol * color;
    }
    color = mix(color, blended, u_doubleOpacity);
  }

  // Optical Light Leaks
  if (u_lightLeakStyle > 0 && u_lightLeakIntensity > 0.001) {
    vec3 leak = vec3(0.0);
    if (u_lightLeakStyle == 1) { // amber
      float g = exp(-pow(length(uv - vec2(0.08, 0.18)), 2.0) * 5.2);
      leak = vec3(1.0, 0.55, 0.16) * g;
    } else if (u_lightLeakStyle == 2) { // crimson
      float g = exp(-pow(length(uv - vec2(0.92, 0.25)), 2.0) * 4.8);
      leak = vec3(0.95, 0.22, 0.32) * g;
    } else if (u_lightLeakStyle == 3) { // prism
      float g1 = exp(-pow(length(uv - vec2(0.12, 0.82)), 2.0) * 6.0);
      float g2 = exp(-pow(length(uv - vec2(0.88, 0.15)), 2.0) * 6.0);
      leak = vec3(0.25, 0.72, 1.0) * g1 + vec3(1.0, 0.45, 0.75) * g2;
    } else { // vintage warm edge burn
      float edge = smoothstep(0.35, 0.0, uv.x);
      leak = vec3(1.0, 0.42, 0.12) * edge * 0.85;
    }
    color = 1.0 - (1.0 - color) * (1.0 - leak * u_lightLeakIntensity);
  }

  // Anamorphic Blue Streak Flare
  if (u_anamorphicFlare > 0.001) {
    float horizBand = exp(-pow((uv.y - 0.38) * 14.0, 2.0));
    float flareCore = exp(-pow((uv.x - 0.5) * 2.2, 2.0));
    vec3 streak = vec3(0.28, 0.62, 1.0) * horizBand * (0.45 + 0.55 * flareCore);
    color = 1.0 - (1.0 - color) * (1.0 - streak * u_anamorphicFlare * 0.85);
  }

  // Texture Overlay (organic matte darkroom fiber)
  if (u_textureOverlay > 0.001) {
    float fiber = (hash(floor(uv * 380.0)) - 0.5) * 0.12 +
                  sin(uv.x * 220.0) * cos(uv.y * 190.0) * 0.03;
    color += fiber * u_textureOverlay;
  }

  // Vignette
  if (abs(u_vignette) > 0.001) {
    float d = length((uv - 0.5) * vec2(1.15, 1.0));
    float feather = clamp(u_vignetteFeather, 0.15, 0.95);
    float vig = smoothstep(0.32, 0.32 + feather * 0.65, d);
    if (u_vignette < 0.0) {
      color *= mix(1.0, 1.0 + u_vignette * 0.85, vig);
    } else {
      color = mix(color, vec3(1.0), vig * u_vignette * 0.65);
    }
  }

  // Film Grain
  if (u_filmGrain > 0.001) {
    float g = (hash(uv * 900.0 + u_time) - 0.5) * 2.0;
    float lumWeight = 1.0 - abs(luma(color) - 0.5) * 0.7;
    color += g * u_filmGrain * 0.14 * lumWeight;
  }

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to allocate WebGL shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function evaluateCurve(points: CurvePoint[], x: number): number {
  if (points.length === 0) return x;
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  if (x <= sorted[0][0]) return sorted[0][1];
  if (x >= sorted[sorted.length - 1][0]) return sorted[sorted.length - 1][1];

  for (let i = 0; i < sorted.length - 1; i++) {
    const [x0, y0] = sorted[i];
    const [x1, y1] = sorted[i + 1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / Math.max(0.0001, x1 - x0);
      // Smooth Hermite interpolation
      const s = t * t * (3 - 2 * t);
      return y0 + (y1 - y0) * s;
    }
  }
  return x;
}

function buildLutData(params: EditParams): Uint8Array {
  const data = new Uint8Array(256 * 4);
  const bp = params.levels.blackPoint / 255;
  const wp = Math.max(bp + 0.05, params.levels.whitePoint / 255);
  const gamma = Math.max(0.25, params.levels.midtoneGamma);

  for (let i = 0; i < 256; i++) {
    const raw = i / 255;
    // Apply levels first
    const leveled = Math.pow(Math.max(0, Math.min(1, (raw - bp) / (wp - bp))), 1 / gamma);
    // Master curve then per-channel curves
    const m = evaluateCurve(params.curves.master, leveled);
    const r = Math.max(0, Math.min(1, evaluateCurve(params.curves.red, m)));
    const g = Math.max(0, Math.min(1, evaluateCurve(params.curves.green, m)));
    const b = Math.max(0, Math.min(1, evaluateCurve(params.curves.blue, m)));

    data[i * 4 + 0] = Math.round(r * 255);
    data[i * 4 + 1] = Math.round(g * 255);
    data[i * 4 + 2] = Math.round(b * 255);
    data[i * 4 + 3] = 255;
  }
  return data;
}

const HSL_ORDER: HslColorKey[] = [
  'red',
  'orange',
  'yellow',
  'green',
  'aqua',
  'blue',
  'purple',
  'magenta',
];

const LEAK_MAP: Record<LightLeakStyle, number> = {
  none: 0,
  amber: 1,
  crimson: 2,
  prism: 3,
  vintage: 4,
};

const BLEND_MAP = {
  screen: 0,
  overlay: 1,
  multiply: 2,
  softlight: 3,
};

export class StudioWebGLRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private sourceTexture: WebGLTexture;
  private lutTexture: WebGLTexture;
  private doubleTexture: WebGLTexture;
  private doubleImageUrl: string | null = null;
  private hasDoubleLoaded = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', {
      preserveDrawingBuffer: true,
      antialias: false,
      alpha: false,
    });
    if (!gl) {
      throw new Error('WebGL is unavailable on this device.');
    }
    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || 'Program link failed');
    }
    this.program = program;
    gl.useProgram(program);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const texBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, texBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0]),
      gl.STATIC_DRAW
    );
    const texLoc = gl.getAttribLocation(program, 'a_texCoord');
    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 0, 0);

    this.sourceTexture = this.createTexture();
    this.lutTexture = this.createTexture();
    this.doubleTexture = this.createTexture();
  }

  private createTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  public setDoubleExposureSource(url: string | null) {
    if (url === this.doubleImageUrl) return;
    this.doubleImageUrl = url;
    this.hasDoubleLoaded = false;
    if (!url) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.doubleTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      this.hasDoubleLoaded = true;
    };
    img.src = url;
  }

  public render(
    source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
    params: EditParams,
    sourceWidth: number,
    sourceHeight: number,
    timeSec = 0
  ) {
    const gl = this.gl;
    if (sourceWidth <= 0 || sourceHeight <= 0) return;

    if (this.canvas.width !== sourceWidth || this.canvas.height !== sourceHeight) {
      this.canvas.width = sourceWidth;
      this.canvas.height = sourceHeight;
    }
    gl.viewport(0, 0, sourceWidth, sourceHeight);
    gl.useProgram(this.program);

    // Upload primary source texture
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sourceTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(gl.getUniformLocation(this.program, 'u_image'), 0);

    // Upload LUT
    const lut = buildLutData(params);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.lutTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut);
    gl.uniform1i(gl.getUniformLocation(this.program, 'u_lut'), 1);

    // Double exposure texture
    this.setDoubleExposureSource(params.doubleExposure.imageUrl);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.doubleTexture);
    gl.uniform1i(gl.getUniformLocation(this.program, 'u_doubleTex'), 2);
    gl.uniform1f(
      gl.getUniformLocation(this.program, 'u_hasDoubleTex'),
      this.hasDoubleLoaded ? 1.0 : 0.0
    );
    gl.uniform1f(
      gl.getUniformLocation(this.program, 'u_doubleOpacity'),
      params.doubleExposure.opacity / 100
    );
    gl.uniform1i(
      gl.getUniformLocation(this.program, 'u_doubleMode'),
      BLEND_MAP[params.doubleExposure.mode]
    );

    const set1f = (name: string, val: number) =>
      gl.uniform1f(gl.getUniformLocation(this.program, name), val);

    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_texelSize'),
      1 / sourceWidth,
      1 / sourceHeight
    );
    set1f('u_time', timeSec);

    gl.uniform4f(
      gl.getUniformLocation(this.program, 'u_crop'),
      params.crop.x,
      params.crop.y,
      params.crop.width,
      params.crop.height
    );
    set1f('u_rotateDeg', params.rotate90 + params.straighten);
    set1f('u_flipH', params.flipH ? 1 : 0);
    set1f('u_flipV', params.flipV ? 1 : 0);
    set1f('u_perspX', params.perspectiveX / 45);
    set1f('u_perspY', params.perspectiveY / 45);
    set1f('u_lensDistortion', params.lensDistortion / 100);

    set1f('u_exposure', params.exposure);
    set1f('u_brightness', params.brightness / 100);
    set1f('u_contrast', params.contrast / 100);
    set1f('u_highlights', params.highlights / 100);
    set1f('u_shadows', params.shadows / 100);
    set1f('u_whites', params.whites / 100);
    set1f('u_blacks', params.blacks / 100);
    set1f('u_temperature', params.temperature / 100);
    set1f('u_tint', params.tint / 100);
    set1f('u_saturation', params.saturation / 100);
    set1f('u_vibrance', params.vibrance / 100);
    set1f('u_monochrome', params.monochrome ? 1 : 0);

    set1f('u_sharpness', params.sharpness / 100);
    set1f('u_clarity', params.clarity / 100);
    set1f('u_texture', params.texture / 100);
    set1f('u_dehaze', params.dehaze / 100);
    set1f('u_noiseReduction', params.noiseReduction / 100);
    set1f('u_filmGrain', params.filmGrain / 100);
    set1f('u_macroBoost', params.macroBoost / 100);

    const hslFlat = new Float32Array(24);
    HSL_ORDER.forEach((key, idx) => {
      hslFlat[idx * 3 + 0] = params.hsl[key].hue / 100;
      hslFlat[idx * 3 + 1] = params.hsl[key].saturation / 100;
      hslFlat[idx * 3 + 2] = params.hsl[key].luminance / 100;
    });
    gl.uniform3fv(gl.getUniformLocation(this.program, 'u_hsl'), hslFlat);

    gl.uniform3f(
      gl.getUniformLocation(this.program, 'u_splitHighlight'),
      params.splitToning.highlightHue / 360,
      params.splitToning.highlightSat / 100,
      params.splitToning.balance / 100
    );
    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_splitShadow'),
      params.splitToning.shadowHue / 360,
      params.splitToning.shadowSat / 100
    );
    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_wheelShadow'),
      params.colorWheels.shadows.hue / 360,
      params.colorWheels.shadows.strength / 100
    );
    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_wheelMid'),
      params.colorWheels.midtones.hue / 360,
      params.colorWheels.midtones.strength / 100
    );
    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_wheelHigh'),
      params.colorWheels.highlights.hue / 360,
      params.colorWheels.highlights.strength / 100
    );

    set1f('u_vignette', params.vignette / 100);
    set1f('u_vignetteFeather', params.vignetteFeather / 100);
    set1f('u_lensBlur', params.lensBlur / 100);
    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_blurCenter'),
      params.blurRadiusCenter[0],
      params.blurRadiusCenter[1]
    );
    set1f('u_radialBlur', params.radialBlur / 100);
    set1f('u_motionBlur', params.motionBlur / 100);
    set1f('u_glow', params.glow / 100);
    set1f('u_chromaticAberration', params.chromaticAberration / 100);
    gl.uniform1i(
      gl.getUniformLocation(this.program, 'u_lightLeakStyle'),
      LEAK_MAP[params.lightLeakStyle]
    );
    set1f('u_lightLeakIntensity', params.lightLeakIntensity / 100);
    set1f('u_anamorphicFlare', params.anamorphicFlare / 100);

    gl.uniform4f(
      gl.getUniformLocation(this.program, 'u_gradFilter'),
      params.gradientFilter.enabled ? 1 : 0,
      params.gradientFilter.hue / 360,
      params.gradientFilter.density / 100,
      (params.gradientFilter.angle * Math.PI) / 180
    );
    set1f('u_gradOffset', params.gradientFilter.offset / 100);
    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_colorOverlay'),
      params.colorOverlay.hue / 360,
      params.colorOverlay.opacity / 100
    );
    set1f('u_textureOverlay', params.textureOverlay / 100);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.sourceTexture);
    gl.deleteTexture(this.lutTexture);
    gl.deleteTexture(this.doubleTexture);
    gl.deleteProgram(this.program);
  }
}

export interface HistogramData {
  r: number[];
  g: number[];
  b: number[];
  l: number[];
}

export function computeCanvasHistogram(canvas: HTMLCanvasElement): HistogramData {
  const w = 128;
  const h = 96;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  const empty = () => new Array(64).fill(0);
  if (!ctx) return {r: empty(), g: empty(), b: empty(), l: empty()};
  ctx.drawImage(canvas, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;

  const r = empty();
  const g = empty();
  const b = empty();
  const l = empty();

  for (let i = 0; i < pixels.length; i += 4) {
    const rv = pixels[i];
    const gv = pixels[i + 1];
    const bv = pixels[i + 2];
    const lv = Math.round(0.2126 * rv + 0.7152 * gv + 0.0722 * bv);
    r[rv >> 2]++;
    g[gv >> 2]++;
    b[bv >> 2]++;
    l[lv >> 2]++;
  }

  const maxVal = Math.max(1, ...r, ...g, ...b, ...l);
  return {
    r: r.map((v) => v / maxVal),
    g: g.map((v) => v / maxVal),
    b: b.map((v) => v / maxVal),
    l: l.map((v) => v / maxVal),
  };
}

export async function renderThumbnailWithParams(
  imageUrl: string,
  params: Partial<EditParams>,
  size = 160
): Promise<string> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = imageUrl;
  });

  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const w = aspect >= 1 ? size : Math.round(size * aspect);
  const h = aspect >= 1 ? Math.round(size / aspect) : size;
  const canvas = document.createElement('canvas');
  const renderer = new StudioWebGLRenderer(canvas);
  const fullParams: EditParams = {
    ...createDefaultEditParams(),
    ...params,
  };
  renderer.render(img, fullParams, w, h, 0.42);
  const out = canvas.toDataURL('image/jpeg', 0.84);
  renderer.dispose();
  return out;
}

export async function exportRenderedImage(
  imageUrl: string,
  params: EditParams,
  options: {
    format: 'jpeg' | 'png';
    quality: number; // 0.1..1.0
    scale: number; // 0.25..1.0
  }
): Promise<{blob: Blob; width: number; height: number}> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Unable to decode source image'));
    img.src = imageUrl;
  });

  const targetW = Math.max(64, Math.round(img.naturalWidth * options.scale * params.crop.width));
  const targetH = Math.max(64, Math.round(img.naturalHeight * options.scale * params.crop.height));

  // Swap dimensions if rotated 90 or 270
  const rot90 = ((params.rotate90 % 360) + 360) % 360;
  const outW = rot90 === 90 || rot90 === 270 ? targetH : targetW;
  const outH = rot90 === 90 || rot90 === 270 ? targetW : targetH;

  const canvas = document.createElement('canvas');
  const renderer = new StudioWebGLRenderer(canvas);
  renderer.render(img, params, outW, outH, 1.25);

  const mime = options.format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Export encoding failed'))),
      mime,
      options.format === 'png' ? undefined : options.quality
    );
  });

  renderer.dispose();
  return {blob, width: outW, height: outH};
}
