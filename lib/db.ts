/**
 * A deliberately small IndexedDB wrapper: two keys, no schema migrations, no
 * dependencies. Everything lives on the reader's device; nothing is uploaded.
 */

const DATABASE = "marginalia";
const STORE = "kv";

let connection: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser has no IndexedDB."));
  }
  if (!connection) {
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not open storage."));
    });
  }
  return connection;
}

async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = database.transaction(STORE, mode);
    const request = run(tx.objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Storage request failed."));
  });
}

export async function readKey<T>(key: string): Promise<T | null> {
  const value = await transaction<T | undefined>("readonly", (store) => store.get(key));
  return value ?? null;
}

export async function writeKey(key: string, value: unknown): Promise<void> {
  await transaction("readwrite", (store) => store.put(value, key));
}

export async function clearAll(): Promise<void> {
  await transaction("readwrite", (store) => store.clear());
}
