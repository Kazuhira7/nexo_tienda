import Link from "next/link";
import { BrandIcon, BrandName, CompanyCredit } from "@/components/brand-logo";
import { LEGAL } from "@/lib/legal";
import type { LegalSection } from "@/components/legal/documents";

const DOCS = [
  { href: "/terminos", label: "Términos y Condiciones" },
  { href: "/privacidad", label: "Política de Privacidad" },
  { href: "/contrato", label: "Contrato de Servicio" },
];

/** Readable long-form page for a legal document, with a numbered index. */
export function LegalDocument({ sections, numbered = true }: { sections: LegalSection[]; numbered?: boolean }) {
  return (
    <div className="space-y-8">
      <nav aria-label="Contenido" className="rounded-lg border bg-card p-4 text-sm">
        <p className="mb-2 font-semibold">Contenido</p>
        <ol className="grid gap-1 sm:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.title}><a href={`#s${i + 1}`} className="text-muted-foreground hover:text-foreground">{numbered ? `${i + 1}. ` : ""}{s.title}</a></li>
          ))}
        </ol>
      </nav>
      {sections.map((s, i) => (
        <section key={s.title} id={`s${i + 1}`} className="scroll-mt-20">
          <h2 className="text-lg font-bold">{numbered ? `${i + 1}. ` : ""}{s.title}</h2>
          <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-foreground/85 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
            {s.body}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function LegalPage({ title, version, children }: { title: string; version: string; children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <BrandIcon className="size-8 rounded-lg" />
            <BrandName className="text-2xl" />
          </Link>
          <Link href="/login" className="whitespace-nowrap rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-muted">Iniciar sesión</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10">
        <p className="text-sm font-medium text-primary">Documentos legales</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Versión {version} · Actualizado el {LEGAL.updated}</p>
        <div className="mt-8">{children}</div>
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <nav className="flex flex-wrap gap-x-4 gap-y-1">
            {DOCS.map((d) => <Link key={d.href} href={d.href} className="hover:text-foreground">{d.label}</Link>)}
          </nav>
          <CompanyCredit strong="font-medium text-foreground/80" />
        </div>
      </footer>
    </div>
  );
}
