export type PerformanceProfileId = 'economy' | 'balanced' | 'high_quality';
export type PerformanceProfileSetting = 'auto' | PerformanceProfileId;

export interface PerformanceProfileSpec {
  id: PerformanceProfileId;
  label: string;
  description: string;
  editorProxyMaxEdge: number;
  cameraMaxWidth: number;
  cameraMaxHeight: number;
  liveThumbFps: number;
  liveThumbSize: number;
  staticThumbSize: number;
  maxCachedThumbnails: number;
}

export interface DeviceCapabilitySummary {
  hardwareConcurrency: number;
  deviceMemoryGb: number | null;
  webglSupported: boolean;
  maxTextureSize: number;
  gpuRenderer: string;
  recommendedProfile: PerformanceProfileId;
}

export const PERFORMANCE_PROFILES: Record<PerformanceProfileId, PerformanceProfileSpec> = {
  economy: {
    id: 'economy',
    label: 'Economy',
    description: 'Lower preview resolution, lighter GPU budget, and reduced RAM footprint for older devices.',
    editorProxyMaxEdge: 800,
    cameraMaxWidth: 960,
    cameraMaxHeight: 720,
    liveThumbFps: 6,
    liveThumbSize: 72,
    staticThumbSize: 128,
    maxCachedThumbnails: 80,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    description: 'Standard camera preview, smooth GPU shader filtering, and responsive cached thumbnails.',
    editorProxyMaxEdge: 1280,
    cameraMaxWidth: 1920,
    cameraMaxHeight: 1080,
    liveThumbFps: 10,
    liveThumbSize: 96,
    staticThumbSize: 168,
    maxCachedThumbnails: 160,
  },
  high_quality: {
    id: 'high_quality',
    label: 'High Quality',
    description: 'Full sensor preview resolution, crisp high-DPI editor proxies, and faster live filter strips.',
    editorProxyMaxEdge: 1800,
    cameraMaxWidth: 3840,
    cameraMaxHeight: 2160,
    liveThumbFps: 15,
    liveThumbSize: 120,
    staticThumbSize: 210,
    maxCachedThumbnails: 280,
  },
};

export function detectDeviceCapabilities(): DeviceCapabilitySummary {
  const hardwareConcurrency =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 4;

  const deviceMemoryGb =
    typeof navigator !== 'undefined' &&
    typeof (navigator as Navigator & {deviceMemory?: number}).deviceMemory === 'number'
      ? (navigator as Navigator & {deviceMemory?: number}).deviceMemory!
      : null;

  let webglSupported = false;
  let maxTextureSize = 2048;
  let gpuRenderer = 'Software / Canvas 2D Fallback';

  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl');
      if (gl) {
        webglSupported = true;
        maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) {
          gpuRenderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || 'WebGL GPU');
        } else {
          gpuRenderer = String(gl.getParameter(gl.RENDERER) || 'WebGL GPU');
        }
      }
    } catch {
      webglSupported = false;
    }
  }

  let recommendedProfile: PerformanceProfileId = 'balanced';
  if (!webglSupported || hardwareConcurrency <= 2 || (deviceMemoryGb !== null && deviceMemoryGb <= 2) || maxTextureSize < 4096) {
    recommendedProfile = 'economy';
  } else if (hardwareConcurrency >= 8 && (deviceMemoryGb === null || deviceMemoryGb >= 8) && maxTextureSize >= 8192) {
    recommendedProfile = 'high_quality';
  }

  return {
    hardwareConcurrency,
    deviceMemoryGb,
    webglSupported,
    maxTextureSize,
    gpuRenderer,
    recommendedProfile,
  };
}

export function resolvePerformanceProfile(
  setting: PerformanceProfileSetting,
  caps: DeviceCapabilitySummary
): PerformanceProfileSpec {
  const id = setting === 'auto' ? caps.recommendedProfile : setting;
  return PERFORMANCE_PROFILES[id];
}
