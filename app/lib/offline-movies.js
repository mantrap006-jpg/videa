const DB_NAME = "videa-offline-library";
const STORE_NAME = "movies";

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("Offline storage is not available in this browser."));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open offline storage."));
  });
}

async function withStore(mode, action) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const request = action(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Offline storage operation failed."));
    tx.oncomplete = () => db.close();
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

export function saveOfflineMovie(movie, blob) {
  return withStore("readwrite", store => store.put({ ...movie, blob, downloadedAt: Date.now() }));
}
export function getOfflineMovie(id) {
  return withStore("readonly", store => store.get(id));
}
export function listOfflineMovies() {
  return withStore("readonly", store => store.getAll());
}
export function removeOfflineMovie(id) {
  return withStore("readwrite", store => store.delete(id));
}
