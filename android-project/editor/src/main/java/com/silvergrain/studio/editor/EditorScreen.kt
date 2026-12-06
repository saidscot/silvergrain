package com.silvergrain.studio.editor

import android.net.Uri
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Redo
import androidx.compose.material.icons.automirrored.outlined.Undo
import androidx.compose.material.icons.outlined.AddPhotoAlternate
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Compare
import androidx.compose.material.icons.outlined.Crop
import androidx.compose.material.icons.outlined.Flip
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material.icons.outlined.RotateLeft
import androidx.compose.material.icons.outlined.RotateRight
import androidx.compose.material.icons.outlined.SaveAlt
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.silvergrain.studio.core.model.AspectRatioPreset
import com.silvergrain.studio.core.model.EditParameters
import com.silvergrain.studio.export.ExportFormat
import com.silvergrain.studio.filters.UnifiedFilterRegistry
import com.silvergrain.studio.presets.BuiltinPresetCatalog
import kotlin.math.abs
import kotlin.math.roundToInt

private val DarkBg = Color(0xFF0C100E)
private val CanvasBg = Color(0xFF080B09)
private val PanelBg = Color(0xFF141B17)
private val CardBg = Color(0xFF1B241F)
private val BorderCol = Color(0xFF2C3831)
private val AccentSage = Color(0xFF7D9A83)
private val SilverText = Color(0xFFD5DCD6)
private val MutedText = Color(0xFF93A096)
private val PrimaryText = Color(0xFFF1F0E8)

private enum class EditorTab(val label: String, val icon: ImageVector) {
    LIGHT("Light", Icons.Outlined.WbSunny),
    COLOR("Color", Icons.Outlined.Palette),
    DETAIL("Detail", Icons.Outlined.Tune),
    CROP("Geometry", Icons.Outlined.Crop),
    PRESETS("Presets", Icons.Outlined.AutoAwesome)
}

private enum class AdjustmentControl(
    val tab: EditorTab,
    val label: String,
    val min: Float,
    val max: Float,
    val isEv: Boolean = false
) {
    EXPOSURE(EditorTab.LIGHT, "Exposure", -2f, 2f, isEv = true),
    BRIGHTNESS(EditorTab.LIGHT, "Brightness", -100f, 100f),
    CONTRAST(EditorTab.LIGHT, "Contrast", -100f, 100f),
    HIGHLIGHTS(EditorTab.LIGHT, "Highlights", -100f, 100f),
    SHADOWS(EditorTab.LIGHT, "Shadows", -100f, 100f),

    SATURATION(EditorTab.COLOR, "Saturation", -100f, 100f),
    TEMPERATURE(EditorTab.COLOR, "Temp", -100f, 100f),
    TINT(EditorTab.COLOR, "Tint", -100f, 100f),
    VIBRANCE(EditorTab.COLOR, "Vibrance", -100f, 100f),

    SHARPEN(EditorTab.DETAIL, "Sharpen", 0f, 100f),
    CLARITY(EditorTab.DETAIL, "Clarity", 0f, 100f),
    VIGNETTE(EditorTab.DETAIL, "Vignette", -100f, 0f),
    GRAIN(EditorTab.DETAIL, "Grain", 0f, 100f)
}

private fun EditParameters.valueFor(ctrl: AdjustmentControl): Float = when (ctrl) {
    AdjustmentControl.EXPOSURE -> exposureEv
    AdjustmentControl.BRIGHTNESS -> brightness
    AdjustmentControl.CONTRAST -> contrast
    AdjustmentControl.HIGHLIGHTS -> highlights
    AdjustmentControl.SHADOWS -> shadows
    AdjustmentControl.SATURATION -> saturation
    AdjustmentControl.TEMPERATURE -> temperature
    AdjustmentControl.TINT -> tint
    AdjustmentControl.VIBRANCE -> vibrance
    AdjustmentControl.SHARPEN -> sharpness
    AdjustmentControl.CLARITY -> clarity
    AdjustmentControl.VIGNETTE -> vignette
    AdjustmentControl.GRAIN -> filmGrain
}

private fun EditParameters.withValue(ctrl: AdjustmentControl, v: Float): EditParameters = when (ctrl) {
    AdjustmentControl.EXPOSURE -> copy(exposureEv = v)
    AdjustmentControl.BRIGHTNESS -> copy(brightness = v)
    AdjustmentControl.CONTRAST -> copy(contrast = v)
    AdjustmentControl.HIGHLIGHTS -> copy(highlights = v)
    AdjustmentControl.SHADOWS -> copy(shadows = v)
    AdjustmentControl.SATURATION -> copy(saturation = v)
    AdjustmentControl.TEMPERATURE -> copy(temperature = v)
    AdjustmentControl.TINT -> copy(tint = v)
    AdjustmentControl.VIBRANCE -> copy(vibrance = v)
    AdjustmentControl.SHARPEN -> copy(sharpness = v)
    AdjustmentControl.CLARITY -> copy(clarity = v)
    AdjustmentControl.VIGNETTE -> copy(vignette = v)
    AdjustmentControl.GRAIN -> copy(filmGrain = v)
}

private fun formatControlValue(ctrl: AdjustmentControl, v: Float): String {
    return if (ctrl.isEv) {
        val rounded = (v * 100f).roundToInt() / 100f
        if (rounded > 0f) "+${String.format(java.util.Locale.US, "%.2f", rounded)} EV"
        else "${String.format(java.util.Locale.US, "%.2f", rounded)} EV"
    } else {
        val iv = v.roundToInt()
        if (iv > 0) "+$iv" else "$iv"
    }
}

private fun AspectRatioPreset.displayLabel(): String = when (this) {
    AspectRatioPreset.FREE -> "Original"
    AspectRatioPreset.SQUARE -> "1:1"
    AspectRatioPreset.FOUR_THREE -> "4:3"
    AspectRatioPreset.THREE_TWO -> "3:2"
    AspectRatioPreset.SIXTEEN_NINE -> "16:9"
    AspectRatioPreset.FOUR_FIVE -> "4:5"
    AspectRatioPreset.NINE_SIXTEEN -> "9:16"
}

@Composable
fun EditorScreen(
    viewModel: EditorViewModel,
    onImportPhoto: () -> Unit,
    onOpenCamera: () -> Unit,
    onPhotoExported: (Uri) -> Unit = {}
) {
    val context = LocalContext.current
    val state by viewModel.uiState.collectAsState()

    var activeTab by remember { mutableStateOf(EditorTab.LIGHT) }
    var activeControl by remember { mutableStateOf(AdjustmentControl.EXPOSURE) }
    var showOriginal by remember { mutableStateOf(false) }
    var showExportDialog by remember { mutableStateOf(false) }
    var selectedExportFormat by remember { mutableStateOf(ExportFormat.JPEG) }
    var selectedExportQuality by remember { mutableIntStateOf(95) }

    var presetLibraryIsFilters by remember { mutableStateOf(false) }
    var presetSearch by remember { mutableStateOf("") }

    val hasPhoto = state.sourceUri != null && state.originalPreviewBitmap != null

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(DarkBg)
    ) {
        // Top Darkroom Action Toolbar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(PanelBg)
                .border(width = 1.dp, color = BorderCol)
                .padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onImportPhoto) {
                    Icon(
                        imageVector = Icons.Outlined.AddPhotoAlternate,
                        contentDescription = "Import photo",
                        tint = SilverText
                    )
                }
                IconButton(onClick = { viewModel.undo() }, enabled = state.canUndo) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.Undo,
                        contentDescription = "Undo",
                        tint = if (state.canUndo) PrimaryText else MutedText.copy(alpha = 0.35f)
                    )
                }
                IconButton(onClick = { viewModel.redo() }, enabled = state.canRedo) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.Redo,
                        contentDescription = "Redo",
                        tint = if (state.canRedo) PrimaryText else MutedText.copy(alpha = 0.35f)
                    )
                }
                IconButton(
                    onClick = { showOriginal = !showOriginal },
                    enabled = hasPhoto
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Compare,
                        contentDescription = "Before and After Compare",
                        tint = if (showOriginal) AccentSage else if (hasPhoto) SilverText else MutedText.copy(alpha = 0.35f)
                    )
                }
                IconButton(
                    onClick = {
                        showOriginal = false
                        viewModel.resetAll()
                    },
                    enabled = hasPhoto
                ) {
                    Icon(
                        imageVector = Icons.Outlined.RestartAlt,
                        contentDescription = "Reset edits",
                        tint = if (hasPhoto) SilverText else MutedText.copy(alpha = 0.35f)
                    )
                }
            }

            Button(
                onClick = { showExportDialog = true },
                enabled = hasPhoto && !state.isExporting,
                shape = RoundedCornerShape(8.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = AccentSage,
                    contentColor = DarkBg,
                    disabledContainerColor = CardBg,
                    disabledContentColor = MutedText
                )
            ) {
                if (state.isExporting) {
                    CircularProgressIndicator(
                        color = DarkBg,
                        strokeWidth = 2.dp,
                        modifier = Modifier.size(16.dp)
                    )
                } else {
                    Icon(
                        imageVector = Icons.Outlined.SaveAlt,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp)
                    )
                }
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = if (state.isExporting) "Saving" else "Export",
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        if (state.isRendering || state.isExporting) {
            LinearProgressIndicator(
                modifier = Modifier.fillMaxWidth().height(2.dp),
                color = AccentSage,
                trackColor = PanelBg
            )
        }

        // Status Banners (Export success / Load or Export errors)
        val bannerText = state.exportError ?: state.loadError ?: state.exportMessage
        val isErrorBanner = state.exportError != null || state.loadError != null
        if (bannerText != null) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(if (isErrorBanner) Color(0xFF2D1919) else Color(0xFF192B20))
                    .border(1.dp, if (isErrorBanner) Color(0xFF7D3B3B) else AccentSage.copy(alpha = 0.5f))
                    .padding(horizontal = 14.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = bannerText,
                    color = PrimaryText,
                    fontSize = 12.sp,
                    modifier = Modifier.weight(1f)
                )
                IconButton(onClick = { viewModel.dismissMessages() }, modifier = Modifier.size(26.dp)) {
                    Icon(Icons.Outlined.Close, contentDescription = "Dismiss", tint = SilverText, modifier = Modifier.size(16.dp))
                }
            }
        }

        // Primary Image Preview Viewport
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .background(CanvasBg),
            contentAlignment = Alignment.Center
        ) {
            when {
                state.isLoadingPhoto -> {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        CircularProgressIndicator(color = AccentSage)
                        Text("Decoding photograph...", color = MutedText, fontSize = 13.sp)
                    }
                }
                hasPhoto -> {
                    val displayedBitmap = if (showOriginal) {
                        state.originalPreviewBitmap
                    } else {
                        state.previewBitmap ?: state.originalPreviewBitmap
                    }
                    if (displayedBitmap != null) {
                        Image(
                            bitmap = displayedBitmap.asImageBitmap(),
                            contentDescription = "Edited photograph preview",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(10.dp)
                        )
                    }

                    // Subtle Compare / Preset Badge
                    val badgeLabel = when {
                        showOriginal -> "BEFORE · ORIGINAL"
                        state.activePresetName != null -> "${state.activePresetName} · ${state.presetIntensity}%"
                        else -> null
                    }
                    if (badgeLabel != null) {
                        Text(
                            text = badgeLabel,
                            color = PrimaryText,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Medium,
                            letterSpacing = 0.8.sp,
                            modifier = Modifier
                                .align(Alignment.TopStart)
                                .padding(14.dp)
                                .clip(RoundedCornerShape(6.dp))
                                .background(PanelBg.copy(alpha = 0.86f))
                                .border(1.dp, BorderCol, RoundedCornerShape(6.dp))
                                .padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                }
                else -> {
                    // Clean Darkroom Empty State
                    Column(
                        modifier = Modifier.padding(28.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.AddPhotoAlternate,
                            contentDescription = null,
                            tint = AccentSage,
                            modifier = Modifier.size(44.dp)
                        )
                        Text(
                            text = "No Photograph Loaded",
                            color = PrimaryText,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = "Import any JPEG, PNG, or WebP photograph from your device or capture a new frame to begin non-destructive editing.",
                            color = MutedText,
                            fontSize = 13.sp
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Button(
                                onClick = onImportPhoto,
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = AccentSage,
                                    contentColor = DarkBg
                                )
                            ) {
                                Icon(Icons.Outlined.AddPhotoAlternate, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Import Photo", fontWeight = FontWeight.SemiBold)
                            }
                            OutlinedButton(
                                onClick = onOpenCamera,
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = PrimaryText)
                            ) {
                                Icon(Icons.Outlined.CameraAlt, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Camera")
                            }
                        }
                    }
                }
            }
        }

        // Bottom Studio Control Deck
        if (hasPhoto) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(PanelBg)
                    .border(width = 1.dp, color = BorderCol)
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                when (activeTab) {
                    EditorTab.LIGHT, EditorTab.COLOR, EditorTab.DETAIL -> {
                        val tabControls = remember(activeTab) {
                            AdjustmentControl.entries.filter { it.tab == activeTab }
                        }
                        if (activeControl.tab != activeTab) {
                            activeControl = tabControls.first()
                        }
                        val currentVal = state.manualParameters.valueFor(activeControl)

                        // Active slider header + precision slider
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = activeControl.label,
                                color = PrimaryText,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Medium
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(
                                    text = formatControlValue(activeControl, currentVal),
                                    color = if (abs(currentVal) > 0.01f) AccentSage else MutedText,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                                if (abs(currentVal) > 0.01f) {
                                    Text(
                                        text = "Reset",
                                        color = SilverText,
                                        fontSize = 11.sp,
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(4.dp))
                                            .background(CardBg)
                                            .clickable {
                                                viewModel.updateManualParameters(
                                                    state.manualParameters.withValue(activeControl, 0f),
                                                    commitHistory = true
                                                )
                                            }
                                            .padding(horizontal = 7.dp, vertical = 2.dp)
                                    )
                                }
                            }
                        }

                        Slider(
                            value = currentVal.coerceIn(activeControl.min, activeControl.max),
                            valueRange = activeControl.min..activeControl.max,
                            onValueChange = { nextVal ->
                                showOriginal = false
                                viewModel.updateManualParameters(
                                    state.manualParameters.withValue(activeControl, nextVal),
                                    commitHistory = false
                                )
                            },
                            onValueChangeFinished = {
                                viewModel.updateManualParameters(
                                    state.manualParameters,
                                    commitHistory = true
                                )
                            },
                            colors = SliderDefaults.colors(
                                thumbColor = AccentSage,
                                activeTrackColor = AccentSage,
                                inactiveTrackColor = BorderCol
                            )
                        )

                        // Parameter selector strip within category
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(tabControls, key = { it.name }) { ctrl ->
                                val ctrlVal = state.manualParameters.valueFor(ctrl)
                                val modified = abs(ctrlVal) > 0.01f
                                FilterChip(
                                    selected = activeControl == ctrl,
                                    onClick = { activeControl = ctrl },
                                    colors = FilterChipDefaults.filterChipColors(
                                        containerColor = CardBg,
                                        labelColor = SilverText,
                                        selectedContainerColor = AccentSage,
                                        selectedLabelColor = DarkBg
                                    ),
                                    label = {
                                        Text(
                                            text = if (modified) "${ctrl.label} ·" else ctrl.label,
                                            fontSize = 12.sp
                                        )
                                    }
                                )
                            }
                        }
                    }

                    EditorTab.CROP -> {
                        // Rotate & Flip controls
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            GeometryActionButton(
                                icon = Icons.Outlined.RotateLeft,
                                label = "-90°",
                                active = false,
                                modifier = Modifier.weight(1f),
                                onClick = {
                                    showOriginal = false
                                    viewModel.rotateCounterClockwise()
                                }
                            )
                            GeometryActionButton(
                                icon = Icons.Outlined.RotateRight,
                                label = "+90°",
                                active = false,
                                modifier = Modifier.weight(1f),
                                onClick = {
                                    showOriginal = false
                                    viewModel.rotateClockwise()
                                }
                            )
                            GeometryActionButton(
                                icon = Icons.Outlined.Flip,
                                label = "Flip H",
                                active = state.manualParameters.flipH,
                                modifier = Modifier.weight(1f),
                                onClick = {
                                    showOriginal = false
                                    viewModel.toggleFlipHorizontal()
                                }
                            )
                            GeometryActionButton(
                                icon = Icons.Outlined.Flip,
                                label = "Flip V",
                                active = state.manualParameters.flipV,
                                modifier = Modifier.weight(1f),
                                onClick = {
                                    showOriginal = false
                                    viewModel.toggleFlipVertical()
                                }
                            )
                        }

                        // Aspect-Ratio Crop selector
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(AspectRatioPreset.entries, key = { it.name }) { ratio ->
                                FilterChip(
                                    selected = state.manualParameters.aspectPreset == ratio,
                                    onClick = {
                                        showOriginal = false
                                        viewModel.setAspectRatio(ratio)
                                    },
                                    colors = FilterChipDefaults.filterChipColors(
                                        containerColor = CardBg,
                                        labelColor = SilverText,
                                        selectedContainerColor = AccentSage,
                                        selectedLabelColor = DarkBg
                                    ),
                                    label = { Text(ratio.displayLabel(), fontSize = 12.sp) }
                                )
                            }
                        }
                    }

                    EditorTab.PRESETS -> {
                        // Intensity slider when a preset is active
                        if (state.activePresetId != null) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Text("Intensity", color = SilverText, fontSize = 12.sp)
                                Slider(
                                    value = state.presetIntensity.toFloat(),
                                    valueRange = 0f..100f,
                                    modifier = Modifier.weight(1f),
                                    onValueChange = { next ->
                                        showOriginal = false
                                        viewModel.updatePresetIntensity(next.roundToInt(), commitHistory = false)
                                    },
                                    onValueChangeFinished = {
                                        viewModel.updatePresetIntensity(state.presetIntensity, commitHistory = true)
                                    },
                                    colors = SliderDefaults.colors(
                                        thumbColor = AccentSage,
                                        activeTrackColor = AccentSage,
                                        inactiveTrackColor = BorderCol
                                    )
                                )
                                Text(
                                    "${state.presetIntensity}%",
                                    color = AccentSage,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                        }

                        // Switch between 48 Curated Studio Presets and 500 Unified Filters + Search
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            FilterChip(
                                selected = !presetLibraryIsFilters,
                                onClick = { presetLibraryIsFilters = false },
                                colors = FilterChipDefaults.filterChipColors(
                                    containerColor = CardBg,
                                    selectedContainerColor = AccentSage,
                                    selectedLabelColor = DarkBg
                                ),
                                label = { Text("Presets (${BuiltinPresetCatalog.presets.size})", fontSize = 11.sp) }
                            )
                            FilterChip(
                                selected = presetLibraryIsFilters,
                                onClick = { presetLibraryIsFilters = true },
                                colors = FilterChipDefaults.filterChipColors(
                                    containerColor = CardBg,
                                    selectedContainerColor = AccentSage,
                                    selectedLabelColor = DarkBg
                                ),
                                label = { Text("Filters (${UnifiedFilterRegistry.allFilters.size})", fontSize = 11.sp) }
                            )
                            OutlinedTextField(
                                value = presetSearch,
                                onValueChange = { presetSearch = it },
                                singleLine = true,
                                modifier = Modifier.weight(1f),
                                placeholder = { Text("Search...", color = MutedText, fontSize = 12.sp) },
                                leadingIcon = {
                                    Icon(Icons.Outlined.Search, contentDescription = null, tint = MutedText, modifier = Modifier.size(16.dp))
                                },
                                shape = RoundedCornerShape(8.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = AccentSage,
                                    unfocusedBorderColor = BorderCol,
                                    focusedTextColor = PrimaryText,
                                    unfocusedTextColor = PrimaryText,
                                    focusedContainerColor = DarkBg,
                                    unfocusedContainerColor = DarkBg
                                )
                            )
                        }

                        // Functional Preset / Filter Strip
                        val query = presetSearch.trim()
                        if (!presetLibraryIsFilters) {
                            val itemsList = remember(query) {
                                if (query.isEmpty()) BuiltinPresetCatalog.presets
                                else BuiltinPresetCatalog.presets.filter {
                                    it.name.contains(query, ignoreCase = true) ||
                                        it.collection.title.contains(query, ignoreCase = true) ||
                                        it.description.contains(query, ignoreCase = true)
                                }
                            }
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                item(key = "preset_none") {
                                    PresetTile(
                                        title = "Original",
                                        subtitle = "No Preset",
                                        selected = state.activePresetId == null,
                                        onClick = {
                                            showOriginal = false
                                            viewModel.clearPreset()
                                        }
                                    )
                                }
                                items(itemsList, key = { it.id }) { preset ->
                                    PresetTile(
                                        title = preset.name,
                                        subtitle = preset.collection.title,
                                        selected = state.activePresetId == preset.id,
                                        onClick = {
                                            showOriginal = false
                                            viewModel.applyPreset(preset.id, preset.name, preset.parameters)
                                        }
                                    )
                                }
                            }
                        } else {
                            val filterList = remember(query) {
                                UnifiedFilterRegistry.searchAndSort(query = query)
                            }
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                item(key = "filter_none") {
                                    PresetTile(
                                        title = "Original",
                                        subtitle = "Neutral",
                                        selected = state.activePresetId == null,
                                        onClick = {
                                            showOriginal = false
                                            viewModel.clearPreset()
                                        }
                                    )
                                }
                                items(filterList, key = { it.id }) { filter ->
                                    PresetTile(
                                        title = filter.name,
                                        subtitle = filter.category.displayName,
                                        selected = state.activePresetId == filter.id,
                                        onClick = {
                                            showOriginal = false
                                            viewModel.applyPreset(filter.id, filter.name, filter.parameters)
                                        }
                                    )
                                }
                            }
                        }
                    }
                }

                // Category Navigation Row
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 2.dp),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    EditorTab.entries.forEach { tab ->
                        val selected = activeTab == tab
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (selected) CardBg else Color.Transparent)
                                .clickable {
                                    activeTab = tab
                                    AdjustmentControl.entries.firstOrNull { it.tab == tab }?.let {
                                        activeControl = it
                                    }
                                }
                                .padding(vertical = 7.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(3.dp)
                        ) {
                            Icon(
                                imageVector = tab.icon,
                                contentDescription = tab.label,
                                tint = if (selected) AccentSage else MutedText,
                                modifier = Modifier.size(19.dp)
                            )
                            Text(
                                text = tab.label,
                                color = if (selected) PrimaryText else MutedText,
                                fontSize = 11.sp,
                                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                maxLines = 1
                            )
                        }
                    }
                }
            }
        }
    }

    // Export Options Dialog
    if (showExportDialog) {
        AlertDialog(
            onDismissRequest = { showExportDialog = false },
            containerColor = PanelBg,
            titleContentColor = PrimaryText,
            textContentColor = SilverText,
            title = { Text("Export Photograph", fontWeight = FontWeight.SemiBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(
                        "Exports at full quality to Pictures/Silvergrain/Exports without modifying your original image.",
                        color = MutedText,
                        fontSize = 12.sp
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        ExportFormat.entries.forEach { fmt ->
                            FilterChip(
                                selected = selectedExportFormat == fmt,
                                onClick = { selectedExportFormat = fmt },
                                colors = FilterChipDefaults.filterChipColors(
                                    containerColor = CardBg,
                                    selectedContainerColor = AccentSage,
                                    selectedLabelColor = DarkBg
                                ),
                                label = { Text(fmt.label, fontSize = 12.sp) }
                            )
                        }
                    }
                    if (selectedExportFormat != ExportFormat.PNG) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text("Compression Quality", fontSize = 12.sp, color = SilverText)
                                Text("$selectedExportQuality%", fontSize = 12.sp, color = AccentSage, fontWeight = FontWeight.SemiBold)
                            }
                            Slider(
                                value = selectedExportQuality.toFloat(),
                                valueRange = 60f..100f,
                                onValueChange = { selectedExportQuality = it.roundToInt() },
                                colors = SliderDefaults.colors(
                                    thumbColor = AccentSage,
                                    activeTrackColor = AccentSage,
                                    inactiveTrackColor = BorderCol
                                )
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        showExportDialog = false
                        viewModel.exportPhoto(
                            context = context,
                            format = selectedExportFormat,
                            quality = selectedExportQuality,
                            onExportSuccess = onPhotoExported
                        )
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = AccentSage,
                        contentColor = DarkBg
                    )
                ) {
                    Text("Save to Gallery", fontWeight = FontWeight.SemiBold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showExportDialog = false }) {
                    Text("Cancel", color = SilverText)
                }
            }
        )
    }
}

@Composable
private fun GeometryActionButton(
    icon: ImageVector,
    label: String,
    active: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(if (active) AccentSage else CardBg)
            .border(1.dp, if (active) AccentSage else BorderCol, RoundedCornerShape(8.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = if (active) DarkBg else PrimaryText,
            modifier = Modifier.size(18.dp)
        )
        Text(
            text = label,
            color = if (active) DarkBg else SilverText,
            fontSize = 11.sp,
            fontWeight = FontWeight.Medium
        )
    }
}

@Composable
private fun PresetTile(
    title: String,
    subtitle: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .width(126.dp)
            .clip(RoundedCornerShape(9.dp))
            .background(if (selected) Color(0xFF1F2F25) else CardBg)
            .border(
                width = if (selected) 1.5.dp else 1.dp,
                color = if (selected) AccentSage else BorderCol,
                shape = RoundedCornerShape(9.dp)
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 9.dp),
        verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = title,
                color = PrimaryText,
                fontSize = 12.sp,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            if (selected) {
                Icon(
                    imageVector = Icons.Outlined.Check,
                    contentDescription = "Selected",
                    tint = AccentSage,
                    modifier = Modifier.size(14.dp)
                )
            }
        }
        Text(
            text = subtitle,
            color = MutedText,
            fontSize = 10.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}
