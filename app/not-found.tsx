import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Página no encontrada" };

// Unknown address or a record that doesn't exist (or isn't yours).
export default function NotFound() {
  return (
    <main className="flex min-h-[70svh] items-center justify-center px-5 py-16">
      <div className="w-full max-w-md space-y-5 text-center">
        <p className="font-receipt text-xs font-semibold uppercase tracking-[0.22em] text-brand-ember dark:text-brand-highlight">
          Error 404
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-balance">No encontramos esta página</h1>
        <p className="text-muted-foreground text-pretty">
          Puede que el enlace esté incompleto o que ya no exista. Vuelve al inicio y sigue desde ahí.
        </p>
        <Button variant="cta" className="h-12 px-6 text-base" nativeButton={false} render={<Link href="/" />}>
          <ArrowLeftIcon className="size-4" /> Volver al inicio
        </Button>
      </div>
    </main>
  );
}
