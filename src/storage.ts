import { State, demo } from "./data";
const legacy = "radiofolio-preview-1";
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("radiofolio-inventory", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("collection");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function persist(state: State) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("collection", "readwrite");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      tx.objectStore("collection").put(state, "active");
    });
  } finally {
    db.close();
  }
}
export async function restore(): Promise<State> {
  const db = await database();
  try {
    const stored = await new Promise<State | undefined>((resolve, reject) => {
      const q = db
        .transaction("collection")
        .objectStore("collection")
        .get("active");
      q.onsuccess = () => resolve(q.result);
      q.onerror = () => reject(q.error);
    });
    if (stored) return stored;
    const raw = localStorage.getItem(legacy);
    if (!raw) return demo;
    const state = JSON.parse(raw);
    if (!Array.isArray(state.radios) || !Array.isArray(state.programs))
      throw Error("Invalid collection");
    await persist(state);
    localStorage.removeItem(legacy);
    return state;
  } finally {
    db.close();
  }
}
