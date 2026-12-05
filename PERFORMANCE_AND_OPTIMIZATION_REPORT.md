# Silvergrain Studio — Performance Optimization & Benchmark Report

## 1. Summary of Optimizations Implemented

### Home Screen & Hero Asset Optimization
- Converted the bundled lush green forest hero photograph (`1200×896`) from JPEG (`1,160,124 bytes` / `1,132.9 KB`) to optimized WebP (`quality 82`, `webp:method=6`, stripped metadata) at **`281,038 bytes` (`274.5 KB`)** — a **75.8% file-size reduction**, well under the 400 KB target with zero visual layout change.
- Bundled the optimized WebP locally for both targets:
  - Web: `/src/assets/images/sample_forest_mist_hero.webp` (`width="1200"`, `height="896"`, `decoding="async"`, `fetchPriority="high"`).
  - Android: `/android-project/app/src/main/res/drawable-nodpi/hero_forest_sunlight.webp` decoded once at exact screen display width via `BitmapDecodeCache.decodeSampledDrawable()` (`BitmapFactory.Options.inSampleSize` + `RGB_565` + bounded `LruCache<String, Bitmap>` capped at 1/8th heap, max 32 MB) with `onTrimMemory()` eviction.

### Filter Engine & 500+ Thumbnail Cache Optimization
- Single shared filter-processing shader engine across Live Camera and Photo Editor (1 compiled WebGL / OpenGL ES 2.0 shader program reused across all 500+ filters — never creating per-filter shaders).
- Added **obsolete preview task cancellation** (`filterThumbnailCache.cancelRequest(key)`) on card unmount / scroll-out so rapid scrolling through 500+ filters does not waste GPU shader passes on offscreen cards.
- Bounded LRU cache synced to active Performance Profile (`80` / `160` / `280` entries on Web; `64` / `140` / `240` on Android), lazy `IntersectionObserver` rendering, and `document.hidden` suspension.

### Live Camera, Editor & Thermal/Battery Management
- **Android `GlCameraFilterRenderer`**: Cached all GL attribute and uniform locations once on surface creation (eliminated per-frame `glGetUniformLocation` / `glGetAttribLocation` lookups), deleted intermediate shader objects post-link, added `GL_OES_EGL_image_external` extension probing, and added `isPaused` + `GLSurfaceView.onPause()` / `onResume()` tied to `LifecycleEventObserver`.
- **Web `CameraView`**: Added `document.hidden` GPU frame suspension and sustained slow-frame (`>34ms`) thermal/GPU pressure detection that relaxes live thumbnail refresh cadence while keeping the main viewfinder responsive.
- **Photo Editor**: Preview-resolution proxy rendering (`editorProxyMaxEdge` adapted per profile: `800px` / `1280px` / `1800px`), debounced histogram readback (`90ms`) during slider interaction, non-destructive parameter-only history stack, and **full original sensor resolution** preserved for final export across all profiles.
- **Jetpack Compose**: Stable keys (`key = { it.id }`) and `contentType` on `LazyRow` / `LazyColumn`, `remember`-cached filter lists and decoded hero bitmap, and `ThermalPerformanceGuard` (API 29+ `PowerManager.OnThermalStatusChangedListener` + `isPowerSaveMode` + `ActivityManager.isLowRamDevice`).

## 2. Measured Sandbox Benchmarks (Actual Executed Measurements)

Executed in this Linux Node.js sandbox via `npx tsx scripts/validate-filters.ts`:

| Metric | Measured Result |
| --- | --- |
| Hero Image (Original JPEG, 1200×896) | `1,132.9 KB` (`1,160,124 bytes`) |
| Hero Image (Optimized WebP, 1200×896) | `274.5 KB` (`281,038 bytes`, **-75.8%**) |
| Unified Built-in Filter Count | `500` unique filters across `15` categories |
| Full Registry Integrity Audit | `4.77 ms` (0 duplicate IDs, 0 duplicate configs) |
| 5,000 Filter Blend Switches (10 × 500) | `171.56 ms` (**34.31 µs / switch**) |
| Filter Search Latency (avg over 200 queries) | `0.057 ms / query` |
| Heap Delta During Full Validation + 5,000 Blends | `469.7 KB` |
| `esbuild` Dependency Tree | `esbuild@0.28.2` deduped (`0` `ELSPROBLEMS`) |

## 3. Remaining Bottlenecks & Unmeasured On-Device Metrics (Honest Disclosure)

- **Android Hardware / Emulator Measurements Not Executed Locally**: This container environment has no JDK (`java`/`javac`), Gradle, Android SDK (`adb`/`sdkmanager`), or physical Android handsets attached. Consequently, **cold/warm Android startup times, Android GPU frame-time histograms, Macrobenchmark runs, on-device camera initialization latency, physical RAM PSS, and battery drain across low-end / mid-range / high-end Android phones were NOT measured in this sandbox.**
- Those metrics must be collected on physical Android devices (API 21–35) via Android Studio Profiler and the Gradle CI / Macrobenchmark pipeline in `android-project/`.
- **Remaining Known Bottlenecks**:
  1. On Web, `canvas.toDataURL('image/jpeg', 0.8)` for static thumbnails encodes JPEG on the main thread (mitigated by 3-per-slice batching and task cancellation; moving to `OffscreenCanvas.convertToBlob` in a Worker is a future enhancement).
  2. On very old Android 5.0–6.0 devices (`minSdk = 21`) with limited OpenGL ES 2.0 drivers or lacking `GL_OES_EGL_image_external`, live GPU camera filtering gracefully reports unsupported hardware rather than crashing.
