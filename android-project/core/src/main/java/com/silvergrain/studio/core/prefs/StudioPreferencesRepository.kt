package com.silvergrain.studio.core.prefs

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.studioDataStore by preferencesDataStore(name = "silvergrain_preferences")

class StudioPreferencesRepository(private val context: Context) {
    private val keyDarkTheme = booleanPreferencesKey("dark_theme")
    private val keySaveRaw = booleanPreferencesKey("save_raw_dng")
    private val keySaveUnfilteredOriginal = booleanPreferencesKey("save_unfiltered_copy")
    private val keyFavoritePresets = stringSetPreferencesKey("favorite_preset_ids")

    val isDarkTheme: Flow<Boolean> = context.studioDataStore.data.map { it[keyDarkTheme] ?: true }
    val saveRawDng: Flow<Boolean> = context.studioDataStore.data.map { it[keySaveRaw] ?: false }
    val saveUnfilteredCopy: Flow<Boolean> =
        context.studioDataStore.data.map { it[keySaveUnfilteredOriginal] ?: true }
    val favoritePresetIds: Flow<Set<String>> =
        context.studioDataStore.data.map { it[keyFavoritePresets] ?: emptySet() }

    suspend fun setDarkTheme(enabled: Boolean) {
        context.studioDataStore.edit { it[keyDarkTheme] = enabled }
    }

    suspend fun setSaveRawDng(enabled: Boolean) {
        context.studioDataStore.edit { it[keySaveRaw] = enabled }
    }

    suspend fun toggleFavoritePreset(id: String) {
        context.studioDataStore.edit { prefs ->
            val current = prefs[keyFavoritePresets] ?: emptySet()
            prefs[keyFavoritePresets] = if (id in current) current - id else current + id
        }
    }
}
