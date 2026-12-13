import type { MemeProject, SavedSticker, StickerPack } from '../types/flowmeme';

const DB_NAME = 'flowmeme-local-db';
const DB_VERSION = 1;

const STORE_PROJECTS = 'projects';
const STORE_STICKERS = 'stickers';
const STORE_PACKS = 'packs';
const STORE_META = 'meta';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_STICKERS)) {
        db.createObjectStore(STORE_STICKERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PACKS)) {
        db.createObjectStore(STORE_PACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Erro ao abrir armazenamento local.'));
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function putInStore<T>(storeName: string, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFromStore(storeName: string, key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Projects
export async function listProjects(): Promise<MemeProject[]> {
  try {
    const items = await getAllFromStore<MemeProject>(STORE_PROJECTS);
    return items.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function getProject(id: string): Promise<MemeProject | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).get(id);
      req.onsuccess = () => resolve((req.result as MemeProject) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveProject(project: MemeProject): Promise<void> {
  await putInStore(STORE_PROJECTS, project);
}

export async function deleteProject(id: string): Promise<void> {
  await deleteFromStore(STORE_PROJECTS, id);
}

// Stickers
export async function listStickers(): Promise<SavedSticker[]> {
  try {
    const items = await getAllFromStore<SavedSticker>(STORE_STICKERS);
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function getSticker(id: string): Promise<SavedSticker | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_STICKERS, 'readonly');
      const req = tx.objectStore(STORE_STICKERS).get(id);
      req.onsuccess = () => resolve((req.result as SavedSticker) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveSticker(sticker: SavedSticker): Promise<void> {
  await putInStore(STORE_STICKERS, sticker);
}

export async function deleteSticker(id: string): Promise<void> {
  await deleteFromStore(STORE_STICKERS, id);
}

// Sticker Packs
export async function listPacks(): Promise<StickerPack[]> {
  try {
    const items = await getAllFromStore<StickerPack>(STORE_PACKS);
    return items.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function savePack(pack: StickerPack): Promise<void> {
  await putInStore(STORE_PACKS, pack);
}

export async function deletePack(id: string): Promise<void> {
  await deleteFromStore(STORE_PACKS, id);
}

// Favorites, Recent Templates & Real Usage Counts
interface MetaRecord<T = string[]> {
  key: string;
  value: T;
}

export async function getFavoriteIds(): Promise<string[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('favorites');
      req.onsuccess = () => resolve((req.result as MetaRecord<string[]> | undefined)?.value || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function toggleFavoriteId(templateId: string): Promise<string[]> {
  const current = await getFavoriteIds();
  const next = current.includes(templateId)
    ? current.filter((id) => id !== templateId)
    : [templateId, ...current];
  await putInStore<MetaRecord<string[]>>(STORE_META, { key: 'favorites', value: next });
  return next;
}

export async function getRecentTemplateIds(): Promise<string[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('recentTemplates');
      req.onsuccess = () => resolve((req.result as MetaRecord<string[]> | undefined)?.value || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function recordRecentTemplateId(templateId: string): Promise<void> {
  try {
    const current = await getRecentTemplateIds();
    const next = [templateId, ...current.filter((id) => id !== templateId)].slice(0, 12);
    await putInStore<MetaRecord<string[]>>(STORE_META, { key: 'recentTemplates', value: next });
    await incrementTemplateUsage(templateId);
  } catch {
    // ignore storage quota failure
  }
}

export async function getTemplateUsageCounts(): Promise<Record<string, number>> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('templateUsage');
      req.onsuccess = () =>
        resolve((req.result as MetaRecord<Record<string, number>> | undefined)?.value || {});
      req.onerror = () => resolve({});
    });
  } catch {
    return {};
  }
}

export async function incrementTemplateUsage(templateId: string): Promise<void> {
  try {
    const counts = await getTemplateUsageCounts();
    counts[templateId] = (counts[templateId] || 0) + 1;
    await putInStore<MetaRecord<Record<string, number>>>(STORE_META, {
      key: 'templateUsage',
      value: counts,
    });
  } catch {
    // ignore storage quota failure
  }
}

export async function clearAllLocalData(): Promise<void> {
  const db = await openDB();
  const stores = [STORE_PROJECTS, STORE_STICKERS, STORE_PACKS, STORE_META];
  await Promise.all(
    stores.map(
      (storeName) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        })
    )
  );
}
