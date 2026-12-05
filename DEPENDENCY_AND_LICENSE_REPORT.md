# Silvergrain Studio — Dependency & License Audit

All runtime and build dependencies are free, open-source, and 100% offline-capable. Zero external APIs, zero API keys, zero cloud SDKs, zero analytics/telemetry, and zero paid optimization libraries are included.

## Web Studio Dependencies (`package.json`)
- `react` / `react-dom` (MIT)
- `lucide-react` (ISC)
- `motion` (MIT)
- `tailwindcss` / `@tailwindcss/vite` (MIT)
- `vite` (MIT)
- `esbuild@0.28.2` (MIT — upgraded from `0.25.0` to resolve `vite@8.4.1` peer/version conflict cleanly)
- `typescript` (Apache-2.0)

## Android Project Dependencies (`android-project/gradle/libs.versions.toml`)
- AndroidX Core KTX `1.15.0`, Lifecycle `2.8.7`, Activity Compose `1.9.3`, Navigation Compose `2.8.4` (Apache-2.0, `minSdk >= 21`)
- Jetpack Compose BOM `2024.10.01` + Material 3 (Apache-2.0, `minSdk >= 21`)
- AndroidX CameraX `1.4.0` (`camera-core`, `camera-camera2`, `camera-lifecycle`, `camera-view`) (Apache-2.0, `minSdk >= 21`)
- AndroidX DataStore Preferences `1.1.1` & ExifInterface `1.3.7` (Apache-2.0, `minSdk >= 21`)
- Kotlin Coroutines `1.9.0` (Apache-2.0)
- JUnit `4.13.2` (EPL-1.0, test-only)

## Privacy & Offline Guarantee
- `AndroidManifest.xml` does **not** request `android.permission.INTERNET` or `ACCESS_NETWORK_STATE`.
- All image decoding, GPU filtering, EXIF parsing, IndexedDB/MediaStore storage, and full-resolution exports run 100% on-device.
