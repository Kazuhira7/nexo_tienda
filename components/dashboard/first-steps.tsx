import Link from "next/link";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

export interface FirstStep {
  title: string;
  hint: string;
  href: string;
  done: boolean;
}

// "Primeros pasos" on the owner's home: what to do on day one, in order, until everything is done.
// Shown only while a step is pending; each step links to the screen where it's done.
export default function FirstSteps({ steps }: { steps: FirstStep[] }) {
  const pending = steps.filter((s) => !s.done).length;
  if (pending === 0) return null;
  const next = steps.findIndex((s) => !s.done);

  return (
    <section aria-labelledby="first-steps" className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="first-steps" className="text-lg font-bold">Primeros pasos</h2>
        <p className="text-sm text-muted-foreground">{steps.length - pending} de {steps.length} listos</p>
      </div>
      <ol className="mt-3 divide-y">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Link href={s.href}
              className="flex min-h-14 items-center gap-3 py-2.5 text-left hover:bg-muted/50 -mx-2 px-2 rounded-lg transition-colors">
              <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                s.done ? "bg-primary text-primary-foreground" : i === next ? "border-2 border-primary text-primary" : "border text-muted-foreground"
              }`}>
                {s.done ? <CheckIcon className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold ${s.done ? "text-muted-foreground line-through" : ""}`}>{s.title}</span>
                {!s.done && <span className="block text-sm text-muted-foreground">{s.hint}</span>}
              </span>
              <span className="sr-only">{s.done ? "Listo" : "Pendiente"}</span>
              {!s.done && <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
