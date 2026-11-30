import Link from "next/link";
import { BrandIcon } from "@/components/brand-logo";

export default function MenuNotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-[#F7F6F3] px-6 text-center text-neutral-900">
      <div className="max-w-sm space-y-3">
        <BrandIcon className="mx-auto size-14 rounded-2xl" />
        <h1 className="font-heading text-2xl font-bold">Este menú no está disponible</h1>
        <p className="text-neutral-500">Puede que el negocio aún no lo haya publicado. Pide la carta a tu mesero.</p>
        <Link href="/" className="inline-block pt-2 text-sm font-medium text-neutral-500 underline-offset-4 hover:underline">Ir al inicio</Link>
      </div>
    </main>
  );
}
