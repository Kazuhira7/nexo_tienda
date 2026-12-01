"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import UserMenu from "@/components/user-menu";
import { MenuIcon } from "lucide-react";
import { isNavActive, visibleNavItems } from "@/components/nav-items";
import NavPending from "@/components/nav-pending";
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
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => isNavActive(pathname, href);
  const links = visibleNavItems(modules, role).filter((i) => i.href !== "/perfil");

  return (
    <header className="lg:hidden sticky top-0 z-50 border-b bg-card shadow-sm h-14 flex items-center justify-between px-4">
      <Link href="/" className="min-w-0 flex-1 pr-2">
        <OrgBadge orgName={orgName} orgLogo={orgLogo} size="sm" />
      </Link>

      <div className="flex items-center gap-2">
        <UserMenu userName={userName} orgName={orgName} showPersonal={role === "owner"} compact />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon" />}>
            <MenuIcon className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <div className="flex flex-col h-full">
              <div className="px-4 py-5 border-b bg-muted/30">
                <OrgBadge orgName={orgName} orgLogo={orgLogo} />
              </div>
              <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
                {links.map(({ href, label, icon: Icon }) => {
                  const cta = href === "/ventas/nueva";
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        cta
                          ? "bg-accent text-white hover:bg-accent/90 mt-2 mb-2"
                          : isActive(href)
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="flex-1">{cta ? "Nueva venta" : label}</span>
                      <NavPending />
                    </Link>
                  );
                })}
              </nav>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
