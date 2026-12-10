// Copia local de la caja (IndexedDB): el catálogo para buscar sin internet y la fila de ventas
// que aún no suben. Sin librerías: tres almacenes y operaciones de una sola llamada.
const DB_NAME = "ventti-sin-conexion";
const VERSION = 1;
export type StoreName = "catalog" | "outbox" | "meta";

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("catalog")) db.createObjectStore("catalog", { keyPath: "id" });
      if (!db.objectStoreNames.contains("outbox")) db.createObjectStore("outbox", { keyPath: "clientId" });
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { opening = null; reject(req.error); };
  });
  return opening;
}

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function store(name: StoreName, mode: IDBTransactionMode) {
  return (await open()).transaction(name, mode).objectStore(name);
}

export async function getAll<T>(name: StoreName): Promise<T[]> {
  return done((await store(name, "readonly")).getAll() as IDBRequest<T[]>);
}

export async function get<T>(name: StoreName, key: string): Promise<T | undefined> {
  return done((await store(name, "readonly")).get(key) as IDBRequest<T | undefined>);
}

export async function put(name: StoreName, value: unknown, key?: string): Promise<void> {
  await done((await store(name, "readwrite")).put(value, key));
}

export async function remove(name: StoreName, key: string): Promise<void> {
  await done((await store(name, "readwrite")).delete(key));
}

/** Replaces a whole store in one transaction (the catalog after a fresh download). */
export async function replaceAll(name: StoreName, values: unknown[]): Promise<void> {
  const tx = (await open()).transaction(name, "readwrite");
  const s = tx.objectStore(name);
  s.clear();
  for (const v of values) s.put(v);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Al cerrar sesión: nada del negocio queda en el equipo. */
export async function wipe(): Promise<void> {
  if (opening) (await opening.catch(() => null))?.close();
  opening = null;
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}
