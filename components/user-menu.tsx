"use client";

import { DarkModeSwitch } from "@/components/theme-controls";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { clearDeviceForSignOut } from "@/lib/offline/device";
import { switchUser } from "@/lib/staff-actions";
import { UserIcon, LogOutIcon } from "lucide-react";

function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return (
    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0 select-none">
      {initials || "?"}
    </div>
  );
}

interface Props {
  userName: string;
  orgName?: string;
  showPersonal?: boolean;
  /** Avatar only, menu opens downward (top header on phones). */
  compact?: boolean;
  /** On the dark sidebar. */
  tone?: "light" | "dark";
}

export default function UserMenu({ userName, orgName, showPersonal = true, compact = false, tone = "light" }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function handleLogout() {
    const blocked = await clearDeviceForSignOut();
    if (blocked) { toast.error(blocked); return; }
    await switchUser(); // close any staff PIN session on this device too
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        aria-label={compact ? `Cuenta de ${userName}` : undefined}
        className={compact
          ? "flex items-center rounded-full p-0.5 hover:bg-muted transition-colors"
          : `w-full flex items-center gap-2.5 px-3 py-2 rounded-md transition-colors text-left ${tone === "dark" ? "hover:bg-white/[0.06]" : "hover:bg-muted"}`}
      >
        <Avatar name={userName} />
        {!compact && (
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium truncate leading-tight ${tone === "dark" ? "text-white" : ""}`}>{userName}</p>
            {orgName && <p className={`text-xs truncate leading-tight ${tone === "dark" ? "text-slate-400" : "text-muted-foreground"}`}>{orgName}</p>}
          </div>
        )}
      </button>

      {open && (
        <div className={`absolute w-52 rounded-xl border bg-card shadow-xl overflow-hidden z-[100] ${compact ? "right-0 top-full mt-2" : "left-0 bottom-full mb-2"}`}>
          {/* Cabecera */}
          <div className="px-4 py-3 bg-muted/40 border-b">
            <p className="font-semibold text-sm truncate">{userName}</p>
            {orgName && <p className="text-xs text-muted-foreground truncate">{orgName}</p>}
          </div>

          {/* Opciones personales */}
          {showPersonal && (
            <div className="py-1">
              <Link
                href="/perfil"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
              >
                <UserIcon className="size-4 text-muted-foreground" />
                Mi perfil y contraseña
              </Link>
            </div>
          )}

          <div className="border-t px-4 py-2.5">
            <DarkModeSwitch compact />
          </div>

          {/* Salir */}
          <div className="border-t py-1">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOutIcon className="size-4" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
