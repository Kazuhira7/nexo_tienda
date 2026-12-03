"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SlidersHorizontalIcon, PaletteIcon, QrCodeIcon, CreditCardIcon, MonitorCogIcon, WalletCardsIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SettingsSection { href: string; label: string; desc: string; icon: keyof typeof ICONS }

const ICONS = {
  general: SlidersHorizontalIcon, cobros: WalletCardsIcon, marca: PaletteIcon, carta: QrCodeIcon, suscripcion: CreditCardIcon, sistema: MonitorCogIcon,
};

/** Settings sections: a list on the left (desktop), scrollable tabs on top (phones). */
export default function SettingsNav({ sections }: { sections: SettingsSection[] }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/configuracion" ? pathname === href : pathname.startsWith(href));

  return (
    <nav aria-label="Secciones de configuración"
      className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:gap-0.5">
      {sections.map((s) => {
        const Icon = ICONS[s.icon];
        const on = active(s.href);
        return (
          <Link key={s.href} href={s.href} aria-current={on ? "page" : undefined}
            className={cn(
              "group flex min-h-11 items-center gap-2.5 rounded-md border text-sm font-medium transition-colors",
              "px-3 py-2 lg:min-h-0 lg:border-0",
              on ? "border-primary bg-primary/10 text-foreground lg:bg-muted" : "border-border bg-card text-foreground/80 hover:text-foreground lg:bg-transparent lg:hover:bg-muted/60",
            )}>
            <Icon className={cn("size-4 shrink-0", on ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
            <span className="lg:flex lg:flex-col">
              {s.label}
              <span className="hidden text-xs font-normal text-muted-foreground lg:block">{s.desc}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
