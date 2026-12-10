export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Cargando entregas">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-40 rounded-lg bg-muted" />
          <div className="h-4 w-72 max-w-full rounded bg-muted" />
        </div>
        <div className="h-11 w-full rounded-lg bg-muted sm:w-56" />
      </div>
      <div className="divide-y rounded-xl border bg-card">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2 px-4 py-3.5">
            <div className="h-4 w-48 rounded bg-muted" />
            <div className="h-3 w-64 max-w-full rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
