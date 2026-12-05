import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Camera,
  RefreshCw,
  Zap,
  ZapOff,
  Grid3X3,
  Timer,
  Lock,
  Unlock,
  Sliders,
  FolderOpen,
  AlertCircle,
  Check,
  Search,
  Shuffle,
  Star,
  Eye,
  SplitSquareHorizontal,
  Clock,
  X,
  ArrowUpDown,
} from 'lucide-react';
import {CATEGORY_MAP, FILTER_CATEGORIES} from '../data/filterCategoryBuilder';
import {OPTICAL_NEUTRAL_FILTER} from '../data/filterRegistry';
import {applyPresetWithIntensity, createDefaultEditParams} from '../engine/defaultParams';
import {
  getSubcategoriesForCategory,
  getSuggestedCategories,
  queryFilterLibrary,
} from '../engine/filterSearchEngine';
import {PerformanceProfileSpec} from '../engine/performanceProfiles';
import {StudioWebGLRenderer} from '../engine/webglPipeline';
import {
  FilterCategoryId,
  FilterScope,
  FilterSortOption,
  PresetItem,
  StudioPhoto,
} from '../types/studio';
import {FilterEmptyState, FilterSearchBar, SORT_OPTIONS} from './FilterSearchBar';
import {FilterThumbnailCard} from './FilterThumbnailCard';
import {HighlightText} from './HighlightText';

interface CameraViewProps {
  filters: PresetItem[];
  favoriteFilterIds: string[];
  recentFilterIds: string[];
  strengthMemory: Record<string, number>;
  activeProfile: PerformanceProfileSpec;
  onToggleFavoriteFilter: (id: string) => void;
  onRecordRecentFilter: (id: string) => void;
  onClearRecentFilters: () => void;
  onRememberFilterStrength: (id: string, strength: number) => void;
  onCaptureSaved: (photo: StudioPhoto, openEditor: boolean) => Promise<void>;
  onTriggerImport: () => void;
}

type GridMode = 'off' | 'thirds' | 'golden' | 'square';
type CameraAspect = '4:3' | '16:9' | '1:1' | '3:2';
type ResolutionPreset = 'max' | '1080p' | '720p';

interface HardwareCapabilities {
  zoom?: {min: number; max: number; step: number};
  exposureCompensation?: {min: number; max: number; step: number};
  iso?: {min: number; max: number; step: number};
  exposureTime?: {min: number; max: number; step: number};
  focusDistance?: {min: number; max: number; step: number};
  colorTemperature?: {min: number; max: number; step: number};
  torch?: boolean;
  focusModes?: string[];
  exposureModes?: string[];
}

interface LiveCameraThumbProps {
  filter: PresetItem;
  selected: boolean;
  isFavorite: boolean;
  size: number;
  highlightQuery?: string;
  registerCanvas: (filterId: string, canvas: HTMLCanvasElement | null, visible: boolean) => void;
  onSelect: () => void;
  onToggleFavorite?: () => void;
}

const LiveCameraThumb: React.FC<LiveCameraThumbProps> = ({
  filter,
  selected,
  isFavorite,
  size,
  highlightQuery,
  registerCanvas,
  onSelect,
  onToggleFavorite,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const node = cardRef.current;
    const canvas = canvasRef.current;
    if (!node || !canvas) return;

    if (typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(
        (entries) => {
          const isVis = entries.some((e) => e.isIntersecting);
          registerCanvas(filter.id, isVis ? canvas : null, isVis);
        },
        {rootMargin: '80px'}
      );
      obs.observe(node);
      return () => {
        obs.disconnect();
        registerCanvas(filter.id, null, false);
      };
    }

    registerCanvas(filter.id, canvas, true);
    return () => registerCanvas(filter.id, null, false);
  }, [filter.id, registerCanvas]);

  return (
    <div
      ref={cardRef}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex w-24 shrink-0 flex-col overflow-hidden rounded-xl border text-left transition-colors cursor-pointer ${
        selected
          ? 'border-[#78947D] bg-[#E8EFE9] ring-1 ring-[#78947D]/60 dark:border-[#78947D] dark:bg-[#1D3027]'
          : 'border-[#D6DDD7] bg-white hover:border-[#78947D]/60 dark:border-[#303D34] dark:bg-[#101713] dark:hover:border-[#536D5C]'
      }`}
    >
      <div className="relative h-20 w-full overflow-hidden bg-[#101713]">
        <canvas
          ref={canvasRef}
          width={size}
          height={Math.round(size * 0.8)}
          className="h-full w-full object-cover"
        />
        {selected && (
          <span
            aria-hidden="true"
            className="absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#78947D] text-[#101713]"
          >
            <Check className="h-2.5 w-2.5 stroke-[2.5]" />
          </span>
        )}
        {onToggleFavorite && filter.id !== OPTICAL_NEUTRAL_FILTER.id && (
          <button
            type="button"
            aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            className={`absolute right-1 top-1 rounded p-0.5 backdrop-blur-xs transition-opacity ${
              isFavorite
                ? 'bg-[#101713]/75 text-[#B7C5B4]'
                : 'bg-[#101713]/50 text-[#A7B2A8] opacity-0 group-hover:opacity-100'
            }`}
          >
            <Star className={`h-2.5 w-2.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>
      <div className="px-1.5 py-1.5">
        <p className="truncate text-[11px] font-medium text-[#151D18] dark:text-[#F1F0E8]">
          <HighlightText text={filter.name} query={highlightQuery} />
        </p>
      </div>
    </div>
  );
};

export const CameraView: React.FC<CameraViewProps> = ({
  filters,
  favoriteFilterIds,
  recentFilterIds,
  strengthMemory,
  activeProfile,
  onToggleFavoriteFilter,
  onRecordRecentFilter,
  onClearRecentFilters,
  onRememberFilterStrength,
  onCaptureSaved,
  onTriggerImport,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<StudioWebGLRenderer | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);

  // Single pooled offscreen WebGL renderer for live camera carousel thumbnails
  const thumbGlCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const thumbRendererRef = useRef<StudioWebGLRenderer | null>(null);
  const visibleThumbCanvasesRef = useRef<Map<string, HTMLCanvasElement>>(new Map());

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(true);
  const [cameraLive, setCameraLive] = useState(false);
  const [streamSize, setStreamSize] = useState<{w: number; h: number}>({w: 1280, h: 720});

  // Hardware capabilities probed directly from MediaStreamTrack
  const [hwCaps, setHwCaps] = useState<HardwareCapabilities>({});
  const [torchOn, setTorchOn] = useState(false);
  const [zoomVal, setZoomVal] = useState(1);
  const [evVal, setEvVal] = useState(0);
  const [isoVal, setIsoVal] = useState<number | null>(null);
  const [shutterVal, setShutterVal] = useState<number | null>(null);
  const [focusDist, setFocusDist] = useState<number | null>(null);
  const [kelvinVal, setKelvinVal] = useState<number | null>(null);
  const [aeAfLocked, setAeAfLocked] = useState(false);

  // Viewfinder tools
  const [gridMode, setGridMode] = useState<GridMode>('thirds');
  const [showLevel, setShowLevel] = useState(true);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [timerSec, setTimerSec] = useState<0 | 3 | 5 | 10>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [aspect, setAspect] = useState<CameraAspect>('4:3');
  const [resolution, setResolution] = useState<ResolutionPreset>('1080p');
  const [saveOriginalCopy, setSaveOriginalCopy] = useState(true);
  const [showManualDrawer, setShowManualDrawer] = useState(false);
  const [focusReticle, setFocusReticle] = useState<{x: number; y: number} | null>(null);
  const [captureFlash, setCaptureFlash] = useState(false);
  const [lastCaptured, setLastCaptured] = useState<StudioPhoto | null>(null);

  // Compare tools
  const [holdingOriginal, setHoldingOriginal] = useState(false);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPos, setSplitPos] = useState(50);

  // Unified 500+ filter state (never triggers camera stream restart)
  const [filterScope, setFilterScope] = useState<FilterScope>('all');
  const [filterSubcategory, setFilterSubcategory] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<FilterSortOption>('default');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterId, setActiveFilterId] = useState<string>(OPTICAL_NEUTRAL_FILTER.id);
  const [filterIntensity, setFilterIntensity] = useState<number>(100);
  const [visibleLimit, setVisibleLimit] = useState<number>(48);

  const catalogWithNeutral = useMemo(() => [OPTICAL_NEUTRAL_FILTER, ...filters], [filters]);

  const filterLookup = useMemo(() => {
    const map = new Map<string, PresetItem>();
    catalogWithNeutral.forEach((f) => map.set(f.id, f));
    return map;
  }, [catalogWithNeutral]);

  const filterLookupRef = useRef(filterLookup);
  filterLookupRef.current = filterLookup;

  const activeFilter = useMemo(
    () => filterLookup.get(activeFilterId) || OPTICAL_NEUTRAL_FILTER,
    [activeFilterId, filterLookup]
  );

  const activeEditParams = useMemo(() => {
    const base = createDefaultEditParams();
    if (holdingOriginal || activeFilter.id === OPTICAL_NEUTRAL_FILTER.id) return base;
    return applyPresetWithIntensity(base, activeFilter.params, filterIntensity);
  }, [activeFilter, filterIntensity, holdingOriginal]);

  const activeParamsRef = useRef(activeEditParams);
  activeParamsRef.current = activeEditParams;

  const splitCompareRef = useRef(splitCompare);
  splitCompareRef.current = splitCompare;

  const activeProfileRef = useRef(activeProfile);
  activeProfileRef.current = activeProfile;

  const handleSelectFilter = useCallback(
    (filter: PresetItem) => {
      setActiveFilterId(filter.id);
      if (filter.id === OPTICAL_NEUTRAL_FILTER.id) {
        setFilterIntensity(100);
      } else {
        const remembered = strengthMemory[filter.id];
        setFilterIntensity(typeof remembered === 'number' ? remembered : 100);
        onRecordRecentFilter(filter.id);
      }
    },
    [onRecordRecentFilter, strengthMemory]
  );

  const handleRandomFilter = () => {
    if (filters.length === 0) return;
    const pool = visibleFilters.filter((f) => f.id !== OPTICAL_NEUTRAL_FILTER.id);
    const source = pool.length > 0 ? pool : filters;
    const picked = source[Math.floor(Math.random() * source.length)];
    if (picked) handleSelectFilter(picked);
  };

  const registerThumbCanvas = useCallback(
    (filterId: string, canvas: HTMLCanvasElement | null, visible: boolean) => {
      if (visible && canvas) {
        visibleThumbCanvasesRef.current.set(filterId, canvas);
      } else {
        visibleThumbCanvasesRef.current.delete(filterId);
      }
    },
    []
  );

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      trackRef.current = null;
    }
    setCameraLive(false);
  }, []);

  const probeHardwareCapabilities = useCallback((track: MediaStreamTrack) => {
    const getCaps = (track as MediaStreamTrack & {getCapabilities?: () => Record<string, unknown>})
      .getCapabilities;
    const getSets = (track as MediaStreamTrack & {getSettings?: () => Record<string, unknown>})
      .getSettings;

    if (typeof getCaps !== 'function') {
      setHwCaps({});
      return;
    }

    const caps = getCaps.call(track) || {};
    const settings = typeof getSets === 'function' ? getSets.call(track) || {} : {};
    const parsed: HardwareCapabilities = {};

    const numRange = (key: string) => {
      const entry = caps[key] as {min?: number; max?: number; step?: number} | undefined;
      if (
        entry &&
        typeof entry.min === 'number' &&
        typeof entry.max === 'number' &&
        entry.max > entry.min
      ) {
        return {min: entry.min, max: entry.max, step: entry.step || (entry.max - entry.min) / 40};
      }
      return undefined;
    };

    parsed.zoom = numRange('zoom');
    parsed.exposureCompensation = numRange('exposureCompensation');
    parsed.iso = numRange('iso');
    parsed.exposureTime = numRange('exposureTime');
    parsed.focusDistance = numRange('focusDistance');
    parsed.colorTemperature = numRange('colorTemperature');
    parsed.torch = Boolean(caps.torch);
    if (Array.isArray(caps.focusMode)) parsed.focusModes = caps.focusMode as string[];
    if (Array.isArray(caps.exposureMode)) parsed.exposureModes = caps.exposureMode as string[];

    setHwCaps(parsed);
    if (typeof settings.zoom === 'number') setZoomVal(settings.zoom);
    if (typeof settings.exposureCompensation === 'number') setEvVal(settings.exposureCompensation);
    if (typeof settings.iso === 'number') setIsoVal(settings.iso);
    if (typeof settings.exposureTime === 'number') setShutterVal(settings.exposureTime);
    if (typeof settings.focusDistance === 'number') setFocusDist(settings.focusDistance);
    if (typeof settings.colorTemperature === 'number') setKelvinVal(settings.colorTemperature);
  }, []);

  const startCamera = useCallback(async () => {
    setIsStarting(true);
    setCameraError(null);
    stopStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is unavailable in this browser context.');
      setIsStarting(false);
      return;
    }

    const capW = activeProfileRef.current.cameraMaxWidth;
    const capH = activeProfileRef.current.cameraMaxHeight;
    const targetDims =
      resolution === 'max'
        ? {width: {ideal: Math.min(3840, capW * 2)}, height: {ideal: Math.min(2160, capH * 2)}}
        : resolution === '1080p'
          ? {width: {ideal: Math.min(1920, capW)}, height: {ideal: Math.min(1080, capH)}}
          : {width: {ideal: 1280}, height: {ideal: 720}};

    const videoConstraint: MediaTrackConstraints = selectedDeviceId
      ? {deviceId: {exact: selectedDeviceId}, ...targetDims}
      : {facingMode: {ideal: facingMode}, ...targetDims};

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraint,
        audio: false,
      });
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      trackRef.current = track;
      probeHardwareCapabilities(track);

      const allDevices = await navigator.mediaDevices.enumerateDevices();
      setDevices(allDevices.filter((d) => d.kind === 'videoinput'));

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStreamSize({
          w: videoRef.current.videoWidth || 1280,
          h: videoRef.current.videoHeight || 720,
        });
        setCameraLive(true);
      }
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Enable camera access in browser settings or import a photograph directly.'
          : err instanceof DOMException && err.name === 'NotFoundError'
            ? 'No camera sensor was detected on this device.'
            : err instanceof Error
              ? err.message
              : 'Unable to open camera device.';
      setCameraError(msg);
      setCameraLive(false);
    } finally {
      setIsStarting(false);
    }
  }, [facingMode, probeHardwareCapabilities, resolution, selectedDeviceId, stopStream]);

  useEffect(() => {
    startCamera();
    return () => stopStream();
  }, [startCamera, stopStream]);

  // WebGL Viewfinder + Pooled Live Camera Thumbnail Renderer loop
  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      rendererRef.current = new StudioWebGLRenderer(canvas);
    } catch {
      return;
    }

    // Create ONE offscreen WebGL context for live camera carousel thumbnails
    const thumbGlCanvas = document.createElement('canvas');
    thumbGlCanvasRef.current = thumbGlCanvas;
    try {
      thumbRendererRef.current = new StudioWebGLRenderer(thumbGlCanvas);
    } catch {
      thumbRendererRef.current = null;
    }

    let lastThumbTick = 0;
    let lastFrameTs = 0;
    let slowFrameStreak = 0;
    const defaultNeutral = createDefaultEditParams();

    const tick = (now: number) => {
      // Suspend GPU processing immediately when tab/app is backgrounded (battery & thermal management)
      if (document.hidden) {
        raf = requestAnimationFrame(tick);
        return;
      }

      if (lastFrameTs > 0) {
        const dt = now - lastFrameTs;
        if (dt > 34) slowFrameStreak = Math.min(20, slowFrameStreak + 1);
        else slowFrameStreak = Math.max(0, slowFrameStreak - 1);
      }
      lastFrameTs = now;

      const video = videoRef.current;
      const renderer = rendererRef.current;
      if (video && renderer && video.readyState >= 2 && video.videoWidth > 0) {
        renderer.render(
          video,
          activeParamsRef.current,
          video.videoWidth,
          video.videoHeight,
          now * 0.001
        );

        // If split compare is active, mirror raw video frame to comparison overlay canvas
        if (splitCompareRef.current && rawCanvasRef.current) {
          const rc = rawCanvasRef.current;
          if (rc.width !== video.videoWidth || rc.height !== video.videoHeight) {
            rc.width = video.videoWidth;
            rc.height = video.videoHeight;
          }
          const rctx = rc.getContext('2d');
          rctx?.drawImage(video, 0, 0, rc.width, rc.height);
        }

        // Throttled live feed carousel thumbnail rendering for visible items only
        // Automatically relaxes cadence if sustained slow frames indicate thermal/GPU pressure
        const profile = activeProfileRef.current;
        const thermalScale = slowFrameStreak >= 8 ? 2 : 1;
        const thumbIntervalMs = (1000 / Math.max(4, profile.liveThumbFps)) * thermalScale;
        if (
          thumbRendererRef.current &&
          visibleThumbCanvasesRef.current.size > 0 &&
          now - lastThumbTick >= thumbIntervalMs
        ) {
          lastThumbTick = now;
          const tW = profile.liveThumbSize;
          const tH = Math.round(profile.liveThumbSize * 0.8);
          let renderedCount = 0;
          const maxPerSlice = slowFrameStreak >= 8 ? 6 : 14;

          visibleThumbCanvasesRef.current.forEach((targetCanvas, filterId) => {
            if (renderedCount >= maxPerSlice) return;
            const filter = filterLookupRef.current.get(filterId);
            if (!filter || !thumbRendererRef.current) return;
            const params =
              filter.id === OPTICAL_NEUTRAL_FILTER.id
                ? defaultNeutral
                : applyPresetWithIntensity(defaultNeutral, filter.params, 100);
            thumbRendererRef.current.render(video, params, tW, tH, 0.2);
            const ctx = targetCanvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(thumbGlCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
            }
            renderedCount += 1;
          });
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      rendererRef.current?.dispose();
      rendererRef.current = null;
      thumbRendererRef.current?.dispose();
      thumbRendererRef.current = null;
      thumbGlCanvasRef.current = null;
    };
  }, []);

  // Device orientation horizon level listener
  useEffect(() => {
    const handler = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === 'number') {
        setTiltDeg(Math.max(-45, Math.min(45, e.gamma)));
      }
    };
    window.addEventListener('deviceorientation', handler);
    return () => window.removeEventListener('deviceorientation', handler);
  }, []);

  const applyConstraint = async (advancedObj: Record<string, unknown>) => {
    const track = trackRef.current;
    if (!track || typeof track.applyConstraints !== 'function') return;
    try {
      await track.applyConstraints({
        advanced: [advancedObj as MediaTrackConstraintSet],
      });
    } catch {
      // Hardware rejected constraint gracefully
    }
  };

  const handleFlipCamera = () => {
    if (devices.length > 1) {
      const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
      const next = devices[(idx + 1) % devices.length];
      setSelectedDeviceId(next.deviceId);
    } else {
      setSelectedDeviceId('');
      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
    }
  };

  const performCapture = useCallback(async () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || video.readyState < 2) return;

    setCaptureFlash(true);
    setTimeout(() => setCaptureFlash(false), 160);

    const srcW = canvas.width;
    const srcH = canvas.height;
    const targetRatio =
      aspect === '1:1' ? 1 : aspect === '4:3' ? 4 / 3 : aspect === '3:2' ? 3 / 2 : 16 / 9;

    let cropW = srcW;
    let cropH = srcH;
    if (srcW / srcH > targetRatio) {
      cropW = Math.round(srcH * targetRatio);
    } else {
      cropH = Math.round(srcW / targetRatio);
    }
    const sx = Math.round((srcW - cropW) / 2);
    const sy = Math.round((srcH - cropH) / 2);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = cropW;
    outCanvas.height = cropH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) return;
    outCtx.drawImage(canvas, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
    const filteredDataUrl = outCanvas.toDataURL('image/jpeg', 0.94);

    const now = Date.now();
    const capturedPhoto: StudioPhoto = {
      id: `cam-${now}`,
      title:
        activeFilter.id === OPTICAL_NEUTRAL_FILTER.id
          ? `Capture ${new Date(now).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}`
          : `${activeFilter.name} Capture`,
      sourceType: 'camera',
      createdAt: now,
      updatedAt: now,
      favorite: false,
      album: 'Camera Captures',
      originalDataUrl: filteredDataUrl,
      thumbnailDataUrl: filteredDataUrl,
      width: cropW,
      height: cropH,
      editParams: createDefaultEditParams(),
      activePresetId:
        activeFilter.id === OPTICAL_NEUTRAL_FILTER.id ? undefined : activeFilter.id,
      activePresetIntensity: filterIntensity,
      exif: {
        make: 'Silvergrain Camera',
        model: facingMode === 'user' ? 'Front Sensor' : 'Primary Sensor',
        iso: isoVal ?? undefined,
        exposureTime: shutterVal ? `${Math.round(shutterVal)}ms` : undefined,
        dateTaken: new Date(now).toISOString(),
        format: 'JPEG',
      },
    };

    await onCaptureSaved(capturedPhoto, false);
    setLastCaptured(capturedPhoto);

    if (saveOriginalCopy && activeFilter.id !== OPTICAL_NEUTRAL_FILTER.id) {
      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = cropW;
      rawCanvas.height = cropH;
      const rCtx = rawCanvas.getContext('2d');
      if (rCtx) {
        rCtx.drawImage(video, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
        const rawUrl = rawCanvas.toDataURL('image/jpeg', 0.94);
        await onCaptureSaved(
          {
            ...capturedPhoto,
            id: `cam-raw-${now}`,
            title: `${capturedPhoto.title} (Original)`,
            originalDataUrl: rawUrl,
            thumbnailDataUrl: rawUrl,
          },
          false
        );
      }
    }
  }, [
    activeFilter,
    aspect,
    facingMode,
    filterIntensity,
    isoVal,
    onCaptureSaved,
    saveOriginalCopy,
    shutterVal,
  ]);

  const handleShutterClick = () => {
    if (countdown !== null) return;
    if (timerSec === 0) {
      performCapture();
      return;
    }
    let remaining: number = timerSec;
    setCountdown(remaining);
    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        setCountdown(null);
        performCapture();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleTapFocus = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setFocusReticle({x: nx * 100, y: ny * 100});
    applyConstraint({pointsOfInterest: [{x: nx, y: ny}]});
    setTimeout(() => setFocusReticle(null), 1400);
  };

  const activeSubcategories = useMemo(
    () =>
      filterScope !== 'all' &&
      filterScope !== 'favorites' &&
      filterScope !== 'recent' &&
      filterScope !== 'custom'
        ? getSubcategoriesForCategory(filters, filterScope)
        : [],
    [filterScope, filters]
  );

  const customFilterCount = useMemo(
    () => filters.filter((f) => f.isCustom).length,
    [filters]
  );

  const filterQueryResult = useMemo(
    () =>
      queryFilterLibrary({
        filters,
        scope: filterScope,
        subcategory: filterSubcategory,
        query: searchQuery,
        sortBy,
        favoriteIds: favoriteFilterIds,
        recentIds: recentFilterIds,
        favoritesOnly,
      }),
    [
      favoriteFilterIds,
      favoritesOnly,
      filterScope,
      filterSubcategory,
      filters,
      recentFilterIds,
      searchQuery,
      sortBy,
    ]
  );

  const visibleFilters = useMemo(() => {
    if (filterQueryResult.isSearching) {
      return filterQueryResult.items;
    }
    return [OPTICAL_NEUTRAL_FILTER, ...filterQueryResult.items];
  }, [filterQueryResult]);

  const emptySuggestions = useMemo(
    () =>
      filterQueryResult.items.length === 0
        ? getSuggestedCategories(filters, searchQuery, filterScope)
        : [],
    [filterQueryResult.items.length, filterScope, filters, searchQuery]
  );

  const scopeLabel = useMemo(() => {
    if (filterScope === 'all') return 'All Filters';
    if (filterScope === 'favorites') return 'Favorites';
    if (filterScope === 'recent') return 'Recent';
    if (filterScope === 'custom') return 'Custom';
    return CATEGORY_MAP[filterScope]?.name ?? 'All Filters';
  }, [filterScope]);

  const handleCloseSearch = () => {
    setSearchQuery('');
    setSearchOpen(false);
  };

  useEffect(() => {
    setFilterSubcategory('all');
  }, [filterScope]);

  // Reset pagination when scope, subcategory, sort, or query changes
  useEffect(() => {
    setVisibleLimit(48);
  }, [filterScope, filterSubcategory, favoritesOnly, sortBy, searchQuery]);

  const renderedCarouselFilters = useMemo(
    () => visibleFilters.slice(0, visibleLimit),
    [visibleFilters, visibleLimit]
  );

  const hasAnyManualHw = Boolean(
    hwCaps.iso ||
      hwCaps.exposureTime ||
      hwCaps.focusDistance ||
      hwCaps.colorTemperature ||
      hwCaps.exposureCompensation ||
      hwCaps.zoom
  );

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 pb-20 md:px-6 md:pb-6">
      {/* Top Camera Telemetry & Optical Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6DDD7] bg-white px-4 py-2.5 dark:border-[#303D34] dark:bg-[#18221C]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-[#E4EAE5] p-0.5 dark:bg-[#101713] border border-transparent dark:border-[#303D34]">
            {(['4:3', '16:9', '3:2', '1:1'] as CameraAspect[]).map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => setAspect(ar)}
                className={`rounded-md px-2 py-1 text-[11px] font-mono-tabular font-medium transition-colors ${
                  aspect === ar
                    ? 'bg-white text-[#151D18] shadow-xs dark:bg-[#1D3027] dark:text-[#B7C5B4]'
                    : 'text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8]'
                }`}
              >
                {ar}
              </button>
            ))}
          </div>

          <select
            value={resolution}
            onChange={(e) => setResolution(e.target.value as ResolutionPreset)}
            aria-label="Capture resolution"
            className="rounded-lg border border-[#D6DDD7] bg-white px-2.5 py-1 text-xs font-mono-tabular text-[#2C3730] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#F1F0E8]"
          >
            <option value="max">Max Sensor</option>
            <option value="1080p">1080p HD</option>
            <option value="720p">720p Fast</option>
          </select>

          <span className="hidden sm:inline text-xs font-mono-tabular text-[#5A675F] dark:text-[#A7B2A8]">
            {streamSize.w} × {streamSize.h} · {activeProfile.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSplitCompare((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              splitCompare
                ? 'border-[#78947D] bg-[#E8EFE9] text-[#2C3730] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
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
            className="inline-flex items-center gap-1 rounded-lg border border-[#D6DDD7] px-2.5 py-1.5 text-xs font-medium text-[#5A675F] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]"
          >
            <Eye className="h-3.5 w-3.5" />
            {holdingOriginal ? 'Original' : 'Compare'}
          </button>

          <button
            type="button"
            onClick={() =>
              setGridMode((g) =>
                g === 'off' ? 'thirds' : g === 'thirds' ? 'golden' : g === 'golden' ? 'square' : 'off'
              )
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              gridMode !== 'off'
                ? 'border-[#78947D] text-[#536D5C] dark:text-[#B7C5B4]'
                : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span className="capitalize">{gridMode === 'off' ? 'Grid Off' : gridMode}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 5 : t === 5 ? 10 : 0))
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-mono-tabular font-medium transition-colors ${
              timerSec > 0
                ? 'border-[#78947D] text-[#536D5C] dark:text-[#B7C5B4]'
                : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span>{timerSec === 0 ? 'Timer' : `${timerSec}s`}</span>
          </button>

          {hwCaps.torch && (
            <button
              type="button"
              onClick={() => {
                const next = !torchOn;
                setTorchOn(next);
                applyConstraint({torch: next});
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                torchOn
                  ? 'border-[#78947D] bg-[#1D3027] text-[#F1F0E8]'
                  : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
              }`}
            >
              {torchOn ? <Zap className="h-3.5 w-3.5" /> : <ZapOff className="h-3.5 w-3.5" />}
              Flash
            </button>
          )}

          {(hwCaps.exposureModes?.includes('manual') || hwCaps.focusModes?.includes('manual')) && (
            <button
              type="button"
              onClick={() => {
                const next = !aeAfLocked;
                setAeAfLocked(next);
                applyConstraint({
                  exposureMode: next ? 'manual' : 'continuous',
                  focusMode: next ? 'manual' : 'continuous',
                });
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                aeAfLocked
                  ? 'border-[#78947D] bg-[#1D3027] text-[#F1F0E8]'
                  : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
              }`}
            >
              {aeAfLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              AE/AF
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowLevel((v) => !v)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              showLevel
                ? 'border-[#78947D] text-[#536D5C] dark:text-[#B7C5B4]'
                : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
            }`}
          >
            Level
          </button>

          <button
            type="button"
            onClick={() => setShowManualDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              showManualDrawer
                ? 'border-[#78947D] bg-[#E8EFE9] text-[#151D18] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                : 'border-[#D6DDD7] text-[#5A675F] dark:border-[#303D34] dark:text-[#A7B2A8]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            Manual
          </button>
        </div>
      </div>

      {/* Main Viewfinder + Optional Manual Sidebar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={showManualDrawer ? 'lg:col-span-9' : 'lg:col-span-12'}>
          <div
            onClick={handleTapFocus}
            className="relative flex min-h-[380px] h-[54vh] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#D6DDD7] bg-[#0B110E] dark:border-[#303D34] cursor-crosshair"
          >
            <video ref={videoRef} playsInline muted className="hidden" />
            <canvas ref={canvasRef} className="h-full w-full object-contain" />

            {/* Live Split Before/After Comparison Overlay */}
            {!cameraError && splitCompare && (
              <>
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                  style={{clipPath: `inset(0 ${100 - splitPos}% 0 0)`}}
                >
                  <canvas ref={rawCanvasRef} className="h-full w-full object-contain" />
                </div>
                <div
                  className="absolute inset-y-0 z-10 w-0.5 bg-[#78947D]"
                  style={{left: `${splitPos}%`}}
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPos}
                    onChange={(e) => setSplitPos(Number(e.target.value))}
                    aria-label="Live comparison split position"
                    className="absolute inset-y-0 -left-5 w-10 cursor-ew-resize opacity-0"
                  />
                  <div className="pointer-events-none absolute top-1/2 -left-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[#78947D] text-[10px] font-bold text-[#101713] shadow">
                    ↔
                  </div>
                </div>
                <span className="pointer-events-none absolute left-3 top-3 rounded bg-[#101713]/80 px-2 py-0.5 text-[11px] font-medium text-[#F1F0E8]">
                  Original Feed
                </span>
                <span className="pointer-events-none absolute right-3 top-3 rounded bg-[#101713]/80 px-2 py-0.5 text-[11px] font-medium text-[#B7C5B4]">
                  {activeFilter.name}
                </span>
              </>
            )}

            {captureFlash && <div className="pointer-events-none absolute inset-0 bg-white/80" />}

            {/* Grid Overlays */}
            {!cameraError && gridMode !== 'off' && (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {gridMode === 'thirds' && (
                  <>
                    <line x1="33.33" y1="0" x2="33.33" y2="100" stroke="rgba(241,240,232,0.28)" strokeWidth="0.3" />
                    <line x1="66.66" y1="0" x2="66.66" y2="100" stroke="rgba(241,240,232,0.28)" strokeWidth="0.3" />
                    <line x1="0" y1="33.33" x2="100" y2="33.33" stroke="rgba(241,240,232,0.28)" strokeWidth="0.3" />
                    <line x1="0" y1="66.66" x2="100" y2="66.66" stroke="rgba(241,240,232,0.28)" strokeWidth="0.3" />
                  </>
                )}
                {gridMode === 'golden' && (
                  <>
                    <line x1="38.2" y1="0" x2="38.2" y2="100" stroke="rgba(183,197,180,0.45)" strokeWidth="0.3" />
                    <line x1="61.8" y1="0" x2="61.8" y2="100" stroke="rgba(183,197,180,0.45)" strokeWidth="0.3" />
                    <line x1="0" y1="38.2" x2="100" y2="38.2" stroke="rgba(183,197,180,0.45)" strokeWidth="0.3" />
                    <line x1="0" y1="61.8" x2="100" y2="61.8" stroke="rgba(183,197,180,0.45)" strokeWidth="0.3" />
                  </>
                )}
                {gridMode === 'square' && (
                  <rect
                    x="20"
                    y="10"
                    width="60"
                    height="80"
                    fill="none"
                    stroke="rgba(241,240,232,0.35)"
                    strokeWidth="0.35"
                  />
                )}
              </svg>
            )}

            {/* Horizon Level Indicator */}
            {!cameraError && showLevel && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div
                  className="flex items-center gap-2 transition-transform duration-100"
                  style={{transform: `rotate(${tiltDeg}deg)`}}
                >
                  <span className="h-[1px] w-7 bg-[#F1F0E8]/60" />
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      Math.abs(tiltDeg) < 1.5 ? 'bg-[#78947D]' : 'bg-[#F1F0E8]/70'
                    }`}
                  />
                  <span className="h-[1px] w-7 bg-[#F1F0E8]/60" />
                </div>
              </div>
            )}

            {/* Touch-to-Focus Reticle */}
            {focusReticle && (
              <div
                className="pointer-events-none absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-[#78947D]"
                style={{left: `${focusReticle.x}%`, top: `${focusReticle.y}%`}}
              />
            )}

            {countdown !== null && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
                <span className="font-mono-tabular text-7xl font-semibold text-[#F1F0E8]">
                  {countdown}
                </span>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#101713] p-6 text-center">
                <AlertCircle className="h-8 w-8 text-[#78947D]" />
                <h3 className="mt-3 text-base font-semibold text-[#F1F0E8]">
                  Camera Hardware Unavailable
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A7B2A8]">
                  {cameraError}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startCamera();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#78947D] px-4 py-2 text-xs font-medium text-[#101713] hover:bg-[#8AA68F]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry Camera
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTriggerImport();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#303D34] bg-[#18221C] px-4 py-2 text-xs font-medium text-[#F1F0E8] hover:bg-[#1D3027]"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Import Photo to Editor
                  </button>
                </div>
              </div>
            )}

            {isStarting && !cameraError && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#101713]/75 text-xs text-[#A7B2A8]">
                Initializing camera sensor &amp; GPU shader pipeline...
              </div>
            )}
          </div>
        </div>

        {/* Hardware-Probed Manual Controls Drawer */}
        {showManualDrawer && (
          <aside className="rounded-2xl border border-[#D6DDD7] bg-white p-4 dark:border-[#303D34] dark:bg-[#18221C] lg:col-span-3 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6ECE7] pb-2.5 dark:border-[#24332A]">
              <h3 className="text-xs font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                Sensor Manual Controls
              </h3>
              <span className="text-[11px] font-mono-tabular text-[#5A675F] dark:text-[#A7B2A8]">
                Hardware Probed
              </span>
            </div>

            {!hasAnyManualHw ? (
              <p className="text-xs leading-relaxed text-[#5A675F] dark:text-[#A7B2A8]">
                This camera driver exposes automatic exposure and focus only. Hardware ISO, shutter speed, and manual focus controls appear automatically when supported by the connected sensor.
              </p>
            ) : (
              <div className="space-y-4">
                {hwCaps.zoom && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#2C3730] dark:text-[#A7B2A8]">Optical / Digital Zoom</span>
                      <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                        {zoomVal.toFixed(1)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={hwCaps.zoom.min}
                      max={hwCaps.zoom.max}
                      step={hwCaps.zoom.step}
                      value={zoomVal}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setZoomVal(v);
                        applyConstraint({zoom: v});
                      }}
                      className="studio-slider w-full"
                    />
                  </div>
                )}

                {hwCaps.exposureCompensation && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#2C3730] dark:text-[#A7B2A8]">Exposure Comp (EV)</span>
                      <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                        {evVal.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={hwCaps.exposureCompensation.min}
                      max={hwCaps.exposureCompensation.max}
                      step={hwCaps.exposureCompensation.step}
                      value={evVal}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setEvVal(v);
                        applyConstraint({exposureCompensation: v});
                      }}
                      className="studio-slider w-full"
                    />
                  </div>
                )}

                {hwCaps.iso && isoVal !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#2C3730] dark:text-[#A7B2A8]">ISO Sensitivity</span>
                      <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                        {Math.round(isoVal)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={hwCaps.iso.min}
                      max={hwCaps.iso.max}
                      step={hwCaps.iso.step}
                      value={isoVal}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setIsoVal(v);
                        applyConstraint({exposureMode: 'manual', iso: v});
                      }}
                      className="studio-slider w-full"
                    />
                  </div>
                )}

                {hwCaps.exposureTime && shutterVal !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#2C3730] dark:text-[#A7B2A8]">Shutter Speed</span>
                      <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                        {Math.round(shutterVal)}ms
                      </span>
                    </div>
                    <input
                      type="range"
                      min={hwCaps.exposureTime.min}
                      max={hwCaps.exposureTime.max}
                      step={hwCaps.exposureTime.step}
                      value={shutterVal}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setShutterVal(v);
                        applyConstraint({exposureMode: 'manual', exposureTime: v});
                      }}
                      className="studio-slider w-full"
                    />
                  </div>
                )}

                {hwCaps.focusDistance && focusDist !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#2C3730] dark:text-[#A7B2A8]">Focus Distance</span>
                      <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                        {focusDist.toFixed(2)}m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={hwCaps.focusDistance.min}
                      max={hwCaps.focusDistance.max}
                      step={hwCaps.focusDistance.step}
                      value={focusDist}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setFocusDist(v);
                        applyConstraint({focusMode: 'manual', focusDistance: v});
                      }}
                      className="studio-slider w-full"
                    />
                  </div>
                )}

                {hwCaps.colorTemperature && kelvinVal !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#2C3730] dark:text-[#A7B2A8]">White Balance</span>
                      <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                        {Math.round(kelvinVal)}K
                      </span>
                    </div>
                    <input
                      type="range"
                      min={hwCaps.colorTemperature.min}
                      max={hwCaps.colorTemperature.max}
                      step={100}
                      value={kelvinVal}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setKelvinVal(v);
                        applyConstraint({whiteBalanceMode: 'manual', colorTemperature: v});
                      }}
                      className="studio-slider w-full"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-[#E6ECE7] pt-3 dark:border-[#24332A]">
              <label className="flex items-center justify-between gap-2 text-xs text-[#2C3730] dark:text-[#A7B2A8] cursor-pointer">
                <span>Save unfiltered original alongside filtered capture</span>
                <input
                  type="checkbox"
                  checked={saveOriginalCopy}
                  onChange={(e) => setSaveOriginalCopy(e.target.checked)}
                  className="accent-[#78947D]"
                />
              </label>
            </div>
          </aside>
        )}
      </div>

      {/* Unified 500+ Live Filter Library + Compact Non-Interrupting Search + Shutter Deck */}
      <div className="space-y-3 rounded-2xl border border-[#D6DDD7] bg-white p-4 dark:border-[#303D34] dark:bg-[#18221C]">
        {/* Top Row: Compact Search Trigger/Bar + Favorites/Recent/Sort/Random + Strength */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-1 min-w-[220px] items-center gap-2">
            {searchOpen || searchQuery.length > 0 ? (
              <div className="flex flex-1 max-w-md items-center gap-1.5">
                <FilterSearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  compact
                  autoFocus
                  matchCount={filterQueryResult.items.length}
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={handleCloseSearch}
                  aria-label="Close filter search"
                  title="Close search without interrupting camera"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D6DDD7] text-[#5A675F] hover:bg-[#E8EFE9] hover:text-[#151D18] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D6DDD7] bg-white px-3 py-1.5 text-xs text-[#5A675F] transition-colors hover:border-[#78947D] hover:text-[#151D18] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#A7B2A8] dark:hover:border-[#78947D] dark:hover:text-[#F1F0E8]"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search 500+ filters...</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setFilterScope((prev) => (prev === 'favorites' ? 'all' : 'favorites'));
                setFavoritesOnly(false);
              }}
              title="Favorite filters"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                filterScope === 'favorites'
                  ? 'border-[#78947D] bg-[#E8EFE9] text-[#2C3730] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                  : 'border-[#D6DDD7] text-[#5A675F] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${filterScope === 'favorites' ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline font-mono-tabular">{favoriteFilterIds.length}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterScope((prev) => (prev === 'recent' ? 'all' : 'recent'));
                setFavoritesOnly(false);
              }}
              title="Recently used filters"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                filterScope === 'recent'
                  ? 'border-[#78947D] bg-[#E8EFE9] text-[#2C3730] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                  : 'border-[#D6DDD7] text-[#5A675F] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline font-mono-tabular">{recentFilterIds.length}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-2 h-3 w-3 text-[#6B776F] dark:text-[#A7B2A8]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as FilterSortOption)}
                aria-label="Sort camera filters"
                className="rounded-lg border border-[#D6DDD7] bg-white py-1 pl-6 pr-2 text-xs text-[#2C3730] outline-none focus:border-[#78947D] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#F1F0E8]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleRandomFilter}
              title="Random filter discovery"
              className="inline-flex items-center gap-1 rounded-lg border border-[#D6DDD7] px-2.5 py-1 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Random
            </button>

            {activeFilter.id !== OPTICAL_NEUTRAL_FILTER.id && (
              <div className="flex items-center gap-2 rounded-lg border border-[#D6DDD7] px-2.5 py-1 dark:border-[#303D34] dark:bg-[#101713]">
                <span className="text-[11px] text-[#5A675F] dark:text-[#A7B2A8] whitespace-nowrap">
                  Strength
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={filterIntensity}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setFilterIntensity(next);
                    onRememberFilterStrength(activeFilter.id, next);
                  }}
                  className="studio-slider w-24"
                  aria-label="Filter intensity"
                />
                <span className="font-mono-tabular text-[11px] text-[#536D5C] dark:text-[#B7C5B4] w-8 text-right">
                  {filterIntensity}%
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 18-Category Horizontal Navigation Bar */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 studio-scroll">
          {(
            [
              {id: 'all', label: `All (${filters.length})`},
              {id: 'favorites', label: `Favorites (${favoriteFilterIds.length})`},
              {id: 'recent', label: `Recent (${recentFilterIds.length})`},
              ...FILTER_CATEGORIES.map((c) => ({id: c.id, label: c.name})),
              ...(customFilterCount > 0 ? [{id: 'custom' as FilterScope, label: `Custom (${customFilterCount})`}] : []),
            ] as {id: FilterScope; label: string}[]
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setFilterScope(cat.id);
                if (cat.id === 'favorites' || cat.id === 'recent') setFavoritesOnly(false);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filterScope === cat.id
                  ? 'bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                  : 'text-[#5A675F] hover:bg-[#E8EFE9] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Subcategory Bar for Active Main Category */}
        {activeSubcategories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 studio-scroll border-t border-[#E6ECE7] pt-2 dark:border-[#24332A]">
            <button
              type="button"
              onClick={() => setFilterSubcategory('all')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                filterSubcategory === 'all'
                  ? 'bg-[#E8EFE9] text-[#2C3730] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                  : 'text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]'
              }`}
            >
              All {scopeLabel}
            </button>
            {activeSubcategories.map((sub) => (
              <button
                key={sub.name}
                type="button"
                onClick={() => setFilterSubcategory(sub.name)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filterSubcategory === sub.name
                    ? 'bg-[#E8EFE9] text-[#2C3730] dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                    : 'text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]'
                }`}
              >
                {sub.name} <span className="opacity-65">({sub.count})</span>
              </button>
            ))}
          </div>
        )}

        {/* Visual Filter Preview Carousel (Live Camera Feed when active, Sample Fallback when camera unavailable) */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A675F] dark:text-[#A7B2A8]">
            <span>
              {filterQueryResult.isSearching
                ? `${filterQueryResult.items.length} ${filterQueryResult.items.length === 1 ? 'match' : 'matches'} in ${scopeLabel}`
                : cameraLive
                  ? `Live camera previews · ${scopeLabel}`
                  : `Photographic previews · ${scopeLabel}`}
            </span>
            <div className="flex items-center gap-3">
              {filterScope === 'recent' && recentFilterIds.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecentFilters}
                  className="text-[11px] text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
                >
                  Clear recent
                </button>
              )}
              {filterQueryResult.isSearching && filterScope !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterScope('all');
                    setFilterSubcategory('all');
                    setFavoritesOnly(false);
                  }}
                  className="font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4]"
                >
                  Search all categories
                </button>
              )}
              <span className="font-mono-tabular">
                {renderedCarouselFilters.length} / {visibleFilters.length}
              </span>
            </div>
          </div>

          {filterQueryResult.items.length === 0 && (filterQueryResult.isSearching || filterScope === 'favorites' || filterScope === 'recent') ? (
            <FilterEmptyState
              query={searchQuery}
              scope={filterScope}
              scopeLabel={scopeLabel}
              favoritesOnly={favoritesOnly}
              compact
              suggestions={emptySuggestions}
              onClearSearch={() => setSearchQuery('')}
              onSearchAllCategories={() => {
                setFilterScope('all');
                setFilterSubcategory('all');
                setFavoritesOnly(false);
              }}
              onSelectCategory={(categoryId) => {
                setFilterScope(categoryId);
                setFilterSubcategory('all');
                setFavoritesOnly(false);
                setSearchQuery('');
              }}
              onResetAll={() => {
                setFilterScope('all');
                setFilterSubcategory('all');
                setFavoritesOnly(false);
                setSortBy('default');
                setSearchQuery('');
              }}
            />
          ) : (
            <div className="flex items-stretch gap-2 overflow-x-auto pb-2 studio-scroll">
              {renderedCarouselFilters.map((filter) => {
                const isSelected = filter.id === activeFilterId;
                const isFav = favoriteFilterIds.includes(filter.id);

                if (cameraLive) {
                  return (
                    <LiveCameraThumb
                      key={filter.id}
                      filter={filter}
                      selected={isSelected}
                      isFavorite={isFav}
                      size={activeProfile.liveThumbSize}
                      highlightQuery={searchQuery}
                      registerCanvas={registerThumbCanvas}
                      onSelect={() => handleSelectFilter(filter)}
                      onToggleFavorite={() => onToggleFavoriteFilter(filter.id)}
                    />
                  );
                }

                return (
                  <div key={filter.id} className="w-24 shrink-0">
                    <FilterThumbnailCard
                      filter={filter}
                      selected={isSelected}
                      isFavorite={isFav}
                      thumbSize={activeProfile.liveThumbSize}
                      compact
                      highlightQuery={searchQuery}
                      onSelect={() => handleSelectFilter(filter)}
                      onToggleFavorite={
                        filter.id === OPTICAL_NEUTRAL_FILTER.id
                          ? undefined
                          : () => onToggleFavoriteFilter(filter.id)
                      }
                    />
                  </div>
                );
              })}

              {visibleLimit < visibleFilters.length && (
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + 48)}
                  className="flex w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-[#303D34] bg-[#101713]/40 px-2 text-center text-xs font-medium text-[#B7C5B4] hover:border-[#78947D] hover:bg-[#1D3027]"
                >
                  +{Math.min(48, visibleFilters.length - visibleLimit)} more
                </button>
              )}
            </div>
          )}
        </div>

        {/* Shutter Bar */}
        <div className="flex items-center justify-between border-t border-[#E6ECE7] pt-3 dark:border-[#24332A]">
          <div className="flex items-center gap-3 min-w-[140px]">
            {lastCaptured ? (
              <button
                type="button"
                onClick={() => onCaptureSaved(lastCaptured, true)}
                className="flex items-center gap-2.5 rounded-lg border border-[#D6DDD7] p-1 pr-3 hover:bg-[#E8EFE9] dark:border-[#303D34] dark:hover:bg-[#1D3027]"
              >
                <img
                  src={lastCaptured.thumbnailDataUrl}
                  alt={lastCaptured.title}
                  className="h-9 w-9 rounded object-cover"
                />
                <div className="text-left">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-[#151D18] dark:text-[#F1F0E8]">
                    <Check className="h-3 w-3 text-[#78947D]" />
                    Saved
                  </p>
                  <p className="text-[10px] text-[#5A675F] dark:text-[#A7B2A8]">Edit capture</p>
                </div>
              </button>
            ) : (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#151D18] dark:text-[#F1F0E8]">
                  {activeFilter.name}
                </p>
                <p className="truncate text-[10px] text-[#5A675F] dark:text-[#A7B2A8]">
                  {activeFilter.collection}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={Boolean(cameraError)}
            onClick={handleShutterClick}
            aria-label="Capture photograph"
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#78947D] bg-[#F1F0E8] p-1 transition-transform active:scale-95 disabled:opacity-40"
          >
            <span className="flex h-full w-full items-center justify-center rounded-full bg-[#101713]">
              <Camera className="h-5 w-5 text-[#F1F0E8]" />
            </span>
          </button>

          <div className="flex items-center justify-end gap-2 min-w-[140px]">
            <button
              type="button"
              onClick={handleFlipCamera}
              aria-label="Switch camera"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2 text-xs font-medium text-[#2C3730] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Flip</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
