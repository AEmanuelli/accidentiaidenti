import { EXAMPLE_RECIPES } from '../data/exampleRecipes';
import type { CVData, CVVersion, GalleryPhoto, LoadedStoreData, Note, Recipe } from '../types';

const DB_NAME = 'son_univers_db';
const DB_STORE = 'kv';

let cachedDB: IDBDatabase | null = null;
let dbInitPromise: Promise<IDBDatabase | null> | null = null;

export function safeImgSrc(src: unknown): string {
  if (typeof src !== 'string') return '';
  return /^data:image\/(png|jpe?g|webp|gif|avif);base64,/i.test(src) ? src : '';
}

export function parseFrNum(value: string | number | null | undefined): number {
  return parseFloat(String(value ?? '').replace(',', '.').trim());
}

export function formatFrenchDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

function openDB(): Promise<IDBDatabase | null> {
  if (cachedDB) return Promise.resolve(cachedDB);
  if (dbInitPromise) return dbInitPromise;

  dbInitPromise = new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(DB_STORE)) {
          req.result.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = () => {
        cachedDB = req.result;
        resolve(cachedDB);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbInitPromise;
}

async function dbGet<T>(key: string): Promise<T | null> {
  const db = await openDB();
  if (!db) {
    try {
      const raw = localStorage.getItem(`su_${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function persistValue<T>(key: string, value: T): Promise<boolean> {
  const db = await openDB();
  if (!db) {
    try {
      localStorage.setItem(`su_${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function loadAllData(): Promise<LoadedStoreData> {
  const db = await openDB();

  const readWithMigration = async <T,>(key: string, fallback: T): Promise<T> => {
    let val: T | null = (await dbGet<T>(key)) as T | null;
    if (val === null) {
      try {
        const legacy = localStorage.getItem(`su_${key}`);
        if (legacy) {
          val = JSON.parse(legacy) as T;
          if (db) {
            await persistValue(key, val);
          }
        }
      } catch {
        // Ignore malformed legacy localStorage entries
      }
    }
    return val ?? fallback;
  };

  const [recipesRaw, notesRaw, photosRaw, cvRaw, cvVersionsRaw, lastBackup, exampleSeeded] =
    await Promise.all([
      readWithMigration<Recipe[]>('recipes', []),
      readWithMigration<Note[]>('notes', []),
      readWithMigration<GalleryPhoto[]>('photos', []),
      readWithMigration<CVData>('cv', {}),
      readWithMigration<CVVersion[]>('cvVersions', []),
      readWithMigration<string | null>('lastBackup', null),
      readWithMigration<boolean>('recipesExampleSeededV1', false),
    ]);

  let recipes = Array.isArray(recipesRaw)
    ? recipesRaw.map((r) => ({ ...r, photo: safeImgSrc(r.photo) }))
    : [];

  if (!exampleSeeded && recipes.length === 0) {
    recipes = EXAMPLE_RECIPES;
    await Promise.all([
      persistValue('recipes', recipes),
      persistValue('recipesExampleSeededV1', true),
    ]);
  } else if (!exampleSeeded) {
    await persistValue('recipesExampleSeededV1', true);
  }

  return {
    recipes,
    notes: Array.isArray(notesRaw) ? notesRaw : [],
    photos: Array.isArray(photosRaw)
      ? photosRaw.filter((p) => Boolean(safeImgSrc(p.data))).map((p) => ({ ...p, data: safeImgSrc(p.data) }))
      : [],
    cv: cvRaw && typeof cvRaw === 'object' ? cvRaw : {},
    cvVersions: Array.isArray(cvVersionsRaw) ? cvVersionsRaw : [],
    lastBackup: typeof lastBackup === 'string' ? lastBackup : null,
    usingIndexedDB: Boolean(db),
  };
}

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Nun se pò leggere'));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('St’immagine nun è bona'));
    img.src = src;
  });
}

export async function compressImage(
  file: File,
  maxDim = 1400,
  quality = 0.82
): Promise<string> {
  const raw = await readFileAsDataURL(file);
  const img = await loadImage(raw);
  const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
  if (ratio === 1 && file.type === 'image/jpeg' && file.size < 350_000) {
    return raw;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * ratio));
  canvas.height = Math.max(1, Math.round(img.height * ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) return raw;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9àâäéèêëïîôùûüç_-]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'foto'
  );
}
