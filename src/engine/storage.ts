import {FilterCategoryId, PresetItem, StudioPhoto} from '../types/studio';
import {PerformanceProfileSetting} from './performanceProfiles';

const DB_NAME = 'silvergrain_studio_db';
const DB_VERSION = 1;
const STORE_PHOTOS = 'photos';
const STORE_CUSTOM_PRESETS = 'custom_presets';
const STORE_PREFS = 'prefs';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        db.createObjectStore(STORE_PHOTOS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_CUSTOM_PRESETS)) {
        db.createObjectStore(STORE_CUSTOM_PRESETS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_PREFS)) {
        db.createObjectStore(STORE_PREFS, {keyPath: 'key'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readPref<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_PREFS, 'readonly');
      const req = tx.objectStore(STORE_PREFS).get(key);
      req.onsuccess = () => resolve(req.result?.value !== undefined ? (req.result.value as T) : fallback);
      req.onerror = () => resolve(fallback);
    });
  } catch {
    return fallback;
  }
}

async function writePref<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_PREFS, 'readwrite');
      tx.objectStore(STORE_PREFS).put({key, value});
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore storage quota failure silently
  }
}

export async function getAllPhotos(): Promise<StudioPhoto[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const req = tx.objectStore(STORE_PHOTOS).getAll();
      req.onsuccess = () => {
        const list = (req.result as StudioPhoto[]).sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function savePhoto(photo: StudioPhoto): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    tx.objectStore(STORE_PHOTOS).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePhotoById(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    tx.objectStore(STORE_PHOTOS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCustomPresets(): Promise<PresetItem[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_PRESETS, 'readonly');
      const req = tx.objectStore(STORE_CUSTOM_PRESETS).getAll();
      req.onsuccess = () => resolve(req.result as PresetItem[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomPreset(preset: PresetItem): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CUSTOM_PRESETS, 'readwrite');
    tx.objectStore(STORE_CUSTOM_PRESETS).put(preset);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteCustomPresetById(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CUSTOM_PRESETS, 'readwrite');
    tx.objectStore(STORE_CUSTOM_PRESETS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const getFavoritePresetIds = () => readPref<string[]>('favorite_presets', []);
export const setFavoritePresetIds = (ids: string[]) => writePref('favorite_presets', ids);

export const getFavoriteCollectionIds = () =>
  readPref<FilterCategoryId[]>('favorite_collections', []);
export const setFavoriteCollectionIds = (ids: FilterCategoryId[]) =>
  writePref('favorite_collections', ids);

export const getRecentFilterIds = () => readPref<string[]>('recent_filters', []);
export const setRecentFilterIds = (ids: string[]) => writePref('recent_filters', ids.slice(0, 30));

export const getFilterStrengthMemory = () =>
  readPref<Record<string, number>>('filter_strength_memory', {});
export const setFilterStrengthMemory = (map: Record<string, number>) =>
  writePref('filter_strength_memory', map);

export const getPerformanceProfileSetting = () =>
  readPref<PerformanceProfileSetting>('performance_profile', 'auto');
export const setPerformanceProfileSetting = (val: PerformanceProfileSetting) =>
  writePref('performance_profile', val);
