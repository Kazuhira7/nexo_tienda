import { getOrgContext } from "@/lib/org-context";
import SettingsNav, { type SettingsSection } from "@/components/configuracion/settings-nav";

export default async function ConfiguracionLayout({ children }: { children: React.ReactNode }) {
  const { modules } = await getOrgContext();
  const restaurant = modules.includes("restaurant");

  const sections: SettingsSection[] = [
    { href: "/configuracion",             label: "General",            desc: "Nombre, moneda y cobros",    icon: "general" },
    ...(modules.includes("pos")
      ? [{ href: "/configuracion/cobros", label: "Cobros", desc: "Cuentas y comisión del POS", icon: "cobros" as const }]
      : []),
    { href: "/configuracion/marca",       label: "Marca y ticket",     desc: "Logo, color y recibos",      icon: "marca" },
    { href: "/configuracion/carta",       label: restaurant ? "Carta digital y QR" : "Página pública y QR",
      desc: restaurant ? "Menú público y tarjetas" : "Tus productos en internet", icon: "carta" },
    { href: "/configuracion/suscripcion", label: "Suscripción",        desc: "Tu plan y pagos",            icon: "suscripcion" },
    { href: "/configuracion/sistema",     label: "Sistema",            desc: "Dispositivo y soporte",      icon: "sistema" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configuración</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Todo lo de tu negocio y del sistema, en un solo lugar.</p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0 lg:sticky lg:top-6"><SettingsNav sections={sections} /></div>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
