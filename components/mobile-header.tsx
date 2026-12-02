"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import UserMenu from "@/components/user-menu";
import HelpButton from "@/components/help/help-button";
import { MenuIcon, ShoppingCartIcon } from "lucide-react";
import { visibleNavItems } from "@/components/nav-items";
import NavGroups from "@/components/nav-groups";
import type { UserRole } from "@/types/database";
import { OrgBadge } from "@/components/org-badge";

interface Props {
  userName: string;
  orgName?: string;
  orgLogo?: string | null;
  modules:  readonly string[];
  role?:    UserRole;
}

export default function MobileHeader({ userName, orgName, orgLogo, modules, role = "owner" }: Props) {
  const [open, setOpen] = useState(false);

  const links = visibleNavItems(modules, role).filter((i) => i.href !== "/perfil");
  const canSell = links.some((i) => i.href === "/ventas/nueva");

  return (
    <header className="lg:hidden sticky top-0 z-50 border-b bg-card shadow-sm h-14 flex items-center justify-between px-4">
      <Link href="/" className="min-w-0 flex-1 pr-2">
        <OrgBadge orgName={orgName} orgLogo={orgLogo} size="sm" />
      </Link>

      <div className="flex items-center gap-2">
        <HelpButton audience={role === "owner" ? "owner" : role === "brand" ? "brand" : "staff"} userName={userName} />
        <UserMenu userName={userName} orgName={orgName} showPersonal={role === "owner"} compact />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon" />}>
            <MenuIcon className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <div className="flex flex-col h-full">
              <div className="px-4 py-4 bg-[var(--app-sidebar,#0B1530)] text-white">
                <OrgBadge orgName={orgName} orgLogo={orgLogo} tone="dark" />
              </div>
              <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-3">
                {canSell && (
                  <Link href="/ventas/nueva" onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                    <ShoppingCartIcon className="size-4" /> Nueva venta
                  </Link>
                )}
                <NavGroups items={links.filter((i) => i.section !== "account" && i.href !== "/ventas/nueva")} tone="light" onNavigate={() => setOpen(false)} />
                <div className="border-t pt-3">
                  <NavGroups items={links.filter((i) => i.section === "account").map((i) => ({ ...i, section: "home" as const }))}
                    tone="light" onNavigate={() => setOpen(false)} />
                </div>
              </nav>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
