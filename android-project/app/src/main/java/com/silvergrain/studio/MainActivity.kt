package com.silvergrain.studio

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.PhotoLibrary
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.silvergrain.studio.camera.CameraScreen
import com.silvergrain.studio.core.performance.PerformanceProfileManager
import com.silvergrain.studio.core.performance.ThermalPerformanceGuard
import com.silvergrain.studio.filters.UnifiedFilterRegistry
import com.silvergrain.studio.imageprocessing.BitmapDecodeCache

/**
 * Luxury Nature Photography Studio Color Palette:
 * Primary Background #101713 | Secondary #18221C | Surface #1D3027
 * Primary Accent #78947D | Secondary Accent #536D5C | Soft Highlight #B7C5B4
 * Main Text #F1F0E8 | Secondary Text #A7B2A8 | Borders #303D34
 */
private val NatureDarkColors = darkColorScheme(
    primary = Color(0xFF78947D),
    onPrimary = Color(0xFF101713),
    secondary = Color(0xFF536D5C),
    onSecondary = Color(0xFFF1F0E8),
    tertiary = Color(0xFFB7C5B4),
    background = Color(0xFF101713),
    surface = Color(0xFF18221C),
    surfaceVariant = Color(0xFF1D3027),
    onBackground = Color(0xFFF1F0E8),
    onSurface = Color(0xFFF1F0E8),
    onSurfaceVariant = Color(0xFFA7B2A8),
    outline = Color(0xFF303D34)
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = NatureDarkColors) {
                Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    SilvergrainRootNav()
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
private fun SilvergrainRootNav() {
    val navController = rememberNavController()
    val context = LocalContext.current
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

    val permLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        hasCameraPerm = grants[Manifest.permission.CAMERA] == true
    }

    LaunchedEffect(Unit) {
        val perms = mutableListOf(Manifest.permission.CAMERA)
        if (Build.VERSION.SDK_INT >= 33) perms += Manifest.permission.READ_MEDIA_IMAGES
        else perms += Manifest.permission.READ_EXTERNAL_STORAGE
        permLauncher.launch(perms.toTypedArray())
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
        bottomBar = {
            NavigationBar(containerColor = Color(0xFF18221C)) {
                destinations.forEach { (route, label, icon) ->
                    NavigationBarItem(
                        selected = currentRoute == route,
                        onClick = { navController.navigate(route) { launchSingleTop = true } },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Color(0xFF101713),
                            selectedTextColor = Color(0xFFF1F0E8),
                            indicatorColor = Color(0xFF78947D),
                            unselectedIconColor = Color(0xFFA7B2A8),
                            unselectedTextColor = Color(0xFFA7B2A8)
                        ),
                        icon = { Icon(icon, contentDescription = label) },
                        label = { Text(label) }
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
                    onOpenCamera = { navController.navigate("camera") },
                    onOpenPresets = { navController.navigate("presets") }
                )
            }
            composable("camera") {
                if (hasCameraPerm) {
                    CameraScreen(
                        performanceProfile = effectiveProfile,
                        onNavigateToGallery = { navController.navigate("gallery") }
                    )
                } else {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text("Camera permission is required for the live viewfinder.")
                        Button(onClick = { permLauncher.launch(arrayOf(Manifest.permission.CAMERA)) }) {
                            Text("Grant Permission")
                        }
                    }
                }
            }
            composable("editor") {
                Column(modifier = Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Darkroom Editor Workspace", style = MaterialTheme.typography.titleLarge)
                    Text(
                        "Preview proxy capped at ${effectiveProfile.editorProxyMaxEdge}px; final export runs at full original sensor resolution.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            composable("presets") {
                val filters = remember { UnifiedFilterRegistry.allFilters }
                LazyColumn(
                    modifier = Modifier.fillMaxSize().padding(horizontal = 20.dp, vertical = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    item(key = "header", contentType = "header") {
                        Text(
                            "Unified Optical Filters (${filters.size})",
                            style = MaterialTheme.typography.titleLarge,
                            modifier = Modifier.padding(bottom = 8.dp)
                        )
                    }
                    items(
                        items = filters,
                        key = { it.id },
                        contentType = { "filter_row" }
                    ) { filter ->
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(Color(0xFF18221C))
                                .border(1.dp, Color(0xFF303D34), RoundedCornerShape(12.dp))
                                .padding(12.dp)
                        ) {
                            Text(filter.name, color = Color(0xFFF1F0E8))
                            Text(
                                filter.category.displayName,
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFFA7B2A8)
                            )
                        }
                    }
                }
            }
            composable("gallery") {
                Column(modifier = Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Local MediaStore Gallery", style = MaterialTheme.typography.titleLarge)
                    Text(
                        "All captured and exported photographs stay 100% private on-device.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

@Composable
private fun NatureHomeScreen(
    profileLabel: String,
    onOpenCamera: () -> Unit,
    onOpenPresets: () -> Unit
) {
    val context = LocalContext.current
    val density = LocalDensity.current
    val screenWidthPx = with(density) { LocalConfiguration.current.screenWidthDp.dp.roundToPx() }
        .coerceAtMost(1200)

    // Decode the locally bundled WebP hero once at exact display width via LRU cache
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
            .background(Color(0xFF101713))
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "Silvergrain Studio",
            style = MaterialTheme.typography.headlineMedium,
            color = Color(0xFFF1F0E8)
        )
        Text(
            text = "Offline manual camera, ${UnifiedFilterRegistry.allFilters.size} GPU filters, and non-destructive editor · $profileLabel",
            style = MaterialTheme.typography.bodyMedium,
            color = Color(0xFFA7B2A8)
        )

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(4f / 3f)
                .clip(RoundedCornerShape(18.dp))
                .border(1.dp, Color(0xFF303D34), RoundedCornerShape(18.dp))
                .background(Color(0xFF18221C))
        ) {
            if (heroImageBitmap != null) {
                Image(
                    bitmap = heroImageBitmap,
                    contentDescription = "Sunlit emerald green forest landscape",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button(
                onClick = onOpenCamera,
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFF78947D),
                    contentColor = Color(0xFF101713)
                )
            ) {
                Text("Open Camera")
            }
            OutlinedButton(onClick = onOpenPresets) {
                Text("Browse ${UnifiedFilterRegistry.allFilters.size} Filters", color = Color(0xFFF1F0E8))
            }
        }
    }
}
