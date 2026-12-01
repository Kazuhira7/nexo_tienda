"use client";

import { useSyncExternalStore } from "react";
import { SunIcon, MoonIcon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// One look for the whole product (Ventti colors + the business's own color). The only per-device
// preference left is dark mode, saved in localStorage and read as an external store.
const KEY = "nexo-dark";
const CHANGE_EVENT = "nexo-theme-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function readDark(): boolean {
  try { return localStorage.getItem(KEY) === "true"; } catch { return false; }
}
export function setDarkMode(on: boolean) {
  try { localStorage.setItem(KEY, String(on)); } catch { /* private mode: this page only */ }
  document.documentElement.classList.toggle("dark", on);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useDarkMode(): boolean {
  return useSyncExternalStore(subscribe, readDark, () => false);
}

/** Switch row: "Modo oscuro" (settings page, user menu). */
export function DarkModeSwitch({ className, compact }: { className?: string; compact?: boolean }) {
  const dark = useDarkMode();
  return (
    <label className={cn("flex cursor-pointer items-center justify-between gap-3", className)}>
      <span className="flex items-center gap-2.5 text-sm">
        {dark ? <MoonIcon className="size-4 text-muted-foreground" /> : <SunIcon className="size-4 text-muted-foreground" />}
        <span>
          <span className="block font-medium">Modo oscuro</span>
          {!compact && <span className="block text-xs text-muted-foreground">Solo en este dispositivo. Útil de noche o en el bar.</span>}
        </span>
      </span>
      <Switch checked={dark} onCheckedChange={setDarkMode} />
    </label>
  );
}

/** Icon button (brand portal header). */
export default function ThemeControls() {
  const dark = useDarkMode();
  return (
    <button type="button" onClick={() => setDarkMode(!dark)} aria-label={dark ? "Modo claro" : "Modo oscuro"}
      className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
      {dark ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
    </button>
  );
}
