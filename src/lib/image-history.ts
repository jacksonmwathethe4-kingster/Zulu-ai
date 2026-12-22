export type ImageHistoryEntry = {
  id: string;
  prompt: string;
  model: string;
  imageDataUrl: string;
  createdAt: number;
};

const DATABASE = "zulu-ai-local";
const STORE = "image-history";
const MAX_ITEMS = 12;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local image history."));
  });
}

export async function listImageHistory(): Promise<ImageHistoryEntry[]> {
  if (typeof indexedDB === "undefined") return [];
  const database = await openDatabase();
  try {
    const entries = await new Promise<ImageHistoryEntry[]>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readonly");
      const request = transaction.objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result as ImageHistoryEntry[]);
      request.onerror = () => reject(request.error || new Error("Could not read image history."));
    });
    return entries.sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_ITEMS);
  } finally {
    database.close();
  }
}

export async function saveImageHistory(entry: ImageHistoryEntry): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).put(entry);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Could not save image history."));
      transaction.onabort = () => reject(transaction.error || new Error("Image history save was interrupted."));
    });
    const entries = await listImageHistory();
    const expired = entries.slice(MAX_ITEMS);
    if (expired.length) {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(STORE, "readwrite");
        const store = transaction.objectStore(STORE);
        for (const item of expired) store.delete(item.id);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error("Could not trim image history."));
      });
    }
  } finally {
    database.close();
  }
}

export async function deleteImageHistory(id: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Could not delete image history."));
    });
  } finally {
    database.close();
  }
}
