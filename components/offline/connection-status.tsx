"use client";

// Aviso de la caja sin conexión: aparece solo cuando hay algo que saber
// (sin internet, ventas por subir o una venta que la base rechazó). Con todo al día no ocupa espacio.
import { CloudOffIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { useOffline } from "@/components/offline/offline-provider";
import { pendingLabel } from "@/lib/offline/sales";

export default function ConnectionStatus() {
  const state = useOffline();
  if (!state) return null;
  const { online, pending, syncing, syncNow, retryProblems } = state;
  const problems = pending.filter((s) => s.problem);
  const waiting = pending.length - problems.length;
  if (online && pending.length === 0) return null;

  const action = "min-h-11 shrink-0 rounded-md border border-current/30 px-3 text-sm font-semibold hover:bg-current/10 disabled:opacity-60";

  return (
    <div role="status" aria-live="polite"
      className="border-b bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-100 print:hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
        {problems.length > 0
          ? <TriangleAlertIcon className="size-4 shrink-0" aria-hidden />
          : online ? <RefreshCwIcon className={`size-4 shrink-0 ${syncing ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden />
          : <CloudOffIcon className="size-4 shrink-0" aria-hidden />}
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-semibold">
            {!online ? "Sin conexión" : syncing ? "Subiendo ventas" : problems.length ? "Una venta necesita revisión" : "Conexión de vuelta"}
          </span>
          {waiting > 0 && <> · {pendingLabel(waiting)}</>}
          {!online && waiting === 0 && problems.length === 0 && <> · puedes seguir vendiendo</>}
          {problems.length > 0 && (
            <span className="block text-xs">
              {problems.length === 1 ? "La base no aceptó 1 venta" : `La base no aceptó ${problems.length} ventas`}: {problems[0].problem}.
              {" "}Arregla el dato y toca Reintentar; la venta sigue guardada en este equipo.
            </span>
          )}
        </p>
        {problems.length > 0 && online && (
          <button type="button" className={action} onClick={() => void retryProblems()} disabled={syncing}>Reintentar</button>
        )}
        {problems.length === 0 && online && waiting > 0 && !syncing && (
          <button type="button" className={action} onClick={() => void syncNow()}>Subir ahora</button>
        )}
      </div>
    </div>
  );
}
