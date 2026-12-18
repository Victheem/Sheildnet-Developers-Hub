import { AdminMediaListing, MediaPlacementLocation } from '../types';

const STORAGE_KEY = 'shieldnet_published_media_listings_v1';
const DB_NAME = 'shieldnet_admin_media_db';
const STORE_NAME = 'video_blobs';

export const PLACEMENT_LOCATION_OPTIONS: Array<{
  id: MediaPlacementLocation;
  label: string;
  description: string;
}> = [
  {
    id: 'HOME_HERO',
    label: 'Homepage Hero Slider',
    description: 'Appears in the main animated banner at the top of the home page.',
  },
  {
    id: 'HOME_FEATURED',
    label: 'Homepage Featured Showcase',
    description: 'Displays in the dedicated Featured Media & Listings strip on the home page.',
  },
  {
    id: 'PROPERTY_MARKET',
    label: 'Property Market (/market)',
    description: 'Publishes directly to the verified lands, houses & commercial marketplace.',
  },
  {
    id: 'EXPLORE_ESTATES',
    label: 'Estates Page (/estates)',
    description: 'Highlights inside the Master-Planned Estates catalog page.',
  },
  {
    id: 'ESTATE_DETAIL',
    label: 'Linked Estate Detail Page',
    description: 'Renders inside the chosen estate page alongside its gallery & walkthroughs.',
  },
  {
    id: 'PROPERTIES_INVENTORY',
    label: 'Properties Page (/properties)',
    description: 'Features in the Cadastral Properties inventory browser.',
  },
];

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveVideoBlob(blobKey: string, file: Blob): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(file, blobKey);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (err) {
    console.warn('Could not persist video blob to IndexedDB:', err);
  }
}

export async function getVideoBlobUrl(blobKey: string): Promise<string | null> {
  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(blobKey);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (blob instanceof Blob) {
      return URL.createObjectURL(blob);
    }
    return null;
  } catch {
    return null;
  }
}

export async function deleteVideoBlob(blobKey: string): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(blobKey);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Compresses & scales uploaded image files into crisp JPEG Data URLs
 * so multi-image galleries persist cleanly across sessions in localStorage.
 */
export function processImageFileToDataUrl(file: File, maxDim = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          resolve(compressed);
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function loadStoredMediaListingsSync(): AdminMediaListing[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistMediaListingsSync(listings: AdminMediaListing[]): void {
  if (typeof window === 'undefined') return;
  try {
    // Strip transient blob: URLs before writing JSON (they are re-hydrated from IndexedDB via blobKey)
    const serializable = listings.map((item) => ({
      ...item,
      videos: item.videos.map((v) => ({
        ...v,
        src: v.blobKey && v.src.startsWith('blob:') ? '' : v.src,
      })),
    }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch (err) {
    console.warn('Unable to write published listings to localStorage:', err);
  }
}

export async function hydrateListingVideos(
  listings: AdminMediaListing[]
): Promise<AdminMediaListing[]> {
  return Promise.all(
    listings.map(async (item) => {
      if (!item.videos.some((v) => v.blobKey && !v.src)) {
        return item;
      }
      const hydratedVideos = await Promise.all(
        item.videos.map(async (v) => {
          if (v.blobKey && !v.src) {
            const url = await getVideoBlobUrl(v.blobKey);
            return { ...v, src: url || '' };
          }
          return v;
        })
      );
      return {
        ...item,
        videos: hydratedVideos.filter((v) => Boolean(v.src)),
      };
    })
  );
}
