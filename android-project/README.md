# Silvergrain Studio — Android Project

Offline-first Android photography studio, CameraX + Camera2 manual camera, OpenGL ES GPU lens filters, 48 parametric presets, and non-destructive local darkroom editor.

## Privacy & Offline Guarantee
- Zero `INTERNET` permission in `AndroidManifest.xml`.
- Zero cloud endpoints, API keys, analytics, or telemetry SDKs.
- All image decoding, shader rendering, EXIF inspection, and JPEG/PNG MediaStore exports run locally on-device.

## Multi-Module Structure
- `:app` — Application entry point, Compose navigation, Material 3 darkroom theme, runtime permissions.
- `:core` — `EditParameters`, `StudioPhotoRecord`, `ExifSummary`, and Jetpack DataStore preferences.
- `:camera` — CameraX + Camera2 interop (`CameraCapabilityProber`, `CameraScreen`) probing sensor ISO, shutter, focus distance, and RAW support dynamically.
- `:filters` — 30 live lens filters (`LensFilterBank`) + OpenGL ES 2.0 `GL_TEXTURE_EXTERNAL_OES` shader (`GlCameraFilterRenderer`).
- `:image-processing` — Memory-bounded `inSampleSize` bitmap decoding, `ExifInterface` orientation & tag reader, histogram computation.
- `:effects` — Vignette, optical light leaks, geometric transforms.
- `:presets` — 48 original parametric presets across 12 curated collections (`BuiltinPresetCatalog`).
- `:editor` — Non-destructive `EditorViewModel` with undo/redo stack.
- `:gallery` — Scoped `MediaStore` image query repository.
- `:export` — Local JPEG/PNG MediaStore exporter.

## Build Instructions

### Local Android Studio
1. Open `/android-project` in Android Studio Ladybug (2024.2+) with JDK 17 and Android SDK 35.
2. Run `./gradlew :app:assembleDebug` (or `gradle :app:assembleDebug`) to produce the Debug APK.

### GitHub Actions CI
Push to `main` or trigger `.github/workflows/android-build.yml` manually in GitHub Actions to build both `silvergrain-debug-apk` and `silvergrain-release-apk` artifacts on `ubuntu-latest`.
To sign the release APK automatically, configure repository secrets:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
