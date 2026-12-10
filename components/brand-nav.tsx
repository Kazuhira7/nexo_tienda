"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  MenuIcon,
  LayoutDashboardIcon,
  PackageIcon,
  ReceiptIcon,
  WalletIcon,
  UserIcon,
  PackageCheckIcon,
} from "lucide-react";
import ThemeControls from "@/components/theme-controls";
import HelpButton from "@/components/help/help-button";
import { OrgBadge } from "@/components/org-badge";
import { BRAND } from "@/lib/brand";

const NAV_LINKS = [
  { href: "/mi-tienda",     label: "Inicio",        icon: LayoutDashboardIcon },
  { href: "/mi-inventario", label: "Mi inventario", icon: PackageIcon },
  { href: "/mis-entregas",  label: "Entregas",      icon: PackageCheckIcon },
  { href: "/mis-ventas",    label: "Mis ventas",    icon: ReceiptIcon },
  { href: "/mi-cuenta",     label: "Mi cuenta",     icon: WalletIcon },
  { href: "/mi-perfil",     label: "Mi perfil",     icon: UserIcon },
];

export default function BrandNav({
  brandName,
  userName,
  storeName,
  storeLogo,
}: {
  brandName: string;
  userName: string;
  /** The collective the brand sells in: its identity leads the header, ventti stays small. */
  storeName?: string;
  storeLogo?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const linkClass = (href: string) =>
    `flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-primary/10 text-primary"
        : "text-muted-foreground hover:text-foreground hover:bg-muted"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b bg-card shadow-sm">
      <div className="container max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/mi-tienda" className="min-w-0">
            <OrgBadge orgName={storeName || BRAND.displayName} orgLogo={storeLogo} size="sm" />
          </Link>
          <span className="hidden sm:block text-sm text-muted-foreground break-words">{brandName}</span>
        </div>

        {/* Nav desktop */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={linkClass(href)}>
              <Icon className="size-3.5" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <HelpButton variant="header" audience="brand" vertical="colectivo" userName={userName} orgName={brandName} />
          <ThemeControls />
          <span className="text-sm text-muted-foreground truncate max-w-[120px]">{userName}</span>
          <Button variant="outline" size="sm" onClick={handleLogout}>Salir</Button>
        </div>

        {/* Hamburger móvil */}
        <div className="flex items-center gap-1 lg:hidden">
        <HelpButton audience="brand" vertical="colectivo" userName={userName} orgName={brandName} />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden" />}>
            <MenuIcon className="size-5" />
          </SheetTrigger>
          <SheetContent side="right" className="w-64 p-0">
            <div className="flex flex-col h-full">
              <div className="px-4 py-4 border-b">
                <OrgBadge orgName={storeName || BRAND.displayName} orgLogo={storeLogo} size="sm" />
                <p className="text-sm font-medium mt-0.5">{brandName}</p>
                <p className="text-xs text-muted-foreground truncate">{userName}</p>
              </div>
              <nav className="flex-1 py-3 px-3 space-y-1">
                {NAV_LINKS.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    className={`block ${linkClass(href)}`}
                  >
                    <Icon className="size-4" />
                    {label}
                  </Link>
                ))}
              </nav>
              <div className="px-4 py-4 border-t">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => { setOpen(false); handleLogout(); }}
                >
                  Salir
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
        </div>
      </div>
    </header>
  );
}
