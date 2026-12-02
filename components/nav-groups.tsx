"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { ChevronDownIcon } from "lucide-react";
import NavPending from "@/components/nav-pending";
import {
  NAV_SECTIONS, NAV_SECTION_LABELS, NAV_SECTION_TONE, isNavActive, type NavItem, type NavSection,
} from "@/components/nav-items";
import { cn } from "@/lib/utils";

// Collapsed groups are remembered per device. The group holding the current page always stays open.
const KEY = "ventti-nav-collapsed";
const EVENT = "ventti-nav-change";
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
}
function readCollapsed(): string {
  try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
function toggleCollapsed(section: NavSection) {
  const set = new Set(readCollapsed().split(",").filter(Boolean));
  if (set.has(section)) set.delete(section); else set.add(section);
  try { localStorage.setItem(KEY, [...set].join(",")); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(EVENT));
}

const TONES = {
  dark: {
    label: "text-slate-400 hover:text-slate-200",
    item: "text-slate-300 hover:text-white hover:bg-white/[0.05]",
    active: "bg-white/[0.09] text-white before:absolute before:-left-3 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-[var(--app-highlight,#FB923C)]",
  },
  light: {
    label: "text-muted-foreground hover:text-foreground",
    item: "text-foreground/80 hover:text-foreground hover:bg-muted",
    active: "bg-muted text-foreground font-semibold",
  },
};

/** Navigation as collapsible groups (Restaurante, Ventas y caja, Productos…), each with its own color. */
export default function NavGroups({ items, tone, onNavigate }: {
  items: NavItem[]; tone: "dark" | "light"; onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => "").split(",");
  const t = TONES[tone];

  return (
    <div className="space-y-3">
      {NAV_SECTIONS.map((section) => {
        const group = items.filter((i) => i.section === section);
        if (group.length === 0) return null;
        const label = NAV_SECTION_LABELS[section];
        const hasActive = group.some((i) => isNavActive(pathname, i.href));
        const open = !label || hasActive || !collapsed.includes(section);
        const color = tone === "dark" ? NAV_SECTION_TONE[section].onDark : NAV_SECTION_TONE[section].onLight;

        return (
          <div key={section}>
            {label && (
              <button type="button" onClick={() => toggleCollapsed(section)} aria-expanded={open}
                disabled={hasActive}
                className={cn("group/h mb-1 flex w-full items-center gap-2 rounded-md px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] transition-colors", t.label, hasActive && "cursor-default")}>
                <span className={cn("size-1.5 rounded-full", NAV_SECTION_TONE[section].dot)} />
                <span className="flex-1 text-left">{label}</span>
                {!hasActive && (
                  <ChevronDownIcon className={cn("size-3.5 transition-transform duration-200", !open && "-rotate-90")} />
                )}
              </button>
            )}
            <div className={cn("grid transition-[grid-template-rows] duration-200 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
              <div className="min-h-0 overflow-hidden">
                <div className="space-y-0.5">
                  {group.map(({ href, label: text, icon: Icon }) => {
                    const active = isNavActive(pathname, href);
                    return (
                      <Link key={href} href={href} onClick={onNavigate} tabIndex={open ? 0 : -1}
                        aria-current={active ? "page" : undefined}
                        className={cn("relative flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors duration-150",
                          active ? t.active : t.item)}>
                        <Icon className={cn("size-4 shrink-0", color)} />
                        <span className="flex-1">{text}</span>
                        <NavPending />
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
