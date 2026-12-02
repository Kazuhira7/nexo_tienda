"use client";

import { useEffect } from "react";
import { RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Last-resort screen for an unexpected failure inside any page. It says what happened, what to do,
// and that nothing was lost. The technical message goes to the console, never to the person.
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <main className="flex min-h-[70svh] items-center justify-center px-5 py-16">
      <div className="w-full max-w-md space-y-5 text-center">
        <p className="font-receipt text-xs font-semibold uppercase tracking-[0.22em] text-brand-ember dark:text-brand-highlight">
          Algo salió mal
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-balance">No pudimos abrir esta pantalla</h1>
        <p className="text-muted-foreground text-pretty">
          Tus ventas y tus datos están guardados. Vuelve a intentarlo; si sigue igual, revisa tu conexión
          o recarga la página.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button variant="cta" className="h-12 px-6 text-base" onClick={() => retry()}>
            <RotateCcwIcon className="size-4" /> Intentar de nuevo
          </Button>
          <Button variant="outline" className="h-12 px-6 text-base" nativeButton={false} render={<Link href="/" />}>Ir al inicio</Button>
        </div>
        {error.digest && <p className="font-receipt text-xs text-muted-foreground">Código: {error.digest}</p>}
      </div>
    </main>
  );
}
