# Silvergrain Studio — Build, Compatibility & CI/CD Report

## 1. Universal Android Compatibility Configuration

- **Minimum SDK**: `minSdk = 21` (Android 5.0 Lollipop) across all 10 Gradle modules (`:app`, `:core`, `:camera`, `:editor`, `:filters`, `:effects`, `:presets`, `:gallery`, `:export`, `:image-processing`).
- **Compile & Target SDK**: `compileSdk = 35`, `targetSdk = 35`.
- **ABI Support**: `armeabi-v7a` (32-bit ARM) and `arm64-v8a` (64-bit ARM) configured via `ndk.abiFilters`.
- **CameraX + Safe Camera2 Interop**: Automatic lens availability check (`provider.hasCamera(selector)`), adaptive `ResolutionSelector`, hardware capability probing (`CameraCapabilityProber`), API 21–28 safe MediaStore capture (`RELATIVE_PATH` guarded with `Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q`), and graceful error display when sensors/extensions are unavailable.
- **Performance Profiles**: Automatic `ECONOMY`, `BALANCED`, `HIGH_QUALITY` detection with API 29+ `ThermalPerformanceGuard` step-down while keeping final export quality at 100% original resolution.

## 2. GitHub Actions CI/CD Pipeline (`/.github/workflows/android-build.yml`)

Implements all 17 verification stages:
1. Repository checkout, Node.js 20, `npm ci`, and `esbuild@0.28.x` resolution check (`npm ls esbuild`).
2. Automated 500-filter validation (`npx tsx scripts/validate-filters.ts`), TypeScript lint (`npm run lint`), and Vite production build (`npm run build`).
3. JDK 17 + Android SDK setup, Gradle dependency verification, Kotlin compilation across all 10 modules, JUnit unit tests (including `UnifiedFilterRegistryTest`), Android Lint, and Debug APK assembly.
4. APK inspection (`aapt2 dump badging` verifying package ID, `sdkVersion:'21'`, `targetSdkVersion:'35'`, file size, and `apksigner verify`).
5. Strict Signed Release APK job that explicitly fails if keystore secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) are missing, guaranteeing unsigned APKs are never labeled signed.

## 3. Environment Verification Status (Honest Disclosure)

- **Verified Locally in Sandbox**:
  - `npm ls esbuild`: Clean `esbuild@0.28.2` deduped across `vite@8.4.1` and `tsx@4.23.15` (zero `ELSPROBLEMS`).
  - `npx tsx scripts/validate-filters.ts`: Passed (500 unique filters, 0 duplicate IDs/signatures).
  - `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`): Verified via applet compiler & linter.
- **Requires GitHub Actions / Android Studio**:
  - `java`, `javac`, `gradle`, `adb`, and `sdkmanager` are not installed in this Linux container, so `./gradlew assembleDebug`, `./gradlew testDebugUnitTest`, and `./gradlew assembleRelease` could not be executed locally and must execute in GitHub Actions CI or Android Studio.
