package com.silvergrain.studio.camera

import android.hardware.camera2.CameraCharacteristics
import android.util.Range
import androidx.annotation.OptIn
import androidx.camera.camera2.interop.Camera2CameraInfo
import androidx.camera.camera2.interop.ExperimentalCamera2Interop
import androidx.camera.core.CameraInfo

data class CameraHardwareCapabilities(
    val hasFlash: Boolean = false,
    val supportsManualSensor: Boolean = false,
    val supportsRawDng: Boolean = false,
    val isoRange: ClosedRange<Int>? = null,
    val exposureTimeNsRange: ClosedRange<Long>? = null,
    val minFocusDistanceDiopters: Float? = null,
    val exposureCompensationRange: ClosedRange<Int>? = null,
    val exposureStepEv: Float = 0.33f
)

object CameraCapabilityProber {

    @OptIn(ExperimentalCamera2Interop::class)
    fun probe(cameraInfo: CameraInfo): CameraHardwareCapabilities {
        val c2Info = Camera2CameraInfo.from(cameraInfo)
        val caps = c2Info.getCameraCharacteristic(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES)
            ?: IntArray(0)

        val supportsManual = CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_MANUAL_SENSOR in caps
        val supportsRaw = CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_RAW in caps

        val iso: Range<Int>? = c2Info.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_SENSITIVITY_RANGE)
        val expNs: Range<Long>? = c2Info.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_EXPOSURE_TIME_RANGE)
        val minFocus = c2Info.getCameraCharacteristic(CameraCharacteristics.LENS_INFO_MINIMUM_FOCUS_DISTANCE)
        val expState = cameraInfo.exposureState

        return CameraHardwareCapabilities(
            hasFlash = cameraInfo.hasFlashUnit(),
            supportsManualSensor = supportsManual,
            supportsRawDng = supportsRaw,
            isoRange = iso?.let { it.lower..it.upper },
            exposureTimeNsRange = expNs?.let { it.lower..it.upper },
            minFocusDistanceDiopters = minFocus?.takeIf { it > 0f },
            exposureCompensationRange = if (expState.isExposureCompensationSupported) {
                expState.exposureCompensationRange.lower..expState.exposureCompensationRange.upper
            } else null,
            exposureStepEv = expState.exposureCompensationStep.toFloat()
        )
    }
}
