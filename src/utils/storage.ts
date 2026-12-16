import type { MotoCard } from '../types/moto';

const DB_NAME = 'motodex_db';
const DB_VERSION = 1;
const STORE_NAME = 'cards';
const LS_BACKUP_KEY = 'motodex_cards_backup_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('capturedAt', 'capturedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Error al abrir IndexedDB'));
  });
}

function readLocalStorageCards(): MotoCard[] {
  try {
    const raw = localStorage.getItem(LS_BACKUP_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MotoCard[]) : [];
  } catch {
    return [];
  }
}

function writeLocalStorageCards(cards: MotoCard[]): void {
  try {
    localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(cards));
  } catch {
    // Ignore quota errors on localStorage backup; IndexedDB keeps full photo data
  }
}

export async function loadAllCards(): Promise<MotoCard[]> {
  const lsCards = readLocalStorageCards();
  let idbCards: MotoCard[] = [];

  try {
    const db = await openDatabase();
    idbCards = await new Promise<MotoCard[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as MotoCard[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Use localStorage cards only
  }

  // Merge both stores cleanly without losing any existing card
  const mergedMap = new Map<string, MotoCard>();
  for (const card of lsCards) {
    if (card?.id) mergedMap.set(card.id, card);
  }
  for (const card of idbCards) {
    if (card?.id) mergedMap.set(card.id, card);
  }

  return Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
  );
}

export async function saveCardToStorage(card: MotoCard): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(card);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Continue to localStorage backup
  }

  const existingLs = readLocalStorageCards();
  const updatedLs = [card, ...existingLs.filter((item) => item.id !== card.id)];
  writeLocalStorageCards(updatedLs);
}

export async function deleteCardFromStorage(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Continue to localStorage backup
  }

  const existingLs = readLocalStorageCards();
  writeLocalStorageCards(existingLs.filter((item) => item.id !== id));
}

export async function compressImageFile(
  file: File | Blob,
  maxDimension = 800,
  quality = 0.8
): Promise<{ dataUrl: string; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo procesar la imagen en este navegador.');
    }

    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return { dataUrl, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function clearLocalCardsCache(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IndexedDB clear error
  }

  try {
    localStorage.removeItem(LS_BACKUP_KEY);
    localStorage.removeItem('motodex_progression_v1');
  } catch {
    // Ignore
  }
}

export async function clearAllLocalAppData(): Promise<void> {
  await clearLocalCardsCache();
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('motodex_') || key.startsWith('sb-'))) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}

export function saveOriginalPhotoToGallery(
  fileOrBlob: File | Blob,
  brand: string,
  model: string
): void {
  if (typeof document === 'undefined') return;
  try {
    const ext =
      fileOrBlob.type === 'image/png'
        ? 'png'
        : fileOrBlob.type === 'image/webp'
        ? 'webp'
        : 'jpg';
    const safeSlug = `${brand}-${model}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `motocromo-${safeSlug || 'moto'}-${timestamp}.${ext}`;

    const url = URL.createObjectURL(fileOrBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {
    // Ignore download fallback errors on restricted webviews
  }
}

