export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-40 bg-muted rounded-lg" />
          <div className="h-4 w-56 bg-muted rounded" />
        </div>
        {/* Period selector */}
        <div className="flex gap-2">
          <div className="size-11 bg-muted rounded-lg" />
          <div className="h-11 flex-1 sm:w-72 sm:flex-none bg-muted rounded-lg" />
          <div className="size-11 bg-muted rounded-lg" />
        </div>
      </div>

      {/* Brand cards */}
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border bg-card p-4 space-y-4">
            <div className="h-5 w-36 bg-muted rounded" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3">
              {[0, 1, 2, 3].map((j) => (
                <div key={j} className="space-y-1">
                  <div className="h-3 w-20 bg-muted rounded" />
                  <div className="h-5 w-24 bg-muted rounded" />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <div className="h-11 w-28 bg-muted rounded-lg" />
              <div className="h-11 w-24 bg-muted rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
