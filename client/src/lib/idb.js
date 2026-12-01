// Minimal IndexedDB wrapper with two stores:
//  - cache:   previously viewed data, stored with a cachedAt timestamp
//  - pending: reports waiting to be sent when the internet returns
const DB_NAME = 'quefore';
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('cache')) db.createObjectStore('cache');
      if (!db.objectStoreNames.contains('pending')) db.createObjectStore('pending', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(store, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const cacheSet = (key, data) =>
  run('cache', 'readwrite', (s) => s.put({ data, cachedAt: Date.now() }, key));

export const cacheGet = (key) => run('cache', 'readonly', (s) => s.get(key));

export const pendingAll = () => run('pending', 'readonly', (s) => s.getAll());

export const pendingAdd = (item) => run('pending', 'readwrite', (s) => s.put(item));

export const pendingDelete = (id) => run('pending', 'readwrite', (s) => s.delete(id));
