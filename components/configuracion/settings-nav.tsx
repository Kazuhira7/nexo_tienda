"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SlidersHorizontalIcon, PaletteIcon, QrCodeIcon, CreditCardIcon, MonitorCogIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SettingsSection { href: string; label: string; desc: string; icon: keyof typeof ICONS }

const ICONS = {
  general: SlidersHorizontalIcon, marca: PaletteIcon, carta: QrCodeIcon, suscripcion: CreditCardIcon, sistema: MonitorCogIcon,
};

/** Settings sections: a list on the left (desktop), scrollable tabs on top (phones). */
export default function SettingsNav({ sections }: { sections: SettingsSection[] }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/configuracion" ? pathname === href : pathname.startsWith(href));

  return (
    <nav aria-label="Secciones de configuración"
      className="-mx-4 flex gap-1 overflow-x-auto border-b px-4 pb-px [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:border-b-0 lg:px-0">
      {sections.map((s) => {
        const Icon = ICONS[s.icon];
        const on = active(s.href);
        return (
          <Link key={s.href} href={s.href} aria-current={on ? "page" : undefined}
            className={cn(
              "group flex shrink-0 items-center gap-2.5 whitespace-nowrap text-sm font-medium transition-colors",
              "border-b-2 px-2.5 py-2.5 lg:rounded-md lg:border-b-0 lg:px-3 lg:py-2",
              on ? "border-primary text-foreground lg:bg-muted" : "border-transparent text-muted-foreground hover:text-foreground lg:hover:bg-muted/60",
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
