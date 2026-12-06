package com.silvergrain.studio

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AddPhotoAlternate
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.PhotoLibrary
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.ViewModelProvider
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.silvergrain.studio.camera.CameraScreen
import com.silvergrain.studio.core.model.StudioPhotoRecord
import com.silvergrain.studio.core.performance.PerformanceProfileManager
import com.silvergrain.studio.core.performance.ThermalPerformanceGuard
import com.silvergrain.studio.editor.EditorScreen
import com.silvergrain.studio.editor.EditorViewModel
import com.silvergrain.studio.filters.FilterCategory
import com.silvergrain.studio.filters.UnifiedFilterRegistry
import com.silvergrain.studio.gallery.MediaStoreGalleryRepository
import com.silvergrain.studio.imageprocessing.BitmapDecodeCache
import com.silvergrain.studio.imageprocessing.LocalBitmapEngine
import com.silvergrain.studio.presets.BuiltinPresetCatalog
import com.silvergrain.studio.presets.PresetCollection
import com.silvergrain.studio.ui.SilvergrainBrandHeader
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/**
 * Silvergrain Studio Darkroom Palette:
 * Primary Background #0E1310 | Secondary #151D18 | Surface #1B2520
 * Primary Accent #7D9A83 | Secondary Accent #536D5C | Silver Highlight #C9D3CB
 * Main Text #F1F0E8 | Secondary Text #98A59B | Borders #2C3831
 */
private val NatureDarkColors = darkColorScheme(
    primary = Color(0xFF7D9A83),
    onPrimary = Color(0xFF0E1310),
    secondary = Color(0xFF536D5C),
    onSecondary = Color(0xFFF1F0E8),
    tertiary = Color(0xFFC9D3CB),
    background = Color(0xFF0E1310),
    surface = Color(0xFF151D18),
    surfaceVariant = Color(0xFF1B2520),
    onBackground = Color(0xFFF1F0E8),
    onSurface = Color(0xFFF1F0E8),
    onSurfaceVariant = Color(0xFF98A59B),
    outline = Color(0xFF2C3831)
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val editorViewModel = ViewModelProvider(this)[EditorViewModel::class.java]
        setContent {
            MaterialTheme(colorScheme = NatureDarkColors) {
                Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    SilvergrainRootNav(editorViewModel = editorViewModel)
                }
            }
        }
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= TRIM_MEMORY_RUNNING_LOW) {
            BitmapDecodeCache.trimOnLowMemory()
        }
    }
}

@Composable
private fun SilvergrainRootNav(editorViewModel: EditorViewModel) {
    val navController = rememberNavController()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }

    val navBackStack by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStack?.destination?.route ?: "home"

    val baseTier = remember(context) { PerformanceProfileManager.detectRecommendedTier(context) }
    val thermalGuard = remember(context) { ThermalPerformanceGuard(context) }
    val thermalLevel by thermalGuard.thermalLevel.collectAsState()
    val effectiveProfile = remember(baseTier, thermalLevel) {
        PerformanceProfileManager.applyThermalAdaptation(
            PerformanceProfileManager.specFor(baseTier),
            thermalLevel
        )
    }

    DisposableEffect(thermalGuard) {
        thermalGuard.startMonitoring()
        onDispose { thermalGuard.stopMonitoring() }
    }

    var hasCameraPerm by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val mediaReadPermission = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            Manifest.permission.READ_MEDIA_IMAGES
        } else {
            Manifest.permission.READ_EXTERNAL_STORAGE
        }
    }
    var hasGalleryPerm by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, mediaReadPermission) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val cameraPermLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPerm = granted
        if (!granted) {
            scope.launch {
                snackbarHostState.showSnackbar("Camera permission denied. Grant access in settings to use the camera.")
            }
        }
    }

    val galleryPermLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasGalleryPerm = granted
    }

    // Track photos captured, imported, or exported in this session so they are always visible without broad permissions
    var recentSessionUris by remember { mutableStateOf<List<Uri>>(emptyList()) }

    fun recordSessionUri(uri: Uri) {
        recentSessionUris = (listOf(uri) + recentSessionUris.filterNot { it == uri }).take(60)
    }

    fun openUriInEditor(uri: Uri, filterId: String? = null, filterIntensity: Int = 100) {
        recordSessionUri(uri)
        editorViewModel.loadPhoto(
            context = context,
            uri = uri,
            maxPreviewEdge = effectiveProfile.editorProxyMaxEdge,
            initialFilterId = filterId,
            initialFilterIntensity = filterIntensity
        )
        navController.navigate("editor") { launchSingleTop = true }
    }

    // Android System Photo Picker (temporary read permission granted automatically; persistable if backed by SAF)
    val photoPickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            try {
                context.contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: SecurityException) {
                // System Photo Picker grants temporary session read access without persistable flags.
            } catch (_: UnsupportedOperationException) {
                // Provider does not support persistable permissions.
            }
            openUriInEditor(uri)
        } else {
            scope.launch { snackbarHostState.showSnackbar("Photo selection cancelled.") }
        }
    }

    // Document picker fallback & explicit File Manager picker (supports persistable URI read access)
    val documentFallbackLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            try {
                context.contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: SecurityException) {
                // Some providers issue non-persistable session grants; read access still holds for this session.
            } catch (_: UnsupportedOperationException) {
                // Provider does not support persistable permissions.
            }
            openUriInEditor(uri)
        } else {
            scope.launch { snackbarHostState.showSnackbar("Photo selection cancelled.") }
        }
    }

    fun launchFileManagerImport() {
        try {
            documentFallbackLauncher.launch(arrayOf("image/*"))
        } catch (t: Throwable) {
            scope.launch {
                snackbarHostState.showSnackbar(
                    t.localizedMessage ?: "Unable to open the system file manager."
                )
            }
        }
    }

    fun launchSystemPhotoImport() {
        try {
            if (ActivityResultContracts.PickVisualMedia.isPhotoPickerAvailable(context)) {
                photoPickerLauncher.launch(
                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                )
            } else {
                documentFallbackLauncher.launch(arrayOf("image/*"))
            }
        } catch (_: Throwable) {
            launchFileManagerImport()
        }
    }

    val destinations = remember {
        listOf(
            Triple("home", "Home", Icons.Outlined.Home),
            Triple("camera", "Camera", Icons.Outlined.CameraAlt),
            Triple("editor", "Editor", Icons.Outlined.Tune),
            Triple("presets", "Presets", Icons.Outlined.Layers),
            Triple("gallery", "Gallery", Icons.Outlined.PhotoLibrary)
        )
    }

    Scaffold(
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        bottomBar = {
            NavigationBar(containerColor = Color(0xFF141B17)) {
                destinations.forEach { (route, label, icon) ->
                    NavigationBarItem(
                        selected = currentRoute == route,
                        onClick = { navController.navigate(route) { launchSingleTop = true } },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Color(0xFF0E1310),
                            selectedTextColor = Color(0xFFF1F0E8),
                            indicatorColor = Color(0xFF7D9A83),
                            unselectedIconColor = Color(0xFF98A59B),
                            unselectedTextColor = Color(0xFF98A59B)
                        ),
                        icon = { Icon(icon, contentDescription = label) },
                        label = { Text(label, fontSize = 11.sp) }
                    )
                }
            }
        }
    ) { padding ->
        NavHost(
            navController = navController,
            startDestination = "home",
            modifier = Modifier.padding(padding)
        ) {
            composable("home") {
                NatureHomeScreen(
                    profileLabel = effectiveProfile.tier.name,
                    onImportPhoto = { launchSystemPhotoImport() },
                    onOpenCamera = { navController.navigate("camera") { launchSingleTop = true } },
                    onOpenPresets = { navController.navigate("presets") { launchSingleTop = true } }
                )
            }

            composable("camera") {
                if (hasCameraPerm) {
                    CameraScreen(
                        performanceProfile = effectiveProfile,
                        latestThumbnailUri = recentSessionUris.firstOrNull(),
                        onPhotoCaptured = { savedUri -> recordSessionUri(savedUri) },
                        onEditCapturedPhoto = { savedUri, filterId, intensity ->
                            openUriInEditor(savedUri, filterId, intensity)
                        },
                        onNavigateToGallery = { navController.navigate("gallery") { launchSingleTop = true } }
                    )
                } else {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(Color(0xFF0E1310))
                            .padding(24.dp),
                        verticalArrangement = Arrangement.Center,
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        SilvergrainBrandHeader(subtitle = "Camera Access")
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "Grant camera permission to capture photographs and preview live optical filters.",
                            color = Color(0xFF98A59B),
                            fontSize = 14.sp
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(
                            onClick = { cameraPermLauncher.launch(Manifest.permission.CAMERA) },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color(0xFF7D9A83),
                                contentColor = Color(0xFF0E1310)
                            )
                        ) {
                            Text("Grant Camera Permission", fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            composable("editor") {
                EditorScreen(
                    viewModel = editorViewModel,
                    onImportPhoto = { launchSystemPhotoImport() },
                    onOpenCamera = { navController.navigate("camera") { launchSingleTop = true } },
                    onPhotoExported = { exportedUri -> recordSessionUri(exportedUri) }
                )
            }

            composable("presets") {
                PresetsLibraryScreen(
                    editorViewModel = editorViewModel,
                    onImportPhoto = { launchSystemPhotoImport() },
                    onOpenEditor = { navController.navigate("editor") { launchSingleTop = true } }
                )
            }

            composable("gallery") {
                GalleryHubScreen(
                    sessionUris = recentSessionUris,
                    hasDeviceLibraryPerm = hasGalleryPerm,
                    onImportPhoto = { launchSystemPhotoImport() },
                    onImportFromFiles = { launchFileManagerImport() },
                    onRequestDeviceLibraryPerm = { galleryPermLauncher.launch(mediaReadPermission) },
                    onSelectPhoto = { uri -> openUriInEditor(uri) }
                )
            }
        }
    }
}

@Composable
private fun NatureHomeScreen(
    profileLabel: String,
    onImportPhoto: () -> Unit,
    onOpenCamera: () -> Unit,
    onOpenPresets: () -> Unit
) {
    val context = LocalContext.current
    val density = LocalDensity.current
    val screenWidthPx = with(density) { LocalConfiguration.current.screenWidthDp.dp.roundToPx() }
        .coerceAtMost(1200)

    val heroImageBitmap = remember(screenWidthPx) {
        BitmapDecodeCache.decodeSampledDrawable(
            resources = context.resources,
            resId = R.drawable.hero_forest_sunlight,
            reqWidth = screenWidthPx,
            reqHeight = (screenWidthPx * 3) / 4
        )?.asImageBitmap()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0E1310))
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        SilvergrainBrandHeader(
            subtitle = "Non-destructive darkroom · ${BuiltinPresetCatalog.presets.size} presets & ${UnifiedFilterRegistry.allFilters.size} filters · $profileLabel"
        )

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(4f / 3f)
                .clip(RoundedCornerShape(14.dp))
                .border(1.dp, Color(0xFF2C3831), RoundedCornerShape(14.dp))
                .background(Color(0xFF151D18))
        ) {
            if (heroImageBitmap != null) {
                Image(
                    bitmap = heroImageBitmap,
                    contentDescription = "Sunlit emerald forest photography",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
        }

        Button(
            onClick = onImportPhoto,
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
            shape = RoundedCornerShape(10.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF7D9A83),
                contentColor = Color(0xFF0E1310)
            )
        ) {
            Icon(Icons.Outlined.AddPhotoAlternate, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Text("Import Photo to Edit", fontWeight = FontWeight.SemiBold)
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            OutlinedButton(
                onClick = onOpenCamera,
                modifier = Modifier
                    .weight(1f)
                    .height(46.dp),
                shape = RoundedCornerShape(10.dp)
            ) {
                Icon(Icons.Outlined.CameraAlt, contentDescription = null, tint = Color(0xFFF1F0E8), modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Camera", color = Color(0xFFF1F0E8))
            }
            OutlinedButton(
                onClick = onOpenPresets,
                modifier = Modifier
                    .weight(1f)
                    .height(46.dp),
                shape = RoundedCornerShape(10.dp)
            ) {
                Icon(Icons.Outlined.Layers, contentDescription = null, tint = Color(0xFFF1F0E8), modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Presets", color = Color(0xFFF1F0E8))
            }
        }
    }
}

@Composable
private fun PresetsLibraryScreen(
    editorViewModel: EditorViewModel,
    onImportPhoto: () -> Unit,
    onOpenEditor: () -> Unit
) {
    val state by editorViewModel.uiState.collectAsState()
    var showAllFilters by remember { mutableStateOf(false) }
    var selectedCollection by remember { mutableStateOf<PresetCollection?>(null) }
    var selectedFilterCategory by remember { mutableStateOf<FilterCategory?>(null) }
    var query by remember { mutableStateOf("") }

    val hasPhoto = state.sourceUri != null && state.originalPreviewBitmap != null

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0E1310))
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            SilvergrainBrandHeader(subtitle = "Presets & Optical Filters")
            if (hasPhoto) {
                Button(
                    onClick = onOpenEditor,
                    shape = RoundedCornerShape(8.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF7D9A83),
                        contentColor = Color(0xFF0E1310)
                    )
                ) {
                    Text("Edit", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        // Live Preview Card (shows actual photo updating immediately when tapping any preset!)
        if (hasPhoto) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color(0xFF151D18))
                    .border(1.dp, Color(0xFF2C3831), RoundedCornerShape(12.dp))
                    .padding(10.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                val bmp = state.previewBitmap ?: state.originalPreviewBitmap
                if (bmp != null) {
                    Image(
                        bitmap = bmp.asImageBitmap(),
                        contentDescription = "Active preset preview",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(84.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .border(1.dp, Color(0xFF2C3831), RoundedCornerShape(8.dp))
                    )
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = state.activePresetName ?: "Original (No Preset)",
                            color = Color(0xFFF1F0E8),
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        if (state.activePresetId != null) {
                            TextButton(onClick = { editorViewModel.clearPreset() }) {
                                Text("Reset", color = Color(0xFFC9D3CB), fontSize = 12.sp)
                            }
                        }
                    }
                    if (state.activePresetId != null) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Slider(
                                value = state.presetIntensity.toFloat(),
                                valueRange = 0f..100f,
                                modifier = Modifier.weight(1f),
                                onValueChange = {
                                    editorViewModel.updatePresetIntensity(it.roundToInt(), commitHistory = false)
                                },
                                onValueChangeFinished = {
                                    editorViewModel.updatePresetIntensity(state.presetIntensity, commitHistory = true)
                                },
                                colors = SliderDefaults.colors(
                                    thumbColor = Color(0xFF7D9A83),
                                    activeTrackColor = Color(0xFF7D9A83),
                                    inactiveTrackColor = Color(0xFF2C3831)
                                )
                            )
                            Text("${state.presetIntensity}%", color = Color(0xFF7D9A83), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    } else {
                        Text(
                            text = "Tap any preset below to apply it live to your photograph.",
                            color = Color(0xFF98A59B),
                            fontSize = 12.sp
                        )
                    }
                }
            }
        } else {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0xFF151D18))
                    .border(1.dp, Color(0xFF2C3831), RoundedCornerShape(10.dp))
                    .padding(12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (state.activePresetName != null) {
                        "Selected: ${state.activePresetName}. Import a photo to preview & edit."
                    } else {
                        "Import a photo to preview presets live."
                    },
                    color = Color(0xFFC9D3CB),
                    fontSize = 12.sp,
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Button(
                    onClick = onImportPhoto,
                    shape = RoundedCornerShape(8.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF7D9A83),
                        contentColor = Color(0xFF0E1310)
                    )
                ) {
                    Text("Import", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        // Toggle Studio Presets vs All 500 Filters
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = !showAllFilters,
                onClick = { showAllFilters = false },
                colors = FilterChipDefaults.filterChipColors(
                    containerColor = Color(0xFF151D18),
                    selectedContainerColor = Color(0xFF7D9A83),
                    selectedLabelColor = Color(0xFF0E1310)
                ),
                label = { Text("Studio Presets (${BuiltinPresetCatalog.presets.size})", fontSize = 12.sp) }
            )
            FilterChip(
                selected = showAllFilters,
                onClick = { showAllFilters = true },
                colors = FilterChipDefaults.filterChipColors(
                    containerColor = Color(0xFF151D18),
                    selectedContainerColor = Color(0xFF7D9A83),
                    selectedLabelColor = Color(0xFF0E1310)
                ),
                label = { Text("Optical Filters (${UnifiedFilterRegistry.allFilters.size})", fontSize = 12.sp) }
            )
        }

        // Search input
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Search presets and 500+ filters...", color = Color(0xFF98A59B), fontSize = 13.sp) },
            leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null, tint = Color(0xFF98A59B)) },
            trailingIcon = {
                if (query.isNotEmpty()) {
                    IconButton(onClick = { query = "" }) {
                        Icon(Icons.Outlined.Close, contentDescription = "Clear search", tint = Color(0xFF98A59B))
                    }
                }
            },
            shape = RoundedCornerShape(10.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = Color(0xFF7D9A83),
                unfocusedBorderColor = Color(0xFF2C3831),
                focusedTextColor = Color(0xFFF1F0E8),
                unfocusedTextColor = Color(0xFFF1F0E8),
                focusedContainerColor = Color(0xFF151D18),
                unfocusedContainerColor = Color(0xFF151D18)
            )
        )

        if (!showAllFilters) {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                item(key = "col_all") {
                    FilterChip(
                        selected = selectedCollection == null,
                        onClick = { selectedCollection = null },
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = Color(0xFF151D18),
                            selectedContainerColor = Color(0xFF7D9A83),
                            selectedLabelColor = Color(0xFF0E1310)
                        ),
                        label = { Text("All", fontSize = 11.sp) }
                    )
                }
                items(PresetCollection.entries, key = { it.name }) { col ->
                    FilterChip(
                        selected = selectedCollection == col,
                        onClick = { selectedCollection = col },
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = Color(0xFF151D18),
                            selectedContainerColor = Color(0xFF7D9A83),
                            selectedLabelColor = Color(0xFF0E1310)
                        ),
                        label = { Text(col.title, fontSize = 11.sp) }
                    )
                }
            }

            val filteredPresets = remember(selectedCollection, query) {
                val q = query.trim()
                BuiltinPresetCatalog.presets.filter { preset ->
                    (selectedCollection == null || preset.collection == selectedCollection) &&
                        (q.isEmpty() ||
                            preset.name.contains(q, ignoreCase = true) ||
                            preset.collection.title.contains(q, ignoreCase = true) ||
                            preset.description.contains(q, ignoreCase = true))
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(filteredPresets, key = { it.id }) { preset ->
                    val selected = state.activePresetId == preset.id
                    PresetListRow(
                        name = preset.name,
                        category = preset.collection.title,
                        description = preset.description,
                        selected = selected,
                        onClick = {
                            editorViewModel.applyPreset(preset.id, preset.name, preset.parameters)
                        }
                    )
                }
            }
        } else {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                item(key = "fcat_all") {
                    FilterChip(
                        selected = selectedFilterCategory == null,
                        onClick = { selectedFilterCategory = null },
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = Color(0xFF151D18),
                            selectedContainerColor = Color(0xFF7D9A83),
                            selectedLabelColor = Color(0xFF0E1310)
                        ),
                        label = { Text("All", fontSize = 11.sp) }
                    )
                }
                items(FilterCategory.entries, key = { it.id }) { cat ->
                    FilterChip(
                        selected = selectedFilterCategory == cat,
                        onClick = { selectedFilterCategory = cat },
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = Color(0xFF151D18),
                            selectedContainerColor = Color(0xFF7D9A83),
                            selectedLabelColor = Color(0xFF0E1310)
                        ),
                        label = { Text(cat.displayName, fontSize = 11.sp) }
                    )
                }
            }

            val filteredOptical = remember(selectedFilterCategory, query) {
                UnifiedFilterRegistry.searchAndSort(
                    query = query,
                    category = selectedFilterCategory
                )
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(filteredOptical, key = { it.id }) { filter ->
                    val selected = state.activePresetId == filter.id
                    PresetListRow(
                        name = filter.name,
                        category = filter.category.displayName,
                        description = filter.description,
                        selected = selected,
                        onClick = {
                            editorViewModel.applyPreset(filter.id, filter.name, filter.parameters)
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun PresetListRow(
    name: String,
    category: String,
    description: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(if (selected) Color(0xFF1E2D24) else Color(0xFF151D18))
            .border(
                width = if (selected) 1.5.dp else 1.dp,
                color = if (selected) Color(0xFF7D9A83) else Color(0xFF2C3831),
                shape = RoundedCornerShape(10.dp)
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = name,
                color = Color(0xFFF1F0E8),
                fontSize = 14.sp,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
            )
            Text(
                text = if (description.isNotBlank()) "$category · $description" else category,
                color = Color(0xFF98A59B),
                fontSize = 12.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        if (selected) {
            Icon(
                imageVector = Icons.Outlined.Check,
                contentDescription = "Active preset",
                tint = Color(0xFF7D9A83),
                modifier = Modifier.size(18.dp)
            )
        }
    }
}

@Composable
private fun GalleryHubScreen(
    sessionUris: List<Uri>,
    hasDeviceLibraryPerm: Boolean,
    onImportPhoto: () -> Unit,
    onImportFromFiles: () -> Unit,
    onRequestDeviceLibraryPerm: () -> Unit,
    onSelectPhoto: (Uri) -> Unit
) {
    val context = LocalContext.current
    var devicePhotos by remember { mutableStateOf<List<StudioPhotoRecord>>(emptyList()) }

    LaunchedEffect(hasDeviceLibraryPerm, sessionUris.size) {
        if (hasDeviceLibraryPerm) {
            devicePhotos = runCatching {
                MediaStoreGalleryRepository(context.contentResolver).queryDevicePhotos(120)
            }.getOrDefault(emptyList())
        }
    }

    val combinedUris = remember(sessionUris, devicePhotos) {
        val seen = LinkedHashSet<Uri>()
        sessionUris.forEach { seen.add(it) }
        devicePhotos.forEach { seen.add(it.contentUri) }
        seen.toList()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0E1310))
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        SilvergrainBrandHeader(subtitle = "Device Gallery & Photo Import")

        // Permissionless System Photo Picker + Document/File Manager Import Actions
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Button(
                onClick = onImportPhoto,
                modifier = Modifier
                    .weight(1.35f)
                    .height(48.dp),
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFF7D9A83),
                    contentColor = Color(0xFF0E1310)
                )
            ) {
                Icon(Icons.Outlined.AddPhotoAlternate, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Photo Picker", fontWeight = FontWeight.SemiBold, maxLines = 1)
            }
            OutlinedButton(
                onClick = onImportFromFiles,
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp),
                shape = RoundedCornerShape(10.dp)
            ) {
                Icon(Icons.Outlined.FolderOpen, contentDescription = null, tint = Color(0xFFF1F0E8), modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Files", color = Color(0xFFF1F0E8), maxLines = 1)
            }
        }

        if (!hasDeviceLibraryPerm) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0xFF151D18))
                    .border(1.dp, Color(0xFF2C3831), RoundedCornerShape(10.dp))
                    .padding(12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Use Import Photo above without extra permissions, or allow library access to show your recent photos inline.",
                    color = Color(0xFF98A59B),
                    fontSize = 12.sp,
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(8.dp))
                OutlinedButton(
                    onClick = onRequestDeviceLibraryPerm,
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Icon(Icons.Outlined.FolderOpen, contentDescription = null, tint = Color(0xFFF1F0E8), modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Browse", color = Color(0xFFF1F0E8), fontSize = 12.sp)
                }
            }
        }

        if (combinedUris.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "Captured, exported, and imported photos will appear here. Tap Import Photo above to pick any image from your phone.",
                    color = Color(0xFF98A59B),
                    fontSize = 13.sp,
                    modifier = Modifier.padding(24.dp)
                )
            }
        } else {
            Text(
                text = "Recent Photos (${combinedUris.size})",
                color = Color(0xFFC9D3CB),
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium
            )
            LazyVerticalGrid(
                columns = GridCells.Fixed(3),
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(bottom = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                items(combinedUris, key = { it.toString() }) { uri ->
                    GalleryPhotoTile(uri = uri, onClick = { onSelectPhoto(uri) })
                }
            }
        }
    }
}

@Composable
private fun GalleryPhotoTile(uri: Uri, onClick: () -> Unit) {
    val context = LocalContext.current
    var thumb by remember(uri) { mutableStateOf<Bitmap?>(null) }

    LaunchedEffect(uri) {
        thumb = LocalBitmapEngine.decodeThumbnail(context.contentResolver, uri, 260)
    }

    Box(
        modifier = Modifier
            .aspectRatio(1f)
            .clip(RoundedCornerShape(8.dp))
            .background(Color(0xFF151D18))
            .border(1.dp, Color(0xFF2C3831), RoundedCornerShape(8.dp))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        val bmp = thumb
        if (bmp != null) {
            Image(
                bitmap = bmp.asImageBitmap(),
                contentDescription = "Gallery photograph",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
        } else {
            Icon(
                imageVector = Icons.Outlined.PhotoLibrary,
                contentDescription = null,
                tint = Color(0xFF4B5B51),
                modifier = Modifier.size(22.dp)
            )
        }
    }
}
