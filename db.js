// IndexedDB wrapper untuk pembukuan
(function(global){
  const DB_NAME = 'pembukuan-db';
  const DB_VERSION = 2; // bump: add investasi store
  const STORE = 'entries';
  const STORE_INV = 'investasi';

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = req.result;
        // Main ledger store
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('tanggal', 'tanggal', { unique: false });
          store.createIndex('kategori', 'kategori', { unique: false });
          store.createIndex('uraian', 'uraian', { unique: false });
        }
        // Investasi store (v2)
        if (!db.objectStoreNames.contains(STORE_INV)) {
          const inv = db.createObjectStore(STORE_INV, { keyPath: 'id' });
          inv.createIndex('tanggal', 'tanggal', { unique: false });
          inv.createIndex('tipe', 'tipe', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function tx(db, mode='readonly', which=STORE) {
    return db.transaction(which, mode).objectStore(which);
  }

  async function getAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readonly', STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function put(entry) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readwrite', STORE).put(entry);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async function bulkAdd(list) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const store = tx(db, 'readwrite', STORE);
      let pending = list.length; if (!pending) return resolve();
      list.forEach(item => {
        const r = store.put(item);
        r.onerror = () => reject(r.error);
        r.onsuccess = () => { if (--pending === 0) resolve(); };
      });
    });
  }

  async function remove(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readwrite', STORE).delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async function clear() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readwrite', STORE).clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  // Investasi API
  async function investGetAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readonly', STORE_INV).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }
  async function investPut(entry) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readwrite', STORE_INV).put(entry);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }
  async function investRemove(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readwrite', STORE_INV).delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }
  async function investClear() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const req = tx(db, 'readwrite', STORE_INV).clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  global.PembukuanDB = { openDB, getAll, put, bulkAdd, remove, clear, investGetAll, investPut, investRemove, investClear };
})(window);
