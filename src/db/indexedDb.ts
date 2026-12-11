import { LifeOSBackupPayload } from "../types/lifeos";

const DB_NAME = "lifeos_offline_db";
const DB_VERSION = 1;

export const STORE_NAMES = [
  "settings",
  "tasks",
  "timetable",
  "subjects",
  "exams",
  "scholarships",
  "transactions",
  "familyItems",
  "goals",
  "codingProgress",
  "codingProjects",
  "habits",
  "focusSessions",
  "notes",
  "diaryEntries",
  "voiceMemos",
  "vaultDocs",
  "reminders",
  "blobs",
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB not supported"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORE_NAMES) {
        if (!db.objectStoreNames.contains(name)) {
          const keyPath = name === "codingProgress" ? "skillId" : "id";
          db.createObjectStore(name, { keyPath });
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });

  return dbPromise;
}

export async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  try {
    const db = await openDB();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`lifeos_fallback_${storeName}`);
    return raw ? (JSON.parse(raw) as T[]) : [];
  }
}

export async function replaceStoreItems<T extends Record<string, unknown>>(
  storeName: StoreName,
  items: T[]
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(`lifeos_fallback_${storeName}`, JSON.stringify(items));
  }
}

export async function putSingleItem<T extends Record<string, unknown>>(
  storeName: StoreName,
  item: T
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await getAllFromStore<T>(storeName);
    const keyField = storeName === "codingProgress" ? "skillId" : "id";
    const filtered = existing.filter((x) => x[keyField] !== item[keyField]);
    filtered.push(item);
    localStorage.setItem(`lifeos_fallback_${storeName}`, JSON.stringify(filtered));
  }
}

export async function saveBlobRecord(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("blobs", "readwrite");
      tx.objectStore("blobs").put({ id, blob });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error("Failed to save binary blob in IndexedDB:", err);
  }
}

export async function getBlobRecord(id: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction("blobs", "readonly");
      const req = tx.objectStore("blobs").get(id);
      req.onsuccess = () => {
        const res = req.result as { id: string; blob: Blob } | undefined;
        resolve(res?.blob ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteBlobRecord(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("blobs", "readwrite");
      tx.objectStore("blobs").delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function clearAllStores(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([...STORE_NAMES], "readwrite");
      for (const name of STORE_NAMES) {
        tx.objectStore(name).clear();
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    for (const name of STORE_NAMES) {
      localStorage.removeItem(`lifeos_fallback_${name}`);
    }
  }
}

export async function restoreFromBackup(payload: LifeOSBackupPayload): Promise<void> {
  await replaceStoreItems("settings", [payload.settings as unknown as Record<string, unknown>]);
  await replaceStoreItems("tasks", (payload.tasks ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("timetable", (payload.timetable ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("subjects", (payload.subjects ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("exams", (payload.exams ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("scholarships", (payload.scholarships ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("transactions", (payload.transactions ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("familyItems", (payload.familyItems ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("goals", (payload.goals ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("codingProgress", (payload.codingProgress ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("codingProjects", (payload.codingProjects ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("habits", (payload.habits ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("focusSessions", (payload.focusSessions ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("notes", (payload.notes ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("diaryEntries", (payload.diaryEntries ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("voiceMemos", (payload.voiceMemos ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("vaultDocs", (payload.vaultDocs ?? []) as unknown as Record<string, unknown>[]);
  await replaceStoreItems("reminders", (payload.reminders ?? []) as unknown as Record<string, unknown>[]);
}
