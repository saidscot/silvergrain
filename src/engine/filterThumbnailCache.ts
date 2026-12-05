import {applyPresetWithIntensity, createDefaultEditParams} from './defaultParams';
import {StudioWebGLRenderer} from './webglPipeline';
import {EditParams} from '../types/studio';

interface QueueItem {
  key: string;
  imageUrl: string;
  params: Partial<EditParams>;
  size: number;
  resolve: (dataUrl: string) => void;
  cancelled?: boolean;
}

/**
 * Shared single-context GPU thumbnail cache with bounded LRU memory,
 * obsolete task cancellation when cards scroll out of viewport, and
 * visibility-aware idle scheduling to minimize battery & thermal load.
 */
class FilterThumbnailCacheEngine {
  private cache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string>>();
  private imagePool = new Map<string, Promise<HTMLImageElement>>();
  private queue: QueueItem[] = [];
  private processing = false;
  private maxEntries = 180;
  private neutralBase = createDefaultEditParams();

  private sharedCanvas: HTMLCanvasElement | null = null;
  private sharedRenderer: StudioWebGLRenderer | null = null;
  private webglFailed = false;

  public setMaxEntries(limit: number) {
    this.maxEntries = Math.max(40, limit);
    this.evictIfNeeded();
  }

  public getCacheSize(): number {
    return this.cache.size;
  }

  public getCached(key: string): string | undefined {
    const existing = this.cache.get(key);
    if (existing) {
      // Refresh LRU recency
      this.cache.delete(key);
      this.cache.set(key, existing);
    }
    return existing;
  }

  /**
   * Cancels a queued thumbnail job if its card unmounts or scrolls out of view
   * before GPU rendering begins, avoiding wasted shader passes during fast scrolling.
   */
  public cancelRequest(key: string) {
    const idx = this.queue.findIndex((item) => item.key === key);
    if (idx !== -1) {
      const [removed] = this.queue.splice(idx, 1);
      removed.cancelled = true;
      this.inFlight.delete(key);
    }
  }

  public clearForSource(imageUrlPrefix: string) {
    for (const key of this.cache.keys()) {
      if (key.startsWith(imageUrlPrefix)) {
        this.cache.delete(key);
      }
    }
  }

  private evictIfNeeded() {
    while (this.cache.size > this.maxEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
      else break;
    }
  }

  private ensureRenderer(): StudioWebGLRenderer | null {
    if (this.webglFailed) return null;
    if (this.sharedRenderer) return this.sharedRenderer;
    try {
      this.sharedCanvas = document.createElement('canvas');
      this.sharedCanvas.width = 180;
      this.sharedCanvas.height = 135;
      this.sharedRenderer = new StudioWebGLRenderer(this.sharedCanvas);
      return this.sharedRenderer;
    } catch {
      this.webglFailed = true;
      return null;
    }
  }

  private loadImage(url: string): Promise<HTMLImageElement> {
    const pooled = this.imagePool.get(url);
    if (pooled) return pooled;
    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => {
        this.imagePool.delete(url);
        reject(new Error(`Failed to decode thumbnail image: ${url}`));
      };
      img.src = url;
    });
    this.imagePool.set(url, promise);
    // Keep decoded image pool bounded (sample photos + active photo)
    if (this.imagePool.size > 14) {
      const firstKey = this.imagePool.keys().next().value;
      if (firstKey) this.imagePool.delete(firstKey);
    }
    return promise;
  }

  public requestThumbnail(
    filterId: string,
    imageUrl: string,
    params: Partial<EditParams>,
    size = 168
  ): Promise<string> {
    const key = `${imageUrl}|${filterId}|${size}`;
    const cached = this.getCached(key);
    if (cached) return Promise.resolve(cached);

    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const promise = new Promise<string>((resolve) => {
      this.queue.push({key, imageUrl, params, size, resolve});
      this.scheduleDrain();
    });
    this.inFlight.set(key, promise);
    return promise;
  }

  private scheduleDrain() {
    if (this.processing) return;
    this.processing = true;

    const runStep = async () => {
      // Pause background thumbnail generation while tab is hidden (battery & thermal guard)
      if (typeof document !== 'undefined' && document.hidden) {
        setTimeout(runStep, 250);
        return;
      }

      // Process up to 3 thumbnails per frame slice to preserve 60fps scroll responsiveness
      let batch = 0;
      while (this.queue.length > 0 && batch < 3) {
        const item = this.queue.shift()!;
        if (item.cancelled) continue;
        batch++;
        try {
          const dataUrl = await this.renderOne(item);
          this.cache.set(item.key, dataUrl);
          this.evictIfNeeded();
          this.inFlight.delete(item.key);
          item.resolve(dataUrl);
        } catch {
          this.inFlight.delete(item.key);
          item.resolve(item.imageUrl);
        }
      }

      if (this.queue.length > 0) {
        setTimeout(runStep, 12);
      } else {
        this.processing = false;
      }
    };

    setTimeout(runStep, 4);
  }

  private async renderOne(item: QueueItem): Promise<string> {
    const img = await this.loadImage(item.imageUrl);
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const w = aspect >= 1 ? item.size : Math.max(48, Math.round(item.size * aspect));
    const h = aspect >= 1 ? Math.max(48, Math.round(item.size / aspect)) : item.size;

    const renderer = this.ensureRenderer();
    if (renderer && this.sharedCanvas) {
      const fullParams = applyPresetWithIntensity(this.neutralBase, item.params, 100);
      renderer.render(img, fullParams, w, h, 0.35);
      return this.sharedCanvas.toDataURL('image/jpeg', 0.8);
    }

    // CPU Canvas 2D graceful fallback when WebGL is unavailable
    const fallback = document.createElement('canvas');
    fallback.width = w;
    fallback.height = h;
    const ctx = fallback.getContext('2d');
    if (!ctx) return item.imageUrl;
    const brightness = 100 + (item.params.exposure || 0) * 35;
    const contrast = 100 + (item.params.contrast || 0) * 0.7;
    const saturate = item.params.monochrome ? 0 : Math.max(0, 100 + (item.params.saturation || 0));
    const sepia = Math.max(0, (item.params.temperature || 0) * 0.8);
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepia}%)`;
    ctx.drawImage(img, 0, 0, w, h);
    return fallback.toDataURL('image/jpeg', 0.78);
  }
}

export const filterThumbnailCache = new FilterThumbnailCacheEngine();
