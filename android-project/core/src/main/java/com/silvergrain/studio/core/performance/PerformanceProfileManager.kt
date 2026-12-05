package com.silvergrain.studio.core.performance

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.PowerManager
import androidx.annotation.RequiresApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class PerformanceTier {
    ECONOMY,
    BALANCED,
    HIGH_QUALITY
}

enum class ThermalPressureLevel {
    NOMINAL,
    MODERATE,
    SEVERE,
    CRITICAL
}

data class PerformanceProfileConfig(
    val tier: PerformanceTier,
    val cameraPreviewMaxWidth: Int,
    val cameraPreviewMaxHeight: Int,
    val editorProxyMaxEdge: Int,
    val liveThumbSizePx: Int,
    val liveThumbFps: Int,
    val staticThumbSizePx: Int,
    val maxThumbnailCacheEntries: Int,
    val enableHeavyOpticalBlurPreview: Boolean,
    // Final export ALWAYS uses original full sensor resolution regardless of tier.
    val preserveFullResolutionExport: Boolean = true
)

object PerformanceProfileManager {

    private val economySpec = PerformanceProfileConfig(
        tier = PerformanceTier.ECONOMY,
        cameraPreviewMaxWidth = 960,
        cameraPreviewMaxHeight = 720,
        editorProxyMaxEdge = 800,
        liveThumbSizePx = 72,
        liveThumbFps = 6,
        staticThumbSizePx = 128,
        maxThumbnailCacheEntries = 64,
        enableHeavyOpticalBlurPreview = false
    )

    private val balancedSpec = PerformanceProfileConfig(
        tier = PerformanceTier.BALANCED,
        cameraPreviewMaxWidth = 1920,
        cameraPreviewMaxHeight = 1080,
        editorProxyMaxEdge = 1280,
        liveThumbSizePx = 96,
        liveThumbFps = 10,
        staticThumbSizePx = 168,
        maxThumbnailCacheEntries = 140,
        enableHeavyOpticalBlurPreview = true
    )

    private val highQualitySpec = PerformanceProfileConfig(
        tier = PerformanceTier.HIGH_QUALITY,
        cameraPreviewMaxWidth = 2560,
        cameraPreviewMaxHeight = 1440,
        editorProxyMaxEdge = 1800,
        liveThumbSizePx = 120,
        liveThumbFps = 15,
        staticThumbSizePx = 210,
        maxThumbnailCacheEntries = 240,
        enableHeavyOpticalBlurPreview = true
    )

    fun specFor(tier: PerformanceTier): PerformanceProfileConfig = when (tier) {
        PerformanceTier.ECONOMY -> economySpec
        PerformanceTier.BALANCED -> balancedSpec
        PerformanceTier.HIGH_QUALITY -> highQualitySpec
    }

    fun detectRecommendedTier(context: Context): PerformanceTier {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val isLowRam = am?.isLowRamDevice == true
        val memClassMb = am?.memoryClass ?: 128
        val cpuCores = Runtime.getRuntime().availableProcessors()
        val glesVersion = am?.deviceConfigurationInfo?.reqGlEsVersion ?: 0x20000
        val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        val isPowerSave = Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP && pm?.isPowerSaveMode == true

        return when {
            isLowRam || isPowerSave || memClassMb <= 128 || cpuCores <= 4 || glesVersion < 0x30000 ->
                PerformanceTier.ECONOMY
            memClassMb >= 512 && cpuCores >= 8 && glesVersion >= 0x30002 ->
                PerformanceTier.HIGH_QUALITY
            else ->
                PerformanceTier.BALANCED
        }
    }

    /**
     * Dynamically adapts preview workloads when thermal pressure rises while
     * keeping final image export quality completely untouched.
     */
    fun applyThermalAdaptation(
        base: PerformanceProfileConfig,
        thermal: ThermalPressureLevel
    ): PerformanceProfileConfig = when (thermal) {
        ThermalPressureLevel.NOMINAL -> base
        ThermalPressureLevel.MODERATE -> base.copy(
            liveThumbFps = (base.liveThumbFps * 2 / 3).coerceAtLeast(4),
            enableHeavyOpticalBlurPreview = false
        )
        ThermalPressureLevel.SEVERE, ThermalPressureLevel.CRITICAL -> economySpec.copy(
            liveThumbFps = 4,
            enableHeavyOpticalBlurPreview = false
        )
    }
}

/**
 * Lifecycle-safe thermal and battery guard using Android PowerManager API 29+
 * thermal callbacks with graceful no-op fallback on Android 5.0 - 9.0 (API 21 - 28).
 */
class ThermalPerformanceGuard(context: Context) {
    private val powerManager = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
    private val _thermalLevel = MutableStateFlow(ThermalPressureLevel.NOMINAL)
    val thermalLevel: StateFlow<ThermalPressureLevel> = _thermalLevel.asStateFlow()

    private var listener: Any? = null

    fun startMonitoring() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && powerManager != null) {
            registerApi29Listener(powerManager)
        }
    }

    fun stopMonitoring() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && powerManager != null) {
            unregisterApi29Listener(powerManager)
        }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun registerApi29Listener(pm: PowerManager) {
        _thermalLevel.value = mapStatus(pm.currentThermalStatus)
        val cb = PowerManager.OnThermalStatusChangedListener { status ->
            _thermalLevel.value = mapStatus(status)
        }
        listener = cb
        pm.addThermalStatusListener(cb)
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun unregisterApi29Listener(pm: PowerManager) {
        val cb = listener as? PowerManager.OnThermalStatusChangedListener ?: return
        pm.removeThermalStatusListener(cb)
        listener = null
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun mapStatus(status: Int): ThermalPressureLevel = when (status) {
        PowerManager.THERMAL_STATUS_NONE,
        PowerManager.THERMAL_STATUS_LIGHT -> ThermalPressureLevel.NOMINAL
        PowerManager.THERMAL_STATUS_MODERATE -> ThermalPressureLevel.MODERATE
        PowerManager.THERMAL_STATUS_SEVERE -> ThermalPressureLevel.SEVERE
        else -> ThermalPressureLevel.CRITICAL
    }
}
