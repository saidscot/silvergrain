package com.silvergrain.studio.editor

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.effects.CreativeEffectsEngine
import com.silvergrain.studio.export.ExportFormat
import com.silvergrain.studio.export.LocalImageExporter
import com.silvergrain.studio.imageprocessing.LocalBitmapEngine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class EditorUiState(
    val sourceUri: Uri? = null,
    val previewBitmap: Bitmap? = null,
    val parameters: EditParameters = EditParameters(),
    val canUndo: Boolean = false,
    val canRedo: Boolean = false,
    val isExporting: Boolean = false,
    val exportResultUri: Uri? = null
)

class EditorViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(EditorUiState())
    val uiState: StateFlow<EditorUiState> = _uiState.asStateFlow()

    private val undoStack = mutableListOf<EditParameters>()
    private val redoStack = mutableListOf<EditParameters>()
    private var proxySourceBitmap: Bitmap? = null

    fun loadPhoto(context: Context, uri: Uri) {
        viewModelScope.launch {
            val sampled = LocalBitmapEngine.decodeSampledBitmap(context.contentResolver, uri, 1280)
            proxySourceBitmap = sampled
            undoStack.clear()
            redoStack.clear()
            undoStack += EditParameters()
            _uiState.value = EditorUiState(
                sourceUri = uri,
                previewBitmap = sampled,
                parameters = EditParameters()
            )
        }
    }

    fun updateParameters(next: EditParameters, commitHistory: Boolean = false) {
        if (commitHistory) {
            undoStack += next
            redoStack.clear()
        }
        val base = proxySourceBitmap
        val rendered = if (base != null) {
            CreativeEffectsEngine.applyOpticalEffectsAndTransform(base, next)
        } else null

        _uiState.value = _uiState.value.copy(
            parameters = next,
            previewBitmap = rendered,
            canUndo = undoStack.size > 1,
            canRedo = redoStack.isNotEmpty()
        )
    }

    fun undo() {
        if (undoStack.size <= 1) return
        val popped = undoStack.removeAt(undoStack.lastIndex)
        redoStack += popped
        val prev = undoStack.last()
        updateParameters(prev, commitHistory = false)
    }

    fun redo() {
        if (redoStack.isEmpty()) return
        val next = redoStack.removeAt(redoStack.lastIndex)
        undoStack += next
        updateParameters(next, commitHistory = false)
    }

    fun exportPhoto(context: Context, format: ExportFormat, quality: Int) {
        val uri = _uiState.value.sourceUri ?: return
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isExporting = true)
            val saved = LocalImageExporter(context).exportToMediaStore(
                sourceUri = uri,
                params = _uiState.value.parameters,
                format = format,
                jpegQuality = quality
            )
            _uiState.value = _uiState.value.copy(isExporting = false, exportResultUri = saved)
        }
    }
}
