package com.silvergrain.studio.camera

import android.content.ContentValues
import android.graphics.Bitmap
import android.hardware.camera2.CaptureRequest
import android.net.Uri
import android.opengl.GLSurfaceView
import android.os.Build
import android.provider.MediaStore
import android.util.Size
import android.view.Surface
import androidx.annotation.OptIn
import androidx.camera.camera2.interop.Camera2CameraControl
import androidx.camera.camera2.interop.CaptureRequestOptions
import androidx.camera.camera2.interop.ExperimentalCamera2Interop
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Cameraswitch
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Favorite
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.FlashAuto
import androidx.compose.material.icons.outlined.FlashOff
import androidx.compose.material.icons.outlined.FlashOn
import androidx.compose.material.icons.outlined.PhotoLibrary
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.silvergrain.studio.core.performance.PerformanceProfileConfig
import com.silvergrain.studio.core.performance.PerformanceProfileManager
import com.silvergrain.studio.filters.FilterCategory
import com.silvergrain.studio.filters.GlCameraFilterRenderer
import com.silvergrain.studio.filters.UnifiedFilterRegistry
import com.silvergrain.studio.imageprocessing.LocalBitmapEngine

private val StudioBg = Color(0xFF0C100E)
private val StudioChrome = Color(0xE8131A16)
private val StudioSurface = Color(0xFF1A231E)
private val StudioBorder = Color(0xFF2E3A33)
private val StudioAccent = Color(0xFF7D9A83)
private val StudioSilver = Color(0xFFD5DCD6)
private val StudioMuted = Color(0xFF9AA69C)
private val StudioText = Color(0xFFF2F2EC)

private enum class CameraFilterNavMode { ALL, FAVORITES, RECENT, CATEGORY }

@OptIn(ExperimentalCamera2Interop::class)
@Composable
fun CameraScreen(
    performanceProfile: PerformanceProfileConfig? = null,
    latestThumbnailUri: Uri? = null,
    onPhotoCaptured: (Uri) -> Unit = {},
    onEditCapturedPhoto: (uri: Uri, filterId: String?, filterIntensity: Int) -> Unit = { _, _, _ -> },
    onNavigateToGallery: () -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val activeProfile = remember(performanceProfile) {
        performanceProfile ?: PerformanceProfileManager.specFor(
            PerformanceProfileManager.detectRecommendedTier(context)
        )
    }

    var lensFacing by remember { mutableIntStateOf(CameraSelector.LENS_FACING_BACK) }
    var flashMode by remember { mutableIntStateOf(ImageCapture.FLASH_MODE_AUTO) }
    var hasFlashUnit by remember { mutableStateOf(false) }
    var canSwitchLens by remember { mutableStateOf(true) }

    var activeFilter by remember { mutableStateOf(UnifiedFilterRegistry.opticalNeutral) }
    var filterIntensity by remember { mutableFloatStateOf(1f) }
    var filtersDrawerOpen by remember { mutableStateOf(false) }
    var navMode by remember { mutableStateOf(CameraFilterNavMode.ALL) }
    var selectedCategory by remember { mutableStateOf<FilterCategory?>(null) }
    var selectedSubcategory by remember { mutableStateOf<String?>(null) }
    var searchOpen by remember { mutableStateOf(false) }
    var searchQuery by remember { mutableStateOf("") }
    var favoriteIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var recentIds by remember { mutableStateOf<List<String>>(emptyList()) }

    // Capture & post-capture review workflow state
    var isCapturing by remember { mutableStateOf(false) }
    var capturedReviewUri by remember { mutableStateOf<Uri?>(null) }
    var capturedReviewBitmap by remember { mutableStateOf<Bitmap?>(null) }
    var isLoadingReview by remember { mutableStateOf(false) }
    var lastThumbUri by remember { mutableStateOf(latestThumbnailUri) }
    var lastThumbBitmap by remember { mutableStateOf<Bitmap?>(null) }

    LaunchedEffect(latestThumbnailUri) {
        if (latestThumbnailUri != null && lastThumbUri == null) {
            lastThumbUri = latestThumbnailUri
        }
    }

    LaunchedEffect(lastThumbUri) {
        val uri = lastThumbUri ?: return@LaunchedEffect
        lastThumbBitmap = LocalBitmapEngine.decodeThumbnail(context.contentResolver, uri, 180)
    }

    LaunchedEffect(capturedReviewUri) {
        val uri = capturedReviewUri
        if (uri == null) {
            capturedReviewBitmap = null
            isLoadingReview = false
            return@LaunchedEffect
        }
        isLoadingReview = true
        capturedReviewBitmap = LocalBitmapEngine.decodeSampledBitmap(
            resolver = context.contentResolver,
            uri = uri,
            maxEdgePx = activeProfile.editorProxyMaxEdge
        )
        isLoadingReview = false
    }

    val subcategories = remember(selectedCategory) {
        selectedCategory?.let { UnifiedFilterRegistry.subcategoriesFor(it) }.orEmpty()
    }

    val matchedFilters = remember(
        navMode,
        selectedCategory,
        selectedSubcategory,
        searchQuery,
        favoriteIds,
        recentIds
    ) {
        UnifiedFilterRegistry.searchAndSort(
            query = searchQuery,
            category = if (navMode == CameraFilterNavMode.CATEGORY) selectedCategory else null,
            subcategory = if (navMode == CameraFilterNavMode.CATEGORY) selectedSubcategory else null,
            favoritesOnly = navMode == CameraFilterNavMode.FAVORITES,
            recentOnly = navMode == CameraFilterNavMode.RECENT,
            favoriteIds = favoriteIds,
            recentIds = recentIds
        )
    }

    val visibleFilters = remember(matchedFilters, searchQuery) {
        if (searchQuery.isNotBlank()) matchedFilters
        else listOf(UnifiedFilterRegistry.opticalNeutral) + matchedFilters
    }

    var capabilities by remember { mutableStateOf(CameraHardwareCapabilities()) }
    var boundCamera by remember { mutableStateOf<Camera?>(null) }
    var imageCapture by remember { mutableStateOf<ImageCapture?>(null) }
    var cameraError by remember { mutableStateOf<String?>(null) }
    var glSurfaceViewRef by remember { mutableStateOf<GLSurfaceView?>(null) }
    var readySurfaceTexture by remember { mutableStateOf<android.graphics.SurfaceTexture?>(null) }

    val renderer = remember {
        GlCameraFilterRenderer(
            onSurfaceTextureReady = { surfaceTexture ->
                readySurfaceTexture = surfaceTexture
            },
            onGpuUnsupported = {
                cameraError = "OpenGL ES OES external texture extension is unavailable on this GPU."
            }
        )
    }

    // Bind & safely rebind CameraX whenever lensFacing, profile, or SurfaceTexture changes.
    LaunchedEffect(readySurfaceTexture, lensFacing, activeProfile.cameraPreviewMaxWidth) {
        val surfaceTexture = readySurfaceTexture ?: return@LaunchedEffect
        val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
        cameraProviderFuture.addListener({
            try {
                val provider = cameraProviderFuture.get()
                val selector = CameraSelector.Builder().requireLensFacing(lensFacing).build()
                val hasBack = provider.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)
                val hasFront = provider.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA)
                canSwitchLens = hasBack && hasFront

                if (!provider.hasCamera(selector)) {
                    cameraError = "Requested camera lens is unavailable on this device."
                    return@addListener
                }

                val targetSize = Size(
                    activeProfile.cameraPreviewMaxWidth,
                    activeProfile.cameraPreviewMaxHeight
                )
                val resolutionSelector = ResolutionSelector.Builder()
                    .setResolutionStrategy(
                        ResolutionStrategy(
                            targetSize,
                            ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER
                        )
                    )
                    .build()

                val preview = Preview.Builder()
                    .setResolutionSelector(resolutionSelector)
                    .build()
                    .apply {
                        setSurfaceProvider { request ->
                            surfaceTexture.setDefaultBufferSize(
                                request.resolution.width,
                                request.resolution.height
                            )
                            val surface = Surface(surfaceTexture)
                            request.provideSurface(surface, ContextCompat.getMainExecutor(context)) {
                                surface.release()
                            }
                        }
                    }

                val capture = ImageCapture.Builder()
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
                    .setFlashMode(flashMode)
                    .build()
                imageCapture = capture

                provider.unbindAll()
                val camera = provider.bindToLifecycle(lifecycleOwner, selector, preview, capture)
                boundCamera = camera
                hasFlashUnit = camera.cameraInfo.hasFlashUnit()
                capabilities = CameraCapabilityProber.probe(camera.cameraInfo)
                cameraError = null
            } catch (t: Throwable) {
                cameraError = t.localizedMessage ?: "Camera initialization failed."
            }
        }, ContextCompat.getMainExecutor(context))
    }

    LaunchedEffect(flashMode, imageCapture) {
        imageCapture?.flashMode = flashMode
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> {
                    renderer.isPaused = false
                    glSurfaceViewRef?.onResume()
                }
                Lifecycle.Event.ON_PAUSE -> {
                    renderer.isPaused = true
                    glSurfaceViewRef?.onPause()
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            renderer.release()
        }
    }

    LaunchedEffect(activeFilter, filterIntensity) {
        renderer.activeParameters = activeFilter.parameters
        renderer.filterIntensity = filterIntensity
    }

    Box(modifier = Modifier.fillMaxSize().background(StudioBg)) {
        // Live OpenGL Viewfinder
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                GLSurfaceView(ctx).apply {
                    setEGLContextClientVersion(2)
                    setRenderer(renderer)
                    renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
                    glSurfaceViewRef = this
                }
            }
        )

        // Minimalist Top Studio Camera HUD
        Row(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .fillMaxWidth()
                .background(StudioChrome.copy(alpha = 0.78f))
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (hasFlashUnit) {
                val (flashIcon, flashDesc) = when (flashMode) {
                    ImageCapture.FLASH_MODE_ON -> Icons.Outlined.FlashOn to "Flash On"
                    ImageCapture.FLASH_MODE_OFF -> Icons.Outlined.FlashOff to "Flash Off"
                    else -> Icons.Outlined.FlashAuto to "Flash Auto"
                }
                IconButton(
                    onClick = {
                        flashMode = when (flashMode) {
                            ImageCapture.FLASH_MODE_AUTO -> ImageCapture.FLASH_MODE_ON
                            ImageCapture.FLASH_MODE_ON -> ImageCapture.FLASH_MODE_OFF
                            else -> ImageCapture.FLASH_MODE_AUTO
                        }
                    }
                ) {
                    Icon(
                        imageVector = flashIcon,
                        contentDescription = flashDesc,
                        tint = if (flashMode == ImageCapture.FLASH_MODE_ON) StudioAccent else StudioText
                    )
                }
            } else {
                Spacer(modifier = Modifier.size(48.dp))
            }

            // Active Optical Look indicator (tap toggles filter rack)
            Row(
                modifier = Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .background(StudioSurface.copy(alpha = 0.9f))
                    .border(
                        width = 1.dp,
                        color = if (activeFilter.id != UnifiedFilterRegistry.opticalNeutral.id) StudioAccent else StudioBorder,
                        shape = RoundedCornerShape(8.dp)
                    )
                    .clickable { filtersDrawerOpen = !filtersDrawerOpen }
                    .padding(horizontal = 12.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Icon(
                    imageVector = Icons.Outlined.AutoAwesome,
                    contentDescription = "Active filter",
                    tint = if (activeFilter.id != UnifiedFilterRegistry.opticalNeutral.id) StudioAccent else StudioMuted,
                    modifier = Modifier.size(15.dp)
                )
                Text(
                    text = if (activeFilter.id == UnifiedFilterRegistry.opticalNeutral.id) {
                        "Original Look"
                    } else {
                        "${activeFilter.name} · ${(filterIntensity * 100).toInt()}%"
                    },
                    color = StudioText,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )
            }

            if (canSwitchLens) {
                IconButton(
                    onClick = {
                        lensFacing = if (lensFacing == CameraSelector.LENS_FACING_BACK) {
                            CameraSelector.LENS_FACING_FRONT
                        } else {
                            CameraSelector.LENS_FACING_BACK
                        }
                    }
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Cameraswitch,
                        contentDescription = "Switch Camera",
                        tint = StudioText
                    )
                }
            } else {
                Spacer(modifier = Modifier.size(48.dp))
            }
        }

        // Non-blocking error banner
        if (cameraError != null) {
            Row(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 72.dp, start = 16.dp, end = 16.dp)
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0xEE2B1717))
                    .border(1.dp, Color(0xFF7D3B3B), RoundedCornerShape(10.dp))
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = cameraError.orEmpty(),
                    color = StudioText,
                    fontSize = 12.sp,
                    modifier = Modifier.weight(1f)
                )
                IconButton(onClick = { cameraError = null }, modifier = Modifier.size(28.dp)) {
                    Icon(Icons.Outlined.Close, contentDescription = "Dismiss error", tint = StudioSilver)
                }
            }
        }

        // Bottom Camera Control Deck
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(StudioChrome)
                .border(width = 1.dp, color = StudioBorder.copy(alpha = 0.6f))
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (filtersDrawerOpen) {
                if (capabilities.supportsManualSensor && capabilities.isoRange != null) {
                    val range = capabilities.isoRange!!
                    var iso by remember { mutableFloatStateOf(range.start.toFloat()) }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text("ISO ${iso.toInt()}", color = StudioSilver, fontSize = 11.sp)
                        Slider(
                            value = iso,
                            valueRange = range.start.toFloat()..range.endInclusive.toFloat(),
                            modifier = Modifier.weight(1f),
                            colors = SliderDefaults.colors(
                                thumbColor = StudioAccent,
                                activeTrackColor = StudioAccent,
                                inactiveTrackColor = StudioBorder
                            ),
                            onValueChange = { nextIso ->
                                iso = nextIso
                                boundCamera?.cameraControl?.let { ctrl ->
                                    Camera2CameraControl.from(ctrl).setCaptureRequestOptions(
                                        CaptureRequestOptions.Builder()
                                            .setCaptureRequestOption(
                                                CaptureRequest.CONTROL_AE_MODE,
                                                CaptureRequest.CONTROL_AE_MODE_OFF
                                            )
                                            .setCaptureRequestOption(
                                                CaptureRequest.SENSOR_SENSITIVITY,
                                                nextIso.toInt()
                                            )
                                            .build()
                                    )
                                }
                            }
                        )
                    }
                }

                if (activeFilter.id != UnifiedFilterRegistry.opticalNeutral.id) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = "${(filterIntensity * 100).toInt()}%",
                            color = StudioSilver,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium
                        )
                        Slider(
                            value = filterIntensity,
                            onValueChange = { filterIntensity = it },
                            modifier = Modifier.weight(1f),
                            colors = SliderDefaults.colors(
                                thumbColor = StudioAccent,
                                activeTrackColor = StudioAccent,
                                inactiveTrackColor = StudioBorder
                            )
                        )
                        IconButton(
                            onClick = {
                                favoriteIds = if (favoriteIds.contains(activeFilter.id)) {
                                    favoriteIds - activeFilter.id
                                } else {
                                    favoriteIds + activeFilter.id
                                }
                            }
                        ) {
                            Icon(
                                imageVector = if (favoriteIds.contains(activeFilter.id)) {
                                    Icons.Outlined.Favorite
                                } else {
                                    Icons.Outlined.FavoriteBorder
                                },
                                contentDescription = "Toggle Favorite",
                                tint = if (favoriteIds.contains(activeFilter.id)) StudioAccent else StudioMuted
                            )
                        }
                    }
                }

                // Filter Search Bar
                if (searchOpen || searchQuery.isNotBlank()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                            placeholder = { Text("Search 500+ filters...", color = StudioMuted, fontSize = 13.sp) },
                            leadingIcon = {
                                Icon(Icons.Outlined.Search, contentDescription = null, tint = StudioMuted, modifier = Modifier.size(18.dp))
                            },
                            shape = RoundedCornerShape(8.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = StudioAccent,
                                unfocusedBorderColor = StudioBorder,
                                focusedTextColor = StudioText,
                                unfocusedTextColor = StudioText,
                                focusedContainerColor = StudioBg,
                                unfocusedContainerColor = StudioBg
                            ),
                            trailingIcon = {
                                if (searchQuery.isNotEmpty()) {
                                    IconButton(onClick = { searchQuery = "" }) {
                                        Icon(Icons.Outlined.Close, contentDescription = "Clear search", tint = StudioMuted)
                                    }
                                }
                            }
                        )
                        TextButton(onClick = {
                            searchQuery = ""
                            searchOpen = false
                        }) {
                            Text("Done", color = StudioSilver, fontSize = 12.sp)
                        }
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .clickable { searchOpen = true }
                                .padding(horizontal = 6.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(Icons.Outlined.Search, contentDescription = "Search filters", tint = StudioSilver, modifier = Modifier.size(16.dp))
                            Text("Search 500+ filters...", color = StudioSilver, fontSize = 12.sp)
                        }
                        Text("${matchedFilters.size} filters", color = StudioMuted, fontSize = 11.sp)
                    }
                }

                // Category strip
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    item(key = "cat_all") {
                        FilterChip(
                            selected = navMode == CameraFilterNavMode.ALL,
                            onClick = {
                                navMode = CameraFilterNavMode.ALL
                                selectedCategory = null
                                selectedSubcategory = null
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = StudioAccent,
                                selectedLabelColor = StudioBg
                            ),
                            label = { Text("All", fontSize = 11.sp) }
                        )
                    }
                    item(key = "cat_favorites") {
                        FilterChip(
                            selected = navMode == CameraFilterNavMode.FAVORITES,
                            onClick = {
                                navMode = CameraFilterNavMode.FAVORITES
                                selectedCategory = null
                                selectedSubcategory = null
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = StudioAccent,
                                selectedLabelColor = StudioBg
                            ),
                            label = { Text("Favorites (${favoriteIds.size})", fontSize = 11.sp) }
                        )
                    }
                    item(key = "cat_recent") {
                        FilterChip(
                            selected = navMode == CameraFilterNavMode.RECENT,
                            onClick = {
                                navMode = CameraFilterNavMode.RECENT
                                selectedCategory = null
                                selectedSubcategory = null
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = StudioAccent,
                                selectedLabelColor = StudioBg
                            ),
                            label = { Text("Recent", fontSize = 11.sp) }
                        )
                    }
                    items(items = FilterCategory.entries, key = { it.id }) { cat ->
                        FilterChip(
                            selected = navMode == CameraFilterNavMode.CATEGORY && selectedCategory == cat,
                            onClick = {
                                navMode = CameraFilterNavMode.CATEGORY
                                selectedCategory = cat
                                selectedSubcategory = null
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = StudioAccent,
                                selectedLabelColor = StudioBg
                            ),
                            label = { Text(cat.displayName, fontSize = 11.sp) }
                        )
                    }
                }

                if (navMode == CameraFilterNavMode.CATEGORY && subcategories.isNotEmpty()) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        item(key = "sub_all") {
                            FilterChip(
                                selected = selectedSubcategory == null,
                                onClick = { selectedSubcategory = null },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = StudioSurface,
                                    selectedLabelColor = StudioText
                                ),
                                label = { Text("All", fontSize = 11.sp) }
                            )
                        }
                        items(items = subcategories, key = { it.name }) { sub ->
                            FilterChip(
                                selected = selectedSubcategory == sub.name,
                                onClick = { selectedSubcategory = sub.name },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = StudioSurface,
                                    selectedLabelColor = StudioText
                                ),
                                label = { Text("${sub.name} (${sub.count})", fontSize = 11.sp) }
                            )
                        }
                    }
                }

                if (matchedFilters.isEmpty() && searchQuery.isNotBlank()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(StudioBg, RoundedCornerShape(8.dp))
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("No filters for \"$searchQuery\"", color = StudioMuted, fontSize = 12.sp)
                        TextButton(onClick = { searchQuery = "" }) {
                            Text("Clear", color = StudioAccent, fontSize = 12.sp)
                        }
                    }
                } else {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(
                            items = visibleFilters,
                            key = { it.id },
                            contentType = { "camera_filter_chip" }
                        ) { filter ->
                            FilterChip(
                                selected = filter.id == activeFilter.id,
                                onClick = {
                                    activeFilter = filter
                                    if (filter.id != UnifiedFilterRegistry.opticalNeutral.id) {
                                        recentIds = (listOf(filter.id) + recentIds.filterNot { it == filter.id }).take(24)
                                    }
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = StudioAccent,
                                    selectedLabelColor = StudioBg
                                ),
                                label = { Text(filter.name, fontSize = 12.sp) }
                            )
                        }
                    }
                }
            }

            // Primary Shutter Row: Gallery Thumbnail | Precision Shutter | Filter Rack Toggle
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Gallery Thumbnail
                Box(
                    modifier = Modifier
                        .size(50.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(StudioSurface)
                        .border(1.dp, StudioBorder, RoundedCornerShape(10.dp))
                        .clickable { onNavigateToGallery() },
                    contentAlignment = Alignment.Center
                ) {
                    val thumb = lastThumbBitmap
                    if (thumb != null) {
                        Image(
                            bitmap = thumb.asImageBitmap(),
                            contentDescription = "Latest captured photo",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Outlined.PhotoLibrary,
                            contentDescription = "Open Gallery",
                            tint = StudioSilver,
                            modifier = Modifier.size(22.dp)
                        )
                    }
                }

                // Precision Dual-Ring Shutter Release Button
                Box(
                    modifier = Modifier
                        .size(74.dp)
                        .clip(CircleShape)
                        .border(3.dp, StudioSilver, CircleShape)
                        .padding(6.dp)
                        .clip(CircleShape)
                        .background(if (isCapturing) StudioAccent else StudioText)
                        .clickable(enabled = !isCapturing) {
                            val cap = imageCapture
                            if (cap == null) {
                                cameraError = "Camera capture is still initializing. Please try again."
                                return@clickable
                            }
                            isCapturing = true
                            cameraError = null
                            val name = "SG_${System.currentTimeMillis()}.jpg"
                            val values = ContentValues().apply {
                                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                                put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg")
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                                    put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Silvergrain")
                                }
                            }
                            val outOpts = ImageCapture.OutputFileOptions.Builder(
                                context.contentResolver,
                                MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                                values
                            ).build()

                            cap.takePicture(
                                outOpts,
                                ContextCompat.getMainExecutor(context),
                                object : ImageCapture.OnImageSavedCallback {
                                    override fun onImageSaved(outputFileResults: ImageCapture.OutputFileResults) {
                                        isCapturing = false
                                        val savedUri = outputFileResults.savedUri
                                        if (savedUri != null) {
                                            lastThumbUri = savedUri
                                            capturedReviewUri = savedUri
                                            onPhotoCaptured(savedUri)
                                        } else {
                                            cameraError = "Photo saved, but Android did not return a URI for review. Check Gallery."
                                        }
                                    }

                                    override fun onError(exception: ImageCaptureException) {
                                        isCapturing = false
                                        cameraError = exception.localizedMessage ?: "Failed to capture photograph."
                                    }
                                }
                            )
                        },
                    contentAlignment = Alignment.Center
                ) {
                    if (isCapturing) {
                        CircularProgressIndicator(
                            color = StudioBg,
                            strokeWidth = 2.5.dp,
                            modifier = Modifier.size(24.dp)
                        )
                    }
                }

                // Filter Rack Toggle Button
                Box(
                    modifier = Modifier
                        .size(50.dp)
                        .clip(CircleShape)
                        .background(if (filtersDrawerOpen) StudioAccent else StudioSurface)
                        .border(
                            1.dp,
                            if (filtersDrawerOpen || activeFilter.id != UnifiedFilterRegistry.opticalNeutral.id) StudioAccent else StudioBorder,
                            CircleShape
                        )
                        .clickable { filtersDrawerOpen = !filtersDrawerOpen },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Outlined.AutoAwesome,
                        contentDescription = "Toggle Filters",
                        tint = if (filtersDrawerOpen) StudioBg else StudioSilver,
                        modifier = Modifier.size(22.dp)
                    )
                }
            }
        }

        // Immediate Post-Capture Review Screen Overlay (Retake / Edit)
        val reviewUri = capturedReviewUri
        if (reviewUri != null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(StudioBg)
            ) {
                Column(modifier = Modifier.fillMaxSize()) {
                    // Review Top Bar
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(StudioChrome)
                            .padding(horizontal = 16.dp, vertical = 14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "CAPTURE REVIEW",
                            color = StudioText,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold,
                            letterSpacing = 1.6.sp
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.CheckCircle,
                                contentDescription = null,
                                tint = StudioAccent,
                                modifier = Modifier.size(16.dp)
                            )
                            Text("Saved to Gallery", color = StudioSilver, fontSize = 12.sp)
                        }
                    }

                    // Captured Photograph Canvas
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                            .background(Color(0xFF070A08)),
                        contentAlignment = Alignment.Center
                    ) {
                        val bmp = capturedReviewBitmap
                        when {
                            isLoadingReview -> {
                                CircularProgressIndicator(color = StudioAccent)
                            }
                            bmp != null -> {
                                Image(
                                    bitmap = bmp.asImageBitmap(),
                                    contentDescription = "Captured photograph preview",
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                            else -> {
                                Text(
                                    text = "Photo saved to Gallery, but preview could not be decoded.",
                                    color = StudioMuted,
                                    fontSize = 13.sp,
                                    modifier = Modifier.padding(24.dp)
                                )
                            }
                        }
                    }

                    // Retake & Edit Actions
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(StudioChrome)
                            .border(width = 1.dp, color = StudioBorder)
                            .padding(horizontal = 20.dp, vertical = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        OutlinedButton(
                            onClick = { capturedReviewUri = null },
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = StudioText)
                        ) {
                            Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Retake", fontWeight = FontWeight.Medium)
                        }

                        Button(
                            onClick = {
                                val selectedFilterId = if (activeFilter.id == UnifiedFilterRegistry.opticalNeutral.id) {
                                    null
                                } else {
                                    activeFilter.id
                                }
                                capturedReviewUri = null
                                onEditCapturedPhoto(
                                    reviewUri,
                                    selectedFilterId,
                                    (filterIntensity * 100).toInt()
                                )
                            },
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = StudioAccent,
                                contentColor = StudioBg
                            )
                        ) {
                            Icon(Icons.Outlined.Tune, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Edit Photo", fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
        }
    }
}
