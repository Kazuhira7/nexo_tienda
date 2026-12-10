"use client";

// Caja sin conexión: guarda el catálogo en el equipo, deja en fila las ventas hechas sin internet
// y las sube solas al volver la conexión (sin duplicar: cada venta lleva su código de caja).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import * as idb from "@/lib/offline/idb";
import {
  applyLocalSale, isMissingOfflineSupport, isNetworkError, pendingFor, saleRpcArgs,
  type LocalProduct, type PendingSale,
} from "@/lib/offline/sales";

const PRODUCT_FIELDS = "id, code, name, price, stock_quantity, active, image_url, brands(name)";
const RETRY_MS = 30_000;

interface OfflineState {
  online: boolean;
  /** Ventas de esta sesión guardadas en el equipo, en orden. */
  pending: PendingSale[];
  syncing: boolean;
  /** Productos guardados para buscar sin internet. */
  catalog: LocalProduct[];
  catalogAt: string | null;
  markOffline: () => void;
  queueSale: (sale: Omit<PendingSale, "orgId" | "userId" | "attempts">) => Promise<void>;
  syncNow: () => Promise<void>;
  /** Vuelve a intentar las que la base rechazó (después de arreglar el cliente o la cuenta). */
  retryProblems: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
}

const Ctx = createContext<OfflineState | null>(null);

export function useOffline(): OfflineState | null {
  return useContext(Ctx);
}

export default function OfflineProvider({ orgId, children }: { orgId: string | null; children: React.ReactNode }) {
  const [online, setOnline] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [all, setAll] = useState<PendingSale[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [catalog, setCatalog] = useState<LocalProduct[]>([]);
  const [catalogAt, setCatalogAt] = useState<string | null>(null);
  const busy = useRef(false);

  const pending = useMemo(
    () => (orgId && userId ? pendingFor(all, orgId, userId) : []),
    [all, orgId, userId],
  );

  const reload = useCallback(async () => {
    setAll(await idb.getAll<PendingSale>("outbox").catch(() => []));
  }, []);

  // Guarda la pantalla de venta para abrirla sin internet (solo en la app publicada)
  useEffect(() => {
    if (!orgId || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => { /* sin caja sin conexión; el resto sigue igual */ });
  }, [orgId]);

  // Sesión guardada en el equipo (no pide internet) y lo que quedó de antes
  useEffect(() => {
    let alive = true;
    // Después del primer dibujo: la pantalla guardada se dibuja igual que la del servidor
    const first = setTimeout(() => { if (alive) setOnline(navigator.onLine); }, 0);
    createClient().auth.getSession().then(({ data }) => { if (alive) setUserId(data.session?.user.id ?? null); });
    (async () => {
      await reload();
      const meta = await idb.get<{ orgId: string; at: string }>("meta", "catalog").catch(() => undefined);
      if (!alive || !meta || meta.orgId !== orgId) return;
      setCatalog(await idb.getAll<LocalProduct>("catalog").catch(() => []));
      setCatalogAt(meta.at);
    })();
    return () => { alive = false; clearTimeout(first); };
  }, [orgId, reload]);

  const refreshCatalog = useCallback(async () => {
    if (!orgId) return;
    const supabase = createClient();
    const rows: LocalProduct[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("products").select(PRODUCT_FIELDS)
        .eq("active", true).order("id").range(from, from + 999);
      if (error) { if (isNetworkError(error)) setOnline(false); return; }
      rows.push(...((data ?? []) as unknown as LocalProduct[]));
      if (!data || data.length < 1000) break;
    }
    // Lo vendido sin conexión que aún no sube ya salió del estante
    const waiting = (await idb.getAll<PendingSale>("outbox").catch(() => [])).filter((s) => s.orgId === orgId);
    const fresh = applyLocalSale(rows, waiting.flatMap((s) => s.items));
    const at = new Date().toISOString();
    await idb.replaceAll("catalog", fresh);
    await idb.put("meta", { orgId, at }, "catalog");
    setCatalog(fresh);
    setCatalogAt(at);
  }, [orgId]);

  const syncNow = useCallback(async () => {
    if (busy.current || !orgId || !userId) return;
    const queue = pendingFor(await idb.getAll<PendingSale>("outbox").catch(() => []), orgId, userId)
      .filter((s) => !s.problem);
    if (!queue.length) return;
    busy.current = true;
    setSyncing(true);
    const supabase = createClient();
    try {
      for (const sale of queue) {
        const { error } = await supabase.rpc("register_sale", saleRpcArgs(sale, true));
        if (!error) { setOnline(true); await idb.remove("outbox", sale.clientId); continue; }
        if (isNetworkError(error)) { setOnline(false); break; }
        if (isMissingOfflineSupport(error)) break; // la base aún no se actualiza: queda guardada
        // La base dijo que no (cliente borrado, cuenta de transferencia quitada…): queda para revisar
        await idb.put("outbox", { ...sale, attempts: sale.attempts + 1, problem: error.message });
      }
    } finally {
      busy.current = false;
      setSyncing(false);
      await reload();
    }
  }, [orgId, userId, reload]);

  const queueSale = useCallback<OfflineState["queueSale"]>(async (sale) => {
    if (!orgId || !userId) throw new Error("Sin sesión");
    await idb.put("outbox", { ...sale, orgId, userId, attempts: 0 });
    const next = applyLocalSale(catalog, sale.items);
    await idb.replaceAll("catalog", next).catch(() => {});
    setCatalog(next);
    await reload();
  }, [orgId, userId, catalog, reload]);

  const markOffline = useCallback(() => setOnline(false), []);

  const retryProblems = useCallback(async () => {
    for (const sale of pending.filter((x) => x.problem)) {
      await idb.put("outbox", { ...sale, problem: undefined });
    }
    await syncNow();
  }, [pending, syncNow]);

  // Al volver la conexión, cada 30 s y al abrir: sube lo pendiente
  useEffect(() => {
    const goOnline = () => { setOnline(true); void syncNow(); };
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    const timer = setInterval(() => { if (navigator.onLine) void syncNow(); }, RETRY_MS);
    const first = setTimeout(() => void syncNow(), 0);
    return () => {
      clearTimeout(first);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      clearInterval(timer);
    };
  }, [syncNow]);

  const value = useMemo<OfflineState>(() => ({
    online, pending, syncing, catalog, catalogAt, markOffline, queueSale, syncNow, retryProblems, refreshCatalog,
  }), [online, pending, syncing, catalog, catalogAt, markOffline, queueSale, syncNow, retryProblems, refreshCatalog]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
