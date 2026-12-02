import Link from "next/link";
import { BrandIcon } from "@/components/brand-logo";

/** The business's public page could not be loaded (connection or server problem): say so and offer a retry. */
export function PublicError({ retryHref }: { retryHref: string }) {
  return (
    <main className="grid min-h-svh place-items-center bg-[#F7F6F3] px-6 text-center text-neutral-900">
      <div role="alert" className="max-w-sm space-y-3">
        <BrandIcon className="mx-auto size-14 rounded-2xl" />
        <h1 className="font-heading text-2xl font-bold">No pudimos cargar esta página</h1>
        <p className="text-neutral-700">Revisa tu conexión e intenta de nuevo en un momento.</p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {/* Plain <a>: a full reload asks the server again. */}
          <a href={retryHref}
            className="inline-flex min-h-11 items-center rounded-lg bg-neutral-900 px-5 text-sm font-semibold text-white hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900">
            Reintentar
          </a>
          <Link href="/" className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-neutral-700 underline-offset-4 hover:underline">
            Ir al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
