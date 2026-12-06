package com.silvergrain.studio.editor

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.silvergrain.studio.core.model.AspectRatioPreset
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.effects.CreativeEffectsEngine
import com.silvergrain.studio.export.ExportFormat
import com.silvergrain.studio.export.LocalImageExporter
import com.silvergrain.studio.filters.FilterBlender
import com.silvergrain.studio.filters.UnifiedFilterRegistry
import com.silvergrain.studio.imageprocessing.BitmapDecodeCache
import com.silvergrain.studio.imageprocessing.LocalBitmapEngine
import com.silvergrain.studio.presets.BuiltinPresetCatalog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * Pure immutable snapshot of the non-destructive edit stack (manual adjustments + active preset).
 * Both real-time preview and full-resolution export derive their parameters via [effectiveParameters].
 */
data class EditorSnapshot(
    val manualParameters: EditParameters = EditParameters(),
    val activePresetId: String? = null,
    val activePresetName: String? = null,
    val activePresetParameters: EditParameters? = null,
    val presetIntensity: Int = 100
) {
    fun effectiveParameters(): EditParameters {
        val preset = activePresetParameters ?: return manualParameters
        return FilterBlender.blend(manualParameters, preset, presetIntensity)
    }
}

data class EditorUiState(
    val sourceUri: Uri? = null,
    val originalPreviewBitmap: Bitmap? = null,
    val previewBitmap: Bitmap? = null,
    val manualParameters: EditParameters = EditParameters(),
    val parameters: EditParameters = EditParameters(),
    val activePresetId: String? = null,
    val activePresetName: String? = null,
    val presetIntensity: Int = 100,
    val canUndo: Boolean = false,
    val canRedo: Boolean = false,
    val isLoadingPhoto: Boolean = false,
    val isRendering: Boolean = false,
    val loadError: String? = null,
    val isExporting: Boolean = false,
    val exportResultUri: Uri? = null,
    val exportMessage: String? = null,
    val exportError: String? = null
)

class EditorViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(EditorUiState())
    val uiState: StateFlow<EditorUiState> = _uiState.asStateFlow()

    private val undoStack = ArrayDeque<EditorSnapshot>()
    private val redoStack = ArrayDeque<EditorSnapshot>()
    private var currentSnapshot = EditorSnapshot()
    private var proxySourceBitmap: Bitmap? = null
    private var renderJob: Job? = null
    private var loadJob: Job? = null

    fun loadPhoto(
        context: Context,
        uri: Uri,
        maxPreviewEdge: Int = 1280,
        initialFilterId: String? = null,
        initialFilterIntensity: Int = 100
    ) {
        loadJob?.cancel()
        renderJob?.cancel()
        val appContext = context.applicationContext

        loadJob = viewModelScope.launch {
            _uiState.value = _uiState.value.copy(
                isLoadingPhoto = true,
                loadError = null,
                exportMessage = null,
                exportError = null
            )

            val decodeOutcome = LocalBitmapEngine.decodeSampledBitmapWithOutcome(
                resolver = appContext.contentResolver,
                uri = uri,
                maxEdgePx = maxPreviewEdge
            )
            val sampled = decodeOutcome.bitmap

            if (sampled == null) {
                _uiState.value = _uiState.value.copy(
                    isLoadingPhoto = false,
                    loadError = decodeOutcome.errorMessage
                        ?: "Could not load the selected image. Verify the file format (JPEG, PNG, WebP) and permissions."
                )
                return@launch
            }

            proxySourceBitmap = sampled

            val resolvedPreset = resolveInitialPreset(initialFilterId)
            val initialSnapshot = if (resolvedPreset != null) {
                EditorSnapshot(
                    manualParameters = EditParameters(),
                    activePresetId = resolvedPreset.first,
                    activePresetName = resolvedPreset.second,
                    activePresetParameters = resolvedPreset.third,
                    presetIntensity = initialFilterIntensity.coerceIn(0, 100)
                )
            } else if (currentSnapshot.activePresetParameters != null && _uiState.value.sourceUri == null) {
                // Preserve a preset the user picked in the Presets tab right before importing a photo
                EditorSnapshot(
                    manualParameters = EditParameters(),
                    activePresetId = currentSnapshot.activePresetId,
                    activePresetName = currentSnapshot.activePresetName,
                    activePresetParameters = currentSnapshot.activePresetParameters,
                    presetIntensity = currentSnapshot.presetIntensity
                )
            } else {
                EditorSnapshot()
            }

            undoStack.clear()
            redoStack.clear()
            currentSnapshot = initialSnapshot
            undoStack.addLast(initialSnapshot)

            val effective = initialSnapshot.effectiveParameters()
            val rendered = renderPreviewSafely(sampled, effective)

            _uiState.value = EditorUiState(
                sourceUri = uri,
                originalPreviewBitmap = sampled,
                previewBitmap = rendered,
                manualParameters = initialSnapshot.manualParameters,
                parameters = effective,
                activePresetId = initialSnapshot.activePresetId,
                activePresetName = initialSnapshot.activePresetName,
                presetIntensity = initialSnapshot.presetIntensity,
                canUndo = false,
                canRedo = false,
                isLoadingPhoto = false,
                isRendering = false
            )
        }
    }

    private fun resolveInitialPreset(id: String?): Triple<String, String, EditParameters>? {
        if (id.isNullOrBlank() || id == UnifiedFilterRegistry.opticalNeutral.id) return null
        BuiltinPresetCatalog.presets.firstOrNull { it.id == id }?.let {
            return Triple(it.id, it.name, it.parameters)
        }
        UnifiedFilterRegistry.allFilters.firstOrNull { it.id == id }?.let {
            return Triple(it.id, it.name, it.parameters)
        }
        return null
    }

    fun updateParameters(next: EditParameters, commitHistory: Boolean = false) {
        updateManualParameters(next, commitHistory)
    }

    fun updateManualParameters(next: EditParameters, commitHistory: Boolean = false) {
        val updated = currentSnapshot.copy(manualParameters = next)
        applySnapshot(updated, commitHistory = commitHistory, debounceMs = if (commitHistory) 0L else 18L)
    }

    fun applyPreset(id: String, name: String, parameters: EditParameters) {
        val updated = currentSnapshot.copy(
            activePresetId = id,
            activePresetName = name,
            activePresetParameters = parameters,
            presetIntensity = if (currentSnapshot.activePresetId == null) 100 else currentSnapshot.presetIntensity
        )
        applySnapshot(updated, commitHistory = true, debounceMs = 0L)
    }

    fun clearPreset() {
        if (currentSnapshot.activePresetId == null) return
        val updated = currentSnapshot.copy(
            activePresetId = null,
            activePresetName = null,
            activePresetParameters = null,
            presetIntensity = 100
        )
        applySnapshot(updated, commitHistory = true, debounceMs = 0L)
    }

    fun updatePresetIntensity(intensity: Int, commitHistory: Boolean = false) {
        val clamped = intensity.coerceIn(0, 100)
        val updated = currentSnapshot.copy(presetIntensity = clamped)
        applySnapshot(updated, commitHistory = commitHistory, debounceMs = if (commitHistory) 0L else 18L)
    }

    fun rotateClockwise() {
        val cur = currentSnapshot.manualParameters
        val nextRot = (cur.rotate90 + 90) % 360
        updateManualParameters(cur.copy(rotate90 = nextRot), commitHistory = true)
    }

    fun rotateCounterClockwise() {
        val cur = currentSnapshot.manualParameters
        val nextRot = (cur.rotate90 + 270) % 360
        updateManualParameters(cur.copy(rotate90 = nextRot), commitHistory = true)
    }

    fun toggleFlipHorizontal() {
        val cur = currentSnapshot.manualParameters
        updateManualParameters(cur.copy(flipH = !cur.flipH), commitHistory = true)
    }

    fun toggleFlipVertical() {
        val cur = currentSnapshot.manualParameters
        updateManualParameters(cur.copy(flipV = !cur.flipV), commitHistory = true)
    }

    fun setAspectRatio(preset: AspectRatioPreset) {
        val cur = currentSnapshot.manualParameters
        if (cur.aspectPreset == preset) return
        updateManualParameters(cur.copy(aspectPreset = preset), commitHistory = true)
    }

    fun resetAll() {
        val neutral = EditorSnapshot()
        if (currentSnapshot == neutral) return
        applySnapshot(neutral, commitHistory = true, debounceMs = 0L)
    }

    fun undo() {
        if (undoStack.size <= 1) return
        val popped = undoStack.removeLast()
        redoStack.addLast(popped)
        val previous = undoStack.last()
        currentSnapshot = previous
        scheduleRender(previous, debounceMs = 0L)
    }

    fun redo() {
        if (redoStack.isEmpty()) return
        val restored = redoStack.removeLast()
        undoStack.addLast(restored)
        currentSnapshot = restored
        scheduleRender(restored, debounceMs = 0L)
    }

    fun dismissMessages() {
        _uiState.value = _uiState.value.copy(
            loadError = null,
            exportMessage = null,
            exportError = null
        )
    }

    fun exportPhoto(
        context: Context,
        format: ExportFormat = ExportFormat.JPEG,
        quality: Int = 95,
        onExportSuccess: (Uri) -> Unit = {}
    ) {
        val uri = _uiState.value.sourceUri ?: run {
            _uiState.value = _uiState.value.copy(exportError = "Import or capture a photo before exporting.")
            return
        }
        val effectiveParams = currentSnapshot.effectiveParameters()
        val appContext = context.applicationContext

        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(
                isExporting = true,
                exportMessage = null,
                exportError = null
            )
            val outcome = LocalImageExporter(appContext).exportWithDetails(
                sourceUri = uri,
                params = effectiveParams,
                format = format,
                jpegQuality = quality
            )
            val exportedUri = outcome.uri
            if (outcome.isSuccess && exportedUri != null) {
                _uiState.value = _uiState.value.copy(
                    isExporting = false,
                    exportResultUri = exportedUri,
                    exportMessage = "Saved ${outcome.displayName} (${outcome.width}×${outcome.height}) to Gallery"
                )
                onExportSuccess(exportedUri)
            } else {
                _uiState.value = _uiState.value.copy(
                    isExporting = false,
                    exportError = outcome.errorMessage ?: "Export failed."
                )
            }
        }
    }

    private fun applySnapshot(snapshot: EditorSnapshot, commitHistory: Boolean, debounceMs: Long) {
        currentSnapshot = snapshot
        if (commitHistory) {
            if (undoStack.isEmpty() || undoStack.last() != snapshot) {
                undoStack.addLast(snapshot)
                while (undoStack.size > MAX_HISTORY_ENTRIES) {
                    undoStack.removeFirst()
                }
            }
            redoStack.clear()
        }
        scheduleRender(snapshot, debounceMs)
    }

    private fun scheduleRender(snapshot: EditorSnapshot, debounceMs: Long) {
        val effective = snapshot.effectiveParameters()
        _uiState.value = _uiState.value.copy(
            manualParameters = snapshot.manualParameters,
            parameters = effective,
            activePresetId = snapshot.activePresetId,
            activePresetName = snapshot.activePresetName,
            presetIntensity = snapshot.presetIntensity,
            canUndo = undoStack.size > 1,
            canRedo = redoStack.isNotEmpty(),
            exportMessage = null,
            exportError = null
        )

        val base = proxySourceBitmap ?: return
        renderJob?.cancel()
        renderJob = viewModelScope.launch {
            if (debounceMs > 0L) delay(debounceMs)
            _uiState.value = _uiState.value.copy(isRendering = true)
            val rendered = renderPreviewSafely(base, effective)
            _uiState.value = _uiState.value.copy(
                previewBitmap = rendered,
                isRendering = false
            )
        }
    }

    private suspend fun renderPreviewSafely(base: Bitmap, effective: EditParameters): Bitmap {
        if (effective == EditParameters()) return base
        return try {
            withContext(Dispatchers.Default) {
                CreativeEffectsEngine.applyOpticalEffectsAndTransform(base, effective)
            }
        } catch (_: OutOfMemoryError) {
            BitmapDecodeCache.trimOnLowMemory()
            try {
                withContext(Dispatchers.Default) {
                    CreativeEffectsEngine.applyOpticalEffectsAndTransform(base, effective)
                }
            } catch (_: OutOfMemoryError) {
                base
            }
        }
    }

    override fun onCleared() {
        super.onCleared()
        renderJob?.cancel()
        loadJob?.cancel()
        proxySourceBitmap = null
    }

    companion object {
        private const val MAX_HISTORY_ENTRIES = 40
    }
}
