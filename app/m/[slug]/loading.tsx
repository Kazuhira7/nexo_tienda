// While the public menu or catalog loads: the shape of the page (hero + cards), no spinner.
export default function PublicPageLoading() {
  return (
    <div className="min-h-svh bg-[#F7F6F3]" aria-busy="true" aria-label="Cargando">
      <div className="h-40 animate-pulse bg-neutral-300/70" />
      <div className="mx-auto max-w-5xl space-y-4 px-5 py-6">
        <div className="h-12 animate-pulse rounded-xl bg-white" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="space-y-2 rounded-xl bg-white p-2">
              <div className="aspect-square animate-pulse rounded-lg bg-neutral-200" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-neutral-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
