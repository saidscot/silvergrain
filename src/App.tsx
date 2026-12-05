import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {UNIFIED_FILTER_REGISTRY} from './data/filterRegistry';
import {SAMPLE_STUDIO_PHOTOS} from './data/samplePhotos';
import {applyPresetWithIntensity, createDefaultEditParams} from './engine/defaultParams';
import {parseExifFromFile} from './engine/exifParser';
import {filterThumbnailCache} from './engine/filterThumbnailCache';
import {
  detectDeviceCapabilities,
  PerformanceProfileSetting,
  resolvePerformanceProfile,
} from './engine/performanceProfiles';
import {
  deleteCustomPresetById,
  deletePhotoById,
  getAllPhotos,
  getCustomPresets,
  getFavoriteCollectionIds,
  getFavoritePresetIds,
  getFilterStrengthMemory,
  getPerformanceProfileSetting,
  getRecentFilterIds,
  saveCustomPreset,
  savePhoto,
  setFavoriteCollectionIds,
  setFavoritePresetIds,
  setFilterStrengthMemory,
  setPerformanceProfileSetting,
  setRecentFilterIds,
} from './engine/storage';
import {renderThumbnailWithParams} from './engine/webglPipeline';
import {FilterCategoryId, NavTab, PresetItem, StudioPhoto} from './types/studio';
import {TopBar} from './components/TopBar';
import {HomeView} from './components/HomeView';
import {CameraView} from './components/CameraView';
import {EditorView} from './components/EditorView';
import {PresetsView} from './components/PresetsView';
import {GalleryView} from './components/GalleryView';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [photos, setPhotos] = useState<StudioPhoto[]>(SAMPLE_STUDIO_PHOTOS);
  const [activePhotoId, setActivePhotoId] = useState<string>(SAMPLE_STUDIO_PHOTOS[0].id);
  const [editorInitialTool, setEditorInitialTool] = useState<string | undefined>(undefined);
  const [presetInitialCategory, setPresetInitialCategory] = useState<FilterCategoryId | 'all'>('all');

  const [customPresets, setCustomPresets] = useState<PresetItem[]>([]);
  const [favoritePresetIds, setFavoritePresetIdsState] = useState<string[]>([]);
  const [favoriteCollectionIds, setFavoriteCollectionIdsState] = useState<FilterCategoryId[]>([]);
  const [recentFilterIds, setRecentFilterIdsState] = useState<string[]>([]);
  const [strengthMemory, setStrengthMemoryState] = useState<Record<string, number>>({});

  // Device capability & adaptive performance profile
  const deviceCaps = useMemo(() => detectDeviceCapabilities(), []);
  const [profileSetting, setProfileSettingState] = useState<PerformanceProfileSetting>('auto');
  const activeProfile = useMemo(
    () => resolvePerformanceProfile(profileSetting, deviceCaps),
    [deviceCaps, profileSetting]
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Synchronize GPU thumbnail cache memory cap with active performance profile
  useEffect(() => {
    filterThumbnailCache.setMaxEntries(activeProfile.maxCachedThumbnails);
  }, [activeProfile.maxCachedThumbnails]);

  // Hydrate local IndexedDB state on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [
        storedPhotos,
        storedCustom,
        storedFavs,
        storedFavCols,
        storedRecents,
        storedStrength,
        storedProfile,
      ] = await Promise.all([
        getAllPhotos(),
        getCustomPresets(),
        getFavoritePresetIds(),
        getFavoriteCollectionIds(),
        getRecentFilterIds(),
        getFilterStrengthMemory(),
        getPerformanceProfileSetting(),
      ]);
      if (cancelled) return;

      const cleanedPhotos = storedPhotos.filter(
        (p) =>
          p.id !== 'sample-portrait-1' &&
          !p.originalDataUrl.includes('sample_editorial_portrait')
      );
      if (storedPhotos.length !== cleanedPhotos.length) {
        deletePhotoById('sample-portrait-1').catch(() => {});
      }

      if (cleanedPhotos.length > 0) {
        setPhotos(cleanedPhotos);
        setActivePhotoId(cleanedPhotos[0].id);
      } else {
        await Promise.all(SAMPLE_STUDIO_PHOTOS.map((p) => savePhoto(p)));
        setPhotos(SAMPLE_STUDIO_PHOTOS);
        setActivePhotoId(SAMPLE_STUDIO_PHOTOS[0].id);
      }

      const cleanedCustom = storedCustom.map((preset) => ({
        ...preset,
        subcategory: preset.subcategory || 'Custom',
        keywords: preset.keywords && preset.keywords.length > 0 ? preset.keywords : ['custom'],
        previewImageUrl: preset.previewImageUrl.includes('sample_editorial_portrait')
          ? SAMPLE_STUDIO_PHOTOS[0].originalDataUrl
          : preset.previewImageUrl,
      }));
      setCustomPresets(cleanedCustom);
      setFavoritePresetIdsState(storedFavs);
      setFavoriteCollectionIdsState(storedFavCols);
      setRecentFilterIdsState(storedRecents);
      setStrengthMemoryState(storedStrength);
      setProfileSettingState(storedProfile);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const allFilters = useMemo(
    () => [...customPresets, ...UNIFIED_FILTER_REGISTRY],
    [customPresets]
  );

  const activePhoto = useMemo(
    () => photos.find((p) => p.id === activePhotoId) || photos[0] || null,
    [photos, activePhotoId]
  );

  const triggerImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleChangeProfileSetting = useCallback(async (next: PerformanceProfileSetting) => {
    setProfileSettingState(next);
    await setPerformanceProfileSetting(next);
  }, []);

  const handleImportFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    let lastCreatedId = '';
    for (const file of files) {
      try {
        const [dataUrl, exif] = await Promise.all([
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('File read failed'));
            reader.readAsDataURL(file);
          }),
          parseExifFromFile(file),
        ]);

        const dims = await new Promise<{w: number; h: number}>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({w: img.naturalWidth, h: img.naturalHeight});
          img.onerror = () => resolve({w: 1200, h: 900});
          img.src = dataUrl;
        });

        const now = Date.now();
        const id = `imp-${now}-${Math.random().toString(36).slice(2, 6)}`;
        const newPhoto: StudioPhoto = {
          id,
          title: file.name.replace(/\.[^.]+$/, '') || 'Imported Photo',
          sourceType: 'import',
          createdAt: now,
          updatedAt: now,
          favorite: false,
          album: 'Imports',
          originalDataUrl: dataUrl,
          thumbnailDataUrl: dataUrl,
          width: dims.w,
          height: dims.h,
          editParams: createDefaultEditParams(),
          exif,
        };

        await savePhoto(newPhoto);
        setPhotos((prev) => [newPhoto, ...prev]);
        lastCreatedId = id;
      } catch {
        // Ignore invalid image file gracefully
      }
    }

    e.target.value = '';
    if (lastCreatedId) {
      setActivePhotoId(lastCreatedId);
      setActiveTab('editor');
    }
  };

  const handleCaptureSaved = async (photo: StudioPhoto, openEditor: boolean) => {
    await savePhoto(photo);
    setPhotos((prev) => {
      const exists = prev.some((p) => p.id === photo.id);
      return exists ? prev.map((p) => (p.id === photo.id ? photo : p)) : [photo, ...prev];
    });
    setActivePhotoId(photo.id);
    if (openEditor) {
      setActiveTab('editor');
    }
  };

  const handleUpdatePhoto = async (updated: StudioPhoto) => {
    await savePhoto(updated);
    setPhotos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleSaveNewCopy = async (
    dataUrl: string,
    width: number,
    height: number,
    format: string
  ) => {
    if (!activePhoto) return;
    const now = Date.now();
    const copy: StudioPhoto = {
      id: `exp-${now}`,
      title: `${activePhoto.title} (Edited)`,
      sourceType: 'import',
      createdAt: now,
      updatedAt: now,
      favorite: false,
      album: 'Edited',
      originalDataUrl: dataUrl,
      thumbnailDataUrl: dataUrl,
      width,
      height,
      editParams: createDefaultEditParams(),
      exif: {
        ...activePhoto.exif,
        format,
        dateTaken: new Date(now).toISOString(),
      },
    };
    await savePhoto(copy);
    setPhotos((prev) => [copy, ...prev]);
  };

  const handleTogglePhotoFavorite = async (photoId: string) => {
    const target = photos.find((p) => p.id === photoId);
    if (!target) return;
    await handleUpdatePhoto({...target, favorite: !target.favorite});
  };

  const handleDeletePhoto = async (photoId: string) => {
    await deletePhotoById(photoId);
    setPhotos((prev) => {
      const remaining = prev.filter((p) => p.id !== photoId);
      if (activePhotoId === photoId && remaining[0]) {
        setActivePhotoId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleRecordRecentFilter = useCallback((id: string) => {
    setRecentFilterIdsState((prev) => {
      const next = [id, ...prev.filter((r) => r !== id)].slice(0, 30);
      setRecentFilterIds(next);
      return next;
    });
  }, []);

  const handleClearRecentFilters = useCallback(() => {
    setRecentFilterIdsState([]);
    setRecentFilterIds([]);
  }, []);

  const handleRememberFilterStrength = useCallback((id: string, strength: number) => {
    setStrengthMemoryState((prev) => {
      const next = {...prev, [id]: strength};
      setFilterStrengthMemory(next);
      return next;
    });
  }, []);

  const handleApplyPresetToPhoto = async (preset: PresetItem, intensity: number) => {
    if (!activePhoto) return;
    const nextParams = applyPresetWithIntensity(
      activePhoto.editParams,
      preset.params,
      intensity
    );
    let thumb = activePhoto.thumbnailDataUrl;
    try {
      thumb = await renderThumbnailWithParams(activePhoto.originalDataUrl, nextParams, 420);
    } catch {
      // keep existing thumb if offscreen render skipped
    }
    await handleUpdatePhoto({
      ...activePhoto,
      updatedAt: Date.now(),
      editParams: nextParams,
      activePresetId: preset.id,
      activePresetIntensity: intensity,
      thumbnailDataUrl: thumb,
    });
    handleRecordRecentFilter(preset.id);
    setActiveTab('editor');
  };

  const handleSaveCustomPreset = async (preset: PresetItem) => {
    await saveCustomPreset(preset);
    setCustomPresets((prev) => [preset, ...prev]);
  };

  const handleUpdateCustomPreset = async (preset: PresetItem) => {
    await saveCustomPreset(preset);
    setCustomPresets((prev) => prev.map((p) => (p.id === preset.id ? preset : p)));
  };

  const handleImportCustomPresets = async (imported: PresetItem[]) => {
    await Promise.all(imported.map((p) => saveCustomPreset(p)));
    setCustomPresets((prev) => [...imported, ...prev]);
  };

  const handleDeleteCustomPreset = async (id: string) => {
    await deleteCustomPresetById(id);
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleToggleFavoritePreset = useCallback(async (id: string) => {
    setFavoritePresetIdsState((prev) => {
      const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
      setFavoritePresetIds(next);
      return next;
    });
  }, []);

  const handleToggleFavoriteCollection = useCallback(async (categoryId: FilterCategoryId) => {
    setFavoriteCollectionIdsState((prev) => {
      const next = prev.includes(categoryId)
        ? prev.filter((c) => c !== categoryId)
        : [...prev, categoryId];
      setFavoriteCollectionIds(next);
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F6F4] text-[#151D18] dark:bg-[#101713] dark:text-[#F1F0E8] transition-colors">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleImportFiles}
        className="hidden"
      />

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onTriggerImport={triggerImport}
      />

      <main>
        {activeTab === 'home' && (
          <HomeView
            photos={photos}
            totalFilterCount={allFilters.length}
            theme={theme}
            profileSetting={profileSetting}
            activeProfile={activeProfile}
            deviceCaps={deviceCaps}
            onChangeProfileSetting={handleChangeProfileSetting}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onNavigate={setActiveTab}
            onOpenPhotoInEditor={(id, tool) => {
              setActivePhotoId(id);
              setEditorInitialTool(tool);
              setActiveTab('editor');
            }}
            onSelectFilterCategory={(categoryId) => {
              setPresetInitialCategory(categoryId);
              setActiveTab('presets');
            }}
            onTriggerImport={triggerImport}
          />
        )}

        {activeTab === 'camera' && (
          <CameraView
            filters={allFilters}
            favoriteFilterIds={favoritePresetIds}
            recentFilterIds={recentFilterIds}
            strengthMemory={strengthMemory}
            activeProfile={activeProfile}
            onToggleFavoriteFilter={handleToggleFavoritePreset}
            onRecordRecentFilter={handleRecordRecentFilter}
            onClearRecentFilters={handleClearRecentFilters}
            onRememberFilterStrength={handleRememberFilterStrength}
            onCaptureSaved={handleCaptureSaved}
            onTriggerImport={triggerImport}
          />
        )}

        {activeTab === 'editor' && (
          <EditorView
            photo={activePhoto}
            filters={allFilters}
            favoriteFilterIds={favoritePresetIds}
            recentFilterIds={recentFilterIds}
            strengthMemory={strengthMemory}
            activeProfile={activeProfile}
            initialTool={editorInitialTool}
            onToggleFavoriteFilter={handleToggleFavoritePreset}
            onRecordRecentFilter={handleRecordRecentFilter}
            onClearRecentFilters={handleClearRecentFilters}
            onRememberFilterStrength={handleRememberFilterStrength}
            onUpdatePhoto={handleUpdatePhoto}
            onSaveNewCopy={handleSaveNewCopy}
            onSaveCustomPreset={handleSaveCustomPreset}
            onOpenGallery={() => setActiveTab('gallery')}
          />
        )}

        {activeTab === 'presets' && (
          <PresetsView
            photo={activePhoto}
            presets={allFilters}
            favoritePresetIds={favoritePresetIds}
            favoriteCollectionIds={favoriteCollectionIds}
            recentFilterIds={recentFilterIds}
            strengthMemory={strengthMemory}
            activeProfile={activeProfile}
            initialCategoryId={presetInitialCategory}
            onToggleFavorite={handleToggleFavoritePreset}
            onToggleFavoriteCollection={handleToggleFavoriteCollection}
            onRecordRecentFilter={handleRecordRecentFilter}
            onClearRecentFilters={handleClearRecentFilters}
            onRememberFilterStrength={handleRememberFilterStrength}
            onApplyPresetToPhoto={handleApplyPresetToPhoto}
            onSaveCustomPreset={handleSaveCustomPreset}
            onUpdateCustomPreset={handleUpdateCustomPreset}
            onImportCustomPresets={handleImportCustomPresets}
            onDeleteCustomPreset={handleDeleteCustomPreset}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryView
            photos={photos}
            onOpenInEditor={(id) => {
              setActivePhotoId(id);
              setEditorInitialTool(undefined);
              setActiveTab('editor');
            }}
            onToggleFavorite={handleTogglePhotoFavorite}
            onDeletePhoto={handleDeletePhoto}
            onTriggerImport={triggerImport}
          />
        )}
      </main>
    </div>
  );
}
