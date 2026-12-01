import Link from "next/link";
import { ChevronRightIcon, KeyRoundIcon, MessageCircleIcon, PrinterIcon, UsersIcon } from "lucide-react";
import { getOrgContext } from "@/lib/org-context";
import { whatsappUrl } from "@/lib/site";
import { pageTitle, BRAND } from "@/lib/brand";
import { DarkModeSwitch } from "@/components/theme-controls";

export const metadata = { title: pageTitle("Sistema") };

export default async function SistemaPage() {
  const { modules, timezone } = await getOrgContext();
  const restaurant = modules.includes("restaurant");
  const help = whatsappUrl("Hola, necesito ayuda con Ventti.");

  const links = [
    { href: "/perfil", icon: KeyRoundIcon, label: "Mi cuenta y contraseña", desc: "Tu nombre, correo y contraseña de acceso" },
    ...(restaurant ? [
      { href: "/equipo", icon: UsersIcon, label: "Equipo y PIN", desc: "Meseros, cocina y caja: cada uno con su PIN" },
      { href: "/impresion", icon: PrinterIcon, label: "Estación de impresión", desc: "Comandas automáticas a la impresora de cocina" },
    ] : []),
  ];

  return (
    <div className="max-w-2xl space-y-5">
      <section className="rounded-lg border bg-card p-5">
        <h2 className="mb-3 font-semibold">Este dispositivo</h2>
        <DarkModeSwitch />
      </section>

      <section className="divide-y rounded-lg border bg-card">
        {links.map(({ href, icon: Icon, label, desc }) => (
          <Link key={href} href={href} className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted"><Icon className="size-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{desc}</span>
            </span>
            <ChevronRightIcon className="size-4 text-muted-foreground" />
          </Link>
        ))}
      </section>

      <section className="rounded-lg border bg-card p-5 space-y-3">
        <h2 className="font-semibold">Soporte</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Zona horaria</dt><dd className="font-medium">{timezone}</dd></div>
          <div><dt className="text-muted-foreground">Desarrollado por</dt><dd className="font-medium">{BRAND.company}</dd></div>
        </dl>
        {help && (
          <a href={help} target="_blank" rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted">
            <MessageCircleIcon className="size-4" /> Escribir a soporte
          </a>
        )}
      </section>
    </div>
  );
}
