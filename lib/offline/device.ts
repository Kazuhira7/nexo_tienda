// Al cerrar sesión no queda nada del negocio en el equipo (catálogo, pantallas guardadas),
// salvo que haya ventas sin subir: esas no se pierden, primero tienen que subir.
import * as idb from "./idb";
import type { PendingSale } from "./sales";

export async function unsyncedSales(): Promise<number> {
  if (typeof indexedDB === "undefined") return 0;
  return (await idb.getAll<PendingSale>("outbox").catch(() => [])).length;
}

/** Devuelve un mensaje si no se puede cerrar sesión todavía; null si ya se limpió el equipo. */
export async function clearDeviceForSignOut(): Promise<string | null> {
  const n = await unsyncedSales();
  if (n > 0) {
    return n === 1
      ? "Hay 1 venta guardada en este equipo que no ha subido. Conéctate a internet y espera a que suba antes de cerrar sesión."
      : `Hay ${n} ventas guardadas en este equipo que no han subido. Conéctate a internet y espera a que suban antes de cerrar sesión.`;
  }
  await idb.wipe();
  if ("caches" in window) {
    for (const key of await caches.keys()) if (key.startsWith("ventti-")) await caches.delete(key);
  }
  return null;
}
