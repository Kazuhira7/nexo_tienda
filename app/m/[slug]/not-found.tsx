import Link from "next/link";
import { BrandIcon } from "@/components/brand-logo";

// Public page of a business (menu or catalog) that doesn't exist or isn't published.
export default function PublicPageNotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-[#F7F6F3] px-6 text-center text-neutral-900">
      <div className="max-w-sm space-y-3">
        <BrandIcon className="mx-auto size-14 rounded-2xl" />
        <h1 className="font-heading text-2xl font-bold">Esta página no está disponible</h1>
        <p className="text-neutral-600">
          Puede que el negocio todavía no la haya publicado o que el enlace esté incompleto. Pídele al negocio su enlace o su código QR.
        </p>
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-neutral-600 underline-offset-4 hover:underline">Ir al inicio</Link>
      </div>
    </main>
  );
}
