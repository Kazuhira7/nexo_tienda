"use client";

// First-login welcome: 3–4 short slides for the owner (per business type) or the brand. Opens by itself
// once per device (remembered in localStorage, a per-device convenience) and again from "Ayuda".
import { useEffect, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BrandIcon } from "@/components/brand-logo";
import { WELCOME, type HelpVertical } from "@/lib/help/guides";
import type { HelpAudience } from "@/lib/help/report";
import { cn } from "@/lib/utils";

const seenKey = (k: string) => `ventti-welcome-seen:${k}`;

interface Props {
  audience:      HelpAudience;
  vertical:      HelpVertical;
  /** Controlled from "Ayuda". */
  open?:         boolean;
  onOpenChange?: (open: boolean) => void;
  /** Open by itself the first time on this device. */
  auto?:         boolean;
}

export default function WelcomeTour({ audience, vertical, open, onOpenChange, auto = false }: Props) {
  const key = audience === "brand" ? "brand" : vertical;
  const welcome = WELCOME[key];
  const [selfOpen, setSelfOpen] = useState(false);
  const [i, setI] = useState(0);
  const isOpen = open ?? selfOpen;

  useEffect(() => {
    if (!auto) return;
    let seen = true;
    try { seen = localStorage.getItem(seenKey(key)) === "1"; } catch { /* private mode: don't nag */ }
    if (!seen) {
      const id = setTimeout(() => setSelfOpen(true), 600);
      return () => clearTimeout(id);
    }
  }, [auto, key]);

  function setOpen(next: boolean) {
    if (!next) {
      try { localStorage.setItem(seenKey(key), "1"); } catch { /* ignore */ }
      setI(0);
    }
    if (onOpenChange) onOpenChange(next); else setSelfOpen(next);
  }

  if (!welcome) return null;
  const slides = welcome.slides;
  const slide = slides[Math.min(i, slides.length - 1)];
  const last = i >= slides.length - 1;

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <div className="flex items-center gap-2.5">
          <BrandIcon className="size-9 rounded-[9px]" />
          <p className="text-sm font-semibold text-muted-foreground">{welcome.title}</p>
        </div>
        <div className="min-h-40 space-y-2" aria-live="polite">
          <DialogTitle className="text-2xl font-extrabold tracking-tight">{slide.title}</DialogTitle>
          <DialogDescription className="text-base text-pretty text-foreground/80">{slide.text}</DialogDescription>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-label={`Paso ${i + 1} de ${slides.length}`}>
            {slides.map((_, k) => (
              <span key={k} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30")} />
            ))}
          </div>
          <div className="flex gap-2">
            {i > 0 && (
              <Button variant="outline" className="h-11" onClick={() => setI(i - 1)} aria-label="Anterior">
                <ArrowLeftIcon className="size-4" />
              </Button>
            )}
            <Button variant="cta" className="h-11 gap-1.5 px-5" onClick={() => (last ? setOpen(false) : setI(i + 1))}>
              {last ? "Empezar" : <>Siguiente <ArrowRightIcon className="size-4" /></>}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
