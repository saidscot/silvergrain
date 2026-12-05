# Architecture Documentation

## 1. Module Dependency Graph
```
:app
 ├── :core
 ├── :camera ──> :filters, :core
 ├── :editor ──> :image-processing, :effects, :export, :core
 ├── :presets ──> :core
 ├── :gallery ──> :image-processing, :core
 ├── :effects ──> :core
 ├── :export ──> :image-processing, :effects, :core
 └── :image-processing ──> :core
```

## 2. Camera2 Capability Probing
`CameraCapabilityProber` inspects `CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES` via `Camera2CameraInfo.from(cameraInfo)`:
- `MANUAL_SENSOR` gates manual ISO (`SENSOR_INFO_SENSITIVITY_RANGE`) and shutter speed (`SENSOR_INFO_EXPOSURE_TIME_RANGE`).
- `LENS_INFO_MINIMUM_FOCUS_DISTANCE` gates manual focus sliders.
- `REQUEST_AVAILABLE_CAPABILITIES_RAW` detects DNG RAW capture capability.
- Unsupported controls are omitted automatically so users are never shown non-functional sliders.

## 3. Memory & Low-RAM Safety
`LocalBitmapEngine.decodeSampledBitmap` computes `inSampleSize` in powers of two before decoding full-resolution bitmaps into memory, preventing `OutOfMemoryError` when editing high-megapixel photographs on devices running Android 7.0+ (`minSdk 24`).
