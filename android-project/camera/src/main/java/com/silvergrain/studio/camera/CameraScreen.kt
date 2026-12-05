package com.silvergrain.studio.camera

import android.content.ContentValues
import android.hardware.camera2.CaptureRequest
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
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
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

private val NatureBg = Color(0xFF101713)
private val NatureSurface = Color(0xE618221C)
private val NatureCard = Color(0xFF1D3027)
private val NatureBorder = Color(0xFF303D34)
private val NatureAccent = Color(0xFF78947D)
private val NatureSoftHighlight = Color(0xFFB7C5B4)
private val NatureMuted = Color(0xFFA7B2A8)
private val NatureText = Color(0xFFF1F0E8)

private enum class CameraFilterNavMode { ALL, FAVORITES, RECENT, CATEGORY }

@OptIn(ExperimentalCamera2Interop::class)
@Composable
fun CameraScreen(
    performanceProfile: PerformanceProfileConfig? = null,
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
    var activeFilter by remember { mutableStateOf(UnifiedFilterRegistry.opticalNeutral) }
    var filterIntensity by remember { mutableFloatStateOf(1f) }
    var navMode by remember { mutableStateOf(CameraFilterNavMode.ALL) }
    var selectedCategory by remember { mutableStateOf<FilterCategory?>(null) }
    var selectedSubcategory by remember { mutableStateOf<String?>(null) }
    var searchOpen by remember { mutableStateOf(false) }
    var searchQuery by remember { mutableStateOf("") }
    var favoriteIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var recentIds by remember { mutableStateOf<List<String>>(emptyList()) }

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
    // Filter search/category state is intentionally isolated so searching never interrupts the camera feed.
    LaunchedEffect(readySurfaceTexture, lensFacing, activeProfile.cameraPreviewMaxWidth) {
        val surfaceTexture = readySurfaceTexture ?: return@LaunchedEffect
        val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
        cameraProviderFuture.addListener({
            try {
                val provider = cameraProviderFuture.get()
                val selector = CameraSelector.Builder().requireLensFacing(lensFacing).build()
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
                    .build()
                imageCapture = capture

                provider.unbindAll()
                val camera = provider.bindToLifecycle(lifecycleOwner, selector, preview, capture)
                boundCamera = camera
                capabilities = CameraCapabilityProber.probe(camera.cameraInfo)
                cameraError = null
            } catch (t: Throwable) {
                cameraError = t.localizedMessage ?: "Camera initialization failed gracefully."
            }
        }, ContextCompat.getMainExecutor(context))
    }

    // Pause GPU rendering & release camera cleanly on background/dispose (battery & thermal guard)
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

    // Push filter parameters lock-free to GPU render thread with zero allocations
    LaunchedEffect(activeFilter, filterIntensity) {
        renderer.activeParameters = activeFilter.parameters
        renderer.filterIntensity = filterIntensity
    }

    Box(modifier = Modifier.fillMaxSize().background(NatureBg)) {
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

        if (cameraError != null) {
            Text(
                text = cameraError!!,
                color = NatureSoftHighlight,
                modifier = Modifier
                    .align(Alignment.Center)
                    .background(NatureSurface)
                    .padding(16.dp)
            )
        }

        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(NatureSurface)
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (capabilities.supportsManualSensor && capabilities.isoRange != null) {
                val range = capabilities.isoRange!!
                var iso by remember { mutableFloatStateOf(range.start.toFloat()) }
                Text("ISO: ${iso.toInt()}", color = NatureSoftHighlight)
                Slider(
                    value = iso,
                    valueRange = range.start.toFloat()..range.endInclusive.toFloat(),
                    colors = SliderDefaults.colors(
                        thumbColor = NatureAccent,
                        activeTrackColor = NatureAccent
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

            if (activeFilter.id != UnifiedFilterRegistry.opticalNeutral.id) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text("${(filterIntensity * 100).toInt()}%", color = NatureSoftHighlight)
                    Slider(
                        value = filterIntensity,
                        onValueChange = { filterIntensity = it },
                        modifier = Modifier.weight(1f),
                        colors = SliderDefaults.colors(
                            thumbColor = NatureAccent,
                            activeTrackColor = NatureAccent
                        )
                    )
                    TextButton(onClick = {
                        favoriteIds = if (favoriteIds.contains(activeFilter.id)) {
                            favoriteIds - activeFilter.id
                        } else {
                            favoriteIds + activeFilter.id
                        }
                    }) {
                        Text(
                            if (favoriteIds.contains(activeFilter.id)) "Saved" else "Fav",
                            color = NatureSoftHighlight,
                            fontSize = 12.sp
                        )
                    }
                }
            }

            // Compact Search Bar (opens & closes without interrupting live camera feed)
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
                        placeholder = { Text("Search 500+ filters...", color = NatureMuted, fontSize = 13.sp) },
                        shape = RoundedCornerShape(10.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = NatureAccent,
                            unfocusedBorderColor = NatureBorder,
                            focusedTextColor = NatureText,
                            unfocusedTextColor = NatureText,
                            focusedContainerColor = NatureBg,
                            unfocusedContainerColor = NatureBg
                        ),
                        trailingIcon = {
                            if (searchQuery.isNotEmpty()) {
                                TextButton(onClick = { searchQuery = "" }) {
                                    Text("X", color = NatureMuted)
                                }
                            }
                        }
                    )
                    TextButton(onClick = {
                        searchQuery = ""
                        searchOpen = false
                    }) {
                        Text("Close", color = NatureSoftHighlight, fontSize = 12.sp)
                    }
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    TextButton(onClick = { searchOpen = true }) {
                        Text("Search 500+ filters...", color = NatureSoftHighlight, fontSize = 12.sp)
                    }
                    if (navMode == CameraFilterNavMode.RECENT && recentIds.isNotEmpty()) {
                        TextButton(onClick = { recentIds = emptyList() }) {
                            Text("Clear recent", color = NatureMuted, fontSize = 11.sp)
                        }
                    } else {
                        Text(
                            "${matchedFilters.size} filters",
                            color = NatureMuted,
                            fontSize = 11.sp
                        )
                    }
                }
            }

            // 18-Category Navigation Bar: All, Favorites, Recent + 15 Main Categories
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
                            selectedContainerColor = NatureAccent,
                            selectedLabelColor = NatureBg
                        ),
                        label = { Text("All", fontSize = 12.sp) }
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
                            selectedContainerColor = NatureAccent,
                            selectedLabelColor = NatureBg
                        ),
                        label = { Text("Favorites (${favoriteIds.size})", fontSize = 12.sp) }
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
                            selectedContainerColor = NatureAccent,
                            selectedLabelColor = NatureBg
                        ),
                        label = { Text("Recent", fontSize = 12.sp) }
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
                            selectedContainerColor = NatureAccent,
                            selectedLabelColor = NatureBg
                        ),
                        label = { Text(cat.displayName, fontSize = 12.sp) }
                    )
                }
            }

            // Subcategory Strip for Selected Category
            if (navMode == CameraFilterNavMode.CATEGORY && subcategories.isNotEmpty()) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    item(key = "sub_all") {
                        FilterChip(
                            selected = selectedSubcategory == null,
                            onClick = { selectedSubcategory = null },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = NatureCard,
                                selectedLabelColor = NatureText
                            ),
                            label = { Text("All", fontSize = 11.sp) }
                        )
                    }
                    items(items = subcategories, key = { it.name }) { sub ->
                        FilterChip(
                            selected = selectedSubcategory == sub.name,
                            onClick = { selectedSubcategory = sub.name },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = NatureCard,
                                selectedLabelColor = NatureText
                            ),
                            label = { Text("${sub.name} (${sub.count})", fontSize = 11.sp) }
                        )
                    }
                }
            }

            // Matching Filter Results or Professional Empty State
            if (matchedFilters.isEmpty() && searchQuery.isNotBlank()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(NatureBg, RoundedCornerShape(10.dp))
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("No filters found for \"$searchQuery\"", color = NatureMuted, fontSize = 12.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (navMode != CameraFilterNavMode.ALL) {
                            TextButton(onClick = {
                                navMode = CameraFilterNavMode.ALL
                                selectedCategory = null
                                selectedSubcategory = null
                            }) { Text("All", color = NatureSoftHighlight, fontSize = 12.sp) }
                        }
                        TextButton(onClick = { searchQuery = "" }) {
                            Text("Clear", color = NatureAccent, fontSize = 12.sp)
                        }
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
                                selectedContainerColor = NatureAccent,
                                selectedLabelColor = NatureBg
                            ),
                            label = { Text(filter.name) }
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Button(
                    onClick = onNavigateToGallery,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF1D3027),
                        contentColor = NatureText
                    )
                ) { Text("Gallery") }

                Button(
                    onClick = {
                        val cap = imageCapture ?: return@Button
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
                                override fun onImageSaved(outputFileResults: ImageCapture.OutputFileResults) {}
                                override fun onError(exception: ImageCaptureException) {
                                    cameraError = exception.localizedMessage
                                }
                            }
                        )
                    },
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = NatureAccent,
                        contentColor = NatureBg
                    ),
                    modifier = Modifier.size(68.dp)
                ) {
                    Text("CAP")
                }

                Button(
                    onClick = {
                        lensFacing = if (lensFacing == CameraSelector.LENS_FACING_BACK) {
                            CameraSelector.LENS_FACING_FRONT
                        } else {
                            CameraSelector.LENS_FACING_BACK
                        }
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF1D3027),
                        contentColor = NatureText
                    )
                ) {
                    Text("Flip")
                }
            }
        }
    }
}
