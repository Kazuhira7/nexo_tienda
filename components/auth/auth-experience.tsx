"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import BusinessNetwork from "@/components/landing/business-network";
import { Wordmark } from "@/components/auth/hero-parts";
import LoginForm from "@/components/auth/login-form";
import RegisterForm from "@/components/auth/register-form";
import { BRAND } from "@/lib/brand";
import { CompanyCredit } from "@/components/brand-logo";

type Tab = "login" | "register";

const HASH: Record<Tab, string> = { login: "#entrar", register: "#crear" };
const EASE = "ease-[cubic-bezier(0.2,0.8,0.2,1)]";

interface Props {
  /** Which tab opens first. "intro" shows the welcome screen until the user taps a button. */
  initial?: "intro" | Tab;
  /** Fixed panel content (recuperar / restablecer): opens straight away, no tabs. */
  children?: React.ReactNode;
}

// Welcome screen (brand + the sun connecting businesses + message) → tap "Iniciar sesión" →
// phones: the hero shrinks up and a sheet rises; desktop: the hero narrows and a panel slides in.
export default function AuthExperience({ initial = "intro", children }: Props) {
  const isStatic = children !== undefined;
  const [open, setOpen] = useState(isStatic || initial !== "intro");
  const [tab, setTab] = useState<Tab>(initial === "register" ? "register" : "login");
  const sheetRef = useRef<HTMLDivElement>(null);

  // Phone back button closes the sheet (hash history), like an app
  useEffect(() => {
    if (isStatic) return;
    const sync = () => {
      const h = window.location.hash;
      if (h === HASH.login) { setTab("login"); setOpen(true); }
      else if (h === HASH.register) { setTab("register"); setOpen(true); }
      else if (initial === "intro") setOpen(false);
    };
    const frame = requestAnimationFrame(sync); // deep link: /login#crear
    window.addEventListener("popstate", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", sync);
    };
  }, [isStatic, initial]);

  const openTab = useCallback((t: Tab) => {
    setTab(t);
    setOpen(true);
    if (window.location.hash !== HASH[t]) {
      window.history[window.location.hash ? "replaceState" : "pushState"](null, "", HASH[t]);
    }
  }, []);

  const close = useCallback(() => {
    if (isStatic) return;
    if (window.location.hash) window.history.back();
    else setOpen(false);
  }, [isStatic]);

  // Desktop: focus the first field once the panel is in (phones: no auto keyboard)
  useEffect(() => {
    if (!open || !window.matchMedia("(min-width: 1024px)").matches) return;
    const id = setTimeout(() => sheetRef.current?.querySelector<HTMLInputElement>("input")?.focus(), 450);
    return () => clearTimeout(id);
  }, [open, tab]);

  useEffect(() => {
    if (!open || isStatic) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isStatic, close]);

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-paper">
      {/* ───────────── Hero / welcome ───────────── */}
      <section
        className={`absolute inset-y-0 left-0 w-full bg-paper text-brand-deep overflow-hidden transition-[width] duration-700 ${EASE} ${
          open ? "lg:w-[56%]" : ""
        }`}
      >
        <div className="relative z-10 h-full flex flex-col px-6 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] lg:px-12 lg:py-10">
          <Wordmark />

          {/* The sun connecting each business (same as the landing): shrinks up on phones when the sheet opens */}
          <div className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden py-2 transition-transform duration-700 ${EASE} origin-top ${
            open ? "scale-[0.6] -translate-y-[12%] lg:scale-100 lg:translate-y-0" : ""
          }`}>
            <BusinessNetwork className="max-h-full w-auto max-w-[min(100%,440px)]" />
          </div>

          {/* Message (hidden behind the sheet on phones, stays on desktop) */}
          <div className={`transition-all duration-500 ${EASE} ${
            open ? "opacity-0 translate-y-6 pointer-events-none lg:opacity-100 lg:translate-y-0 lg:pointer-events-auto" : ""
          }`}>
            <h1 className="nx-fade max-w-xl font-display font-extrabold leading-[1.02] tracking-[-0.035em] text-balance text-[2.1rem] sm:text-[2.6rem] lg:text-[3.2rem]"
              style={{ "--d": "0.15s" } as React.CSSProperties}>
              Del pedido a la caja, <span className="text-brand-accent">sin papelitos.</span>
            </h1>
            <p className="nx-fade mt-3 max-w-lg text-base sm:text-lg text-slate-700" style={{ "--d": "0.3s" } as React.CSSProperties}>
              Restaurantes, tiendas y colectivos: ventas, inventario y caja en un solo lugar.
            </p>
          </div>

          {/* Welcome actions */}
          {/* outer: entrance (nx-fade fills opacity) · inner: hide when the sheet opens */}
          <div className="nx-fade" style={{ "--d": "0.45s" } as React.CSSProperties}>
          <div className={`mt-7 flex flex-col sm:flex-row gap-3 transition-all duration-500 ${EASE} ${
            open ? "opacity-0 translate-y-8 pointer-events-none max-h-0 mt-0 overflow-hidden" : "max-h-40"
          }`} aria-hidden={open}>
            <button type="button" onClick={() => openTab("login")} tabIndex={open ? -1 : 0}
              className="group h-13 sm:px-10 rounded-lg bg-brand-accent text-white text-base font-semibold flex items-center justify-center gap-2
                         hover:bg-brand-ember active:scale-[0.97] transition-all duration-150">
              Iniciar sesión
              <ArrowRightIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            <button type="button" onClick={() => openTab("register")} tabIndex={open ? -1 : 0}
              className="h-13 sm:px-8 rounded-lg border-2 border-brand-deep text-brand-deep text-base font-semibold
                         hover:bg-brand-deep/5 active:scale-[0.97] transition-all duration-150">
              Crear mi negocio
            </button>
          </div>
          </div>

          <p className={`mt-5 text-center sm:text-left text-xs text-slate-600 transition-opacity duration-300 ${open ? "opacity-0 lg:opacity-100" : ""}`}>
            <CompanyCredit />
          </p>
        </div>

        {/* Phones: tapping the visible hero closes the sheet */}
        {open && !isStatic && (
          <button type="button" aria-label="Volver a la bienvenida" onClick={close}
            className="lg:hidden absolute inset-x-0 top-0 h-[22svh] z-20" />
        )}
      </section>

      {/* ───────────── Sheet (phones) / panel (desktop) ───────────── */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal={false}
        aria-label={isStatic ? "Acceso" : tab === "login" ? "Iniciar sesión" : "Crear negocio"}
        inert={!open}
        className={`absolute z-30 inset-x-0 bottom-0 h-[76svh] rounded-t-[28px] bg-background flex flex-col
                    transition-transform duration-500 ${EASE}
                    lg:inset-y-0 lg:left-auto lg:right-0 lg:h-full lg:w-[44%] lg:rounded-none
                    ${open ? "translate-y-0 lg:translate-x-0 shadow-2xl" : "translate-y-full lg:translate-y-0 lg:translate-x-full"}`}
      >
        <div className="lg:hidden mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-muted-foreground/25" aria-hidden />

        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="min-h-full flex flex-col px-6 pt-4 pb-6 lg:py-10 lg:justify-center">
            <div className="w-full max-w-sm mx-auto space-y-6">
              <div className="space-y-4">
                {isStatic ? (
                  <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                    <ArrowLeftIcon className="size-4" /> Volver al inicio de sesión
                  </Link>
                ) : (
                  <>
                    <button type="button" onClick={close}
                      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <ArrowLeftIcon className="size-4" /> Volver
                    </button>
                    {/* Segmented switch with a sliding pill */}
                    <div className="relative grid grid-cols-2 rounded-2xl bg-muted p-1" role="tablist">
                      <span aria-hidden
                        className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-card shadow-sm transition-transform duration-300 ${EASE} ${
                          tab === "register" ? "translate-x-full" : ""
                        }`} />
                      {(["login", "register"] as Tab[]).map((t) => (
                        <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => openTab(t)}
                          className={`relative z-10 h-11 rounded-xl text-sm font-semibold transition-colors duration-200 ${
                            tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                          }`}>
                          {t === "login" ? "Iniciar sesión" : "Crear negocio"}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              {isStatic ? (
                children
              ) : (
                <div key={tab} className={`animate-in fade-in duration-300 ${tab === "login" ? "slide-in-from-left-4" : "slide-in-from-right-4"}`}>
                  {tab === "login" ? <LoginForm /> : <RegisterForm />}
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="pb-[max(env(safe-area-inset-bottom),1rem)] pt-2 text-center text-xs text-muted-foreground">
          <span className="font-display font-extrabold text-foreground">{BRAND.name}</span>
          <span className="mx-1.5">·</span>
          <CompanyCredit strong="font-medium text-foreground/80" />
        </p>
      </div>
    </div>
  );
}
