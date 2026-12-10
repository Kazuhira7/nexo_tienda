// Single navigation registry for the app shell (sidebar, mobile header, bottom nav).
// Items are filtered by enabled module and by auth role — never hardcode per business type.
import {
  LayoutDashboardIcon,
  ShoppingCartIcon,
  ReceiptIcon,
  PackageIcon,
  WalletIcon,
  UsersIcon,
  StoreIcon,
  UploadIcon,
  UserIcon,
  SettingsIcon,
  CalculatorIcon,
  UtensilsCrossedIcon,
  IdCardIcon,
  BookOpenIcon,
  LayoutGridIcon,
  BarChart3Icon,
  PrinterIcon,
  ScaleIcon,
  HandCoinsIcon,
  BanknoteArrowDownIcon,
  PackageCheckIcon,
} from "lucide-react";
import type { ModuleId, UserRole } from "@/types/database";

export type NavSection = "home" | "restaurant" | "sales" | "products" | "team" | "account";

export interface NavItem {
  href:     string;
  label:    string;
  icon:     typeof LayoutDashboardIcon;
  module?:  ModuleId;         // undefined = always visible
  roles?:   UserRole[];       // undefined = owner only
  section:  NavSection;
  mobile:   "primary" | "more";
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard",     label: "Inicio",         icon: LayoutDashboardIcon, section: "home",       mobile: "primary" },
  { href: "/ventas/nueva",  label: "Vender",         icon: ShoppingCartIcon,    section: "sales",      mobile: "primary", module: "pos" },
  // Restaurante
  { href: "/salon",         label: "Salón",          icon: UtensilsCrossedIcon, section: "restaurant", mobile: "primary", module: "restaurant", roles: ["owner", "terminal"] },
  // "/cocina" (pantalla de cocina, KDS) vuelve al menú cuando exista; hoy las comandas salen en «Impresión».
  // { href: "/cocina",        label: "Cocina",         icon: ChefHatIcon,         section: "restaurant", mobile: "primary", module: "kitchen",    roles: ["owner", "terminal"] },
  { href: "/menu",          label: "Menú",           icon: BookOpenIcon,        section: "restaurant", mobile: "more",    module: "restaurant" },
  { href: "/mesas",         label: "Mesas",          icon: LayoutGridIcon,      section: "restaurant", mobile: "more",    module: "restaurant" },
  { href: "/impresion",     label: "Impresión",      icon: PrinterIcon,         section: "restaurant", mobile: "more",    module: "restaurant", roles: ["owner", "terminal"] },
  // Ventas y caja
  { href: "/ventas",        label: "Ventas",         icon: ReceiptIcon,         section: "sales",      mobile: "primary", module: "pos" },
  { href: "/caja",          label: "Caja",           icon: CalculatorIcon,      section: "sales",      mobile: "more",    module: "cash" },
  { href: "/cuadre",        label: "Cuadre",         icon: ScaleIcon,           section: "sales",      mobile: "more",    module: "pos" },
  { href: "/gastos",        label: "Gastos",         icon: BanknoteArrowDownIcon, section: "sales",    mobile: "more" },
  { href: "/clientes",      label: "Clientes",       icon: UsersIcon,           section: "sales",      mobile: "more",    module: "customers" },
  { href: "/creditos",      label: "Créditos",       icon: HandCoinsIcon,       section: "sales",      mobile: "more",    module: "customers" },
  // Productos
  { href: "/inventario",    label: "Inventario",     icon: PackageIcon,         section: "products",   mobile: "primary", module: "inventory" },
  { href: "/importar",      label: "Importar desde Excel", icon: UploadIcon,       section: "products",   mobile: "more",    module: "inventory" },
  { href: "/marcas",        label: "Marcas",         icon: StoreIcon,           section: "products",   mobile: "more",    module: "brands" },
  { href: "/entregas",      label: "Entregas",       icon: PackageCheckIcon,    section: "products",   mobile: "more",    module: "brands" },
  // Equipo y reportes
  { href: "/reportes",      label: "Reportes",       icon: BarChart3Icon,       section: "team",       mobile: "more",    module: "restaurant" },
  { href: "/liquidaciones", label: "Liquidaciones",  icon: WalletIcon,          section: "team",       mobile: "more",    module: "settlements" },
  { href: "/equipo",        label: "Equipo",         icon: IdCardIcon,          section: "team",       mobile: "more",    module: "restaurant" },
  // Cuenta
  { href: "/perfil",        label: "Mi perfil",      icon: UserIcon,            section: "account",    mobile: "more" },
  { href: "/configuracion", label: "Configuración",  icon: SettingsIcon,        section: "account",    mobile: "more" },
];

/** Order of the collapsible groups in the sidebar and the phone menu. */
export const NAV_SECTIONS: NavSection[] = ["home", "restaurant", "sales", "products", "team"];

export const NAV_SECTION_LABELS: Record<NavSection, string | undefined> = {
  home:       undefined,
  restaurant: "Restaurante",
  sales:      "Ventas y caja",
  products:   "Productos",
  team:       "Equipo y reportes",
  account:    undefined,
};

export function visibleNavItems(modules: readonly string[], role: UserRole): NavItem[] {
  return NAV_ITEMS.filter(
    (i) =>
      (!i.module || modules.includes(i.module)) &&
      (i.roles ?? ["owner"]).includes(role)
  );
}

/** "/ventas/nueva" must not light up "/ventas"; "/dashboard" only matches exactly. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/ventas/nueva" || href === "/dashboard") return pathname === href;
  if (href === "/ventas") return pathname.startsWith("/ventas") && !pathname.startsWith("/ventas/nueva");
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** One color per group, so each area of the app is recognizable at a glance (dark sidebar / light menus). */
export const NAV_SECTION_TONE: Record<NavSection, { onDark: string; onLight: string; dot: string }> = {
  home:       { onDark: "text-slate-200",   onLight: "text-slate-600",   dot: "bg-slate-300" },
  restaurant: { onDark: "text-orange-300",  onLight: "text-orange-700",  dot: "bg-orange-400" },
  sales:      { onDark: "text-emerald-300", onLight: "text-emerald-700", dot: "bg-emerald-400" },
  products:   { onDark: "text-sky-300",     onLight: "text-sky-700",     dot: "bg-sky-400" },
  team:       { onDark: "text-violet-300",  onLight: "text-violet-600",  dot: "bg-violet-400" },
  account:    { onDark: "text-slate-300",   onLight: "text-slate-500",   dot: "bg-slate-400" },
};
