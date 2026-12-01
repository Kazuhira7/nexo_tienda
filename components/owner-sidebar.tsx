"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCartIcon, SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import UserMenu from "@/components/user-menu";
import NavPending from "@/components/nav-pending";
import { NAV_SECTION_LABELS, NAV_SECTION_TONE, isNavActive, visibleNavItems, type NavItem } from "@/components/nav-items";
import type { UserRole } from "@/types/database";
import { OrgBadge } from "@/components/org-badge";

const SIDEBAR_SECTIONS: NavItem["section"][] = ["main", "operations", "finance"];

interface Props {
  userName: string;
  orgName?: string;
  orgLogo?: string | null;
  modules:  readonly string[];
  role?:    UserRole;
}

export default function OwnerSidebar({ userName, orgName, orgLogo, modules, role = "owner" }: Props) {
  const pathname = usePathname();

  const isActive = (href: string) => isNavActive(pathname, href);

  // Dark navy rail: white text, the active item marked with an orange bar
  const linkClass = (href: string) =>
    `relative flex items-center gap-3 px-3 py-2 rounded-md text-[13.5px] font-medium transition-colors duration-150 ${
      isActive(href)
        ? "bg-white/[0.09] text-white before:absolute before:-left-3 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-brand-highlight"
        : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
    }`;

  // "/ventas/nueva" is the CTA button, not a list item
  const items = visibleNavItems(modules, role).filter((i) => i.href !== "/ventas/nueva");
  const sections = SIDEBAR_SECTIONS
    .map((section) => ({
      key:   section,
      label: NAV_SECTION_LABELS[section],
      items: items.filter((i) => i.section === section),
    }))
    .filter((s) => s.items.length > 0);

  return (
    <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-56 bg-brand-deep text-white z-40 dark:border-r dark:border-white/10">
      {/* Logo + org */}
      <div className="px-4 py-4 border-b border-white/10">
        <Link href={role === "owner" ? "/configuracion/marca" : "/"} className="block rounded-md -m-1.5 p-1.5 hover:bg-white/[0.05]"
          title={role === "owner" ? "Logo, colores y ticket" : undefined}>
          <OrgBadge orgName={orgName} orgLogo={orgLogo} tone="dark" />
        </Link>
      </div>

      {/* Botón Vender — CTA prominente */}
      {role === "owner" && modules.includes("pos") && (
        <div className="px-3 pt-4 pb-2">
          <Link href="/ventas/nueva">
            <Button
              variant="cta"
              className="w-full gap-2 font-semibold"
              size="default"
            >
              <ShoppingCartIcon className="size-4" />
              Nueva venta
            </Button>
          </Link>
        </div>
      )}

      {/* Navegación */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {sections.map((section) => (
          <div key={section.key}>
            {section.label && (
              <p className="flex items-center gap-2 text-[10.5px] font-semibold text-slate-400 uppercase tracking-[0.12em] px-3 mb-1.5">
                <span className={`size-1.5 rounded-full ${NAV_SECTION_TONE[section.key].dot}`} />
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={linkClass(href)}>
                  <Icon className={`size-4 shrink-0 ${NAV_SECTION_TONE[section.key].onDark}`} />
                  <span className="flex-1">{label}</span>
                  <NavPending />
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Fondo del sidebar */}
      <div className="border-t border-white/10 px-3 py-3 space-y-1">
        {role === "owner" && (
          <Link href="/configuracion" className={linkClass("/configuracion")}>
            <SettingsIcon className={`size-4 shrink-0 ${NAV_SECTION_TONE.account.onDark}`} />
            Configuración
          </Link>
        )}
        <div className="pt-1">
          <UserMenu userName={userName} orgName={orgName} showPersonal={role === "owner"} tone="dark" />
        </div>
      </div>
    </aside>
  );
}
