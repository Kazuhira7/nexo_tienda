"use client";

// "Ayuda": the guide for the screen you're on, the welcome again, and a way to ask a question or report a
// fault by WhatsApp with the context already written (business, user, screen, device). One component for
// the owner shell, staff devices and the brand portal.
import { useState } from "react";
import { usePathname } from "next/navigation";
import { CircleHelpIcon, MessageCircleIcon, PlayCircleIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useOrg } from "@/components/org-provider";
import WelcomeTour from "@/components/help/welcome-tour";
import { findGuide, type HelpVertical } from "@/lib/help/guides";
import { buildReportMessage, describeDevice, REPORT_KINDS, type HelpAudience, type ReportKind } from "@/lib/help/report";
import { whatsappUrl } from "@/lib/site";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

interface Props {
  audience:  HelpAudience;
  userName:  string;
  /** Overrides the org context (the brand portal has no OrgProvider). */
  orgName?:  string;
  vertical?: HelpVertical;
  /** "icon": round button for headers · "sidebar": a nav row on the dark sidebar · "header": icon + text on light bars. */
  variant?:  "icon" | "sidebar" | "header";
  className?: string;
}

const toHelpVertical = (v: string): HelpVertical => (v === "restaurante" ? "restaurante" : v === "retail" ? "retail" : "colectivo");

export default function HelpButton({ audience, userName, orgName, vertical, variant = "icon", className }: Props) {
  const org = useOrg();
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [tour, setTour] = useState(false);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [text, setText] = useState("");

  const v = vertical ?? toHelpVertical(org.vertical);
  const guide = findGuide(pathname, { role: audience, vertical: v });
  const kindInfo = REPORT_KINDS.find((k) => k.id === kind);

  function send() {
    if (!kind || text.trim().length < 3) return;
    const message = buildReportMessage({
      appName: BRAND.name, kind, text, orgName: orgName ?? org.orgName, userName, audience, pathname,
      device: describeDevice(navigator.userAgent), when: new Date(),
    });
    const href = whatsappUrl(message);
    if (href) window.open(href, "_blank", "noopener,noreferrer");
    setText(""); setKind(null);
  }

  const trigger =
    variant === "sidebar" ? (
      <button type="button" onClick={() => setOpen(true)}
        className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/85 hover:bg-white/[0.06] hover:text-white", className)}>
        <CircleHelpIcon className="size-4 shrink-0 text-sky-300" /> Ayuda
      </button>
    ) : variant === "header" ? (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className={cn("gap-1.5", className)}>
        <CircleHelpIcon className="size-4" /> Ayuda
      </Button>
    ) : (
      <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Ayuda" className={className}>
        <CircleHelpIcon className="size-5" />
      </Button>
    );

  return (
    <>
      {trigger}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Ayuda</SheetTitle>
            <SheetDescription>Cómo usar esta pantalla, y cómo escribirnos si algo no está claro o falla.</SheetDescription>
          </SheetHeader>

          <div className="space-y-6 px-4 pb-8">
            {/* Guide for this screen */}
            {guide ? (
              <section aria-labelledby="help-guide" className="space-y-3">
                <h3 id="help-guide" className="text-base font-bold">{guide.title}</h3>
                <p className="text-sm text-muted-foreground">{guide.summary}</p>
                <ol className="space-y-2">
                  {guide.steps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                      <span className="pt-0.5">{step}</span>
                    </li>
                  ))}
                </ol>
                {guide.tips && guide.tips.length > 0 && (
                  <ul className="space-y-1.5 rounded-lg border bg-muted/40 p-3 text-sm">
                    {guide.tips.map((tip, i) => <li key={i}>{tip}</li>)}
                  </ul>
                )}
              </section>
            ) : (
              <p className="text-sm text-muted-foreground">Esta pantalla todavía no tiene guía. Escríbenos abajo y te explicamos.</p>
            )}

            <Button variant="outline" className="h-11 w-full justify-start gap-2" onClick={() => { setOpen(false); setTour(true); }}>
              <PlayCircleIcon className="size-4" /> Ver la bienvenida otra vez
            </Button>

            {/* Question / fault / idea → WhatsApp */}
            <section aria-labelledby="help-write" className="space-y-3 border-t pt-5">
              <h3 id="help-write" className="text-base font-bold">Escríbenos</h3>
              <div className="grid gap-2" role="radiogroup" aria-label="Qué quieres enviar">
                {REPORT_KINDS.map((k) => (
                  <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)}
                    className={cn("min-h-12 rounded-lg border-2 px-3 py-2 text-left transition-colors",
                      kind === k.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted")}>
                    <span className="block text-sm font-semibold">{k.label}</span>
                    <span className="block text-xs text-muted-foreground">{k.hint}</span>
                  </button>
                ))}
              </div>
              {kindInfo && (
                <div className="space-y-2">
                  <label htmlFor="help-text" className="text-sm font-medium">Cuéntanos</label>
                  <Textarea id="help-text" rows={4} value={text} onChange={(e) => setText(e.target.value)}
                    placeholder={kindInfo.placeholder} />
                  <p className="text-xs text-muted-foreground">
                    Se abre WhatsApp con tu mensaje y estos datos: negocio, usuario, pantalla y tipo de equipo. Si es una falla, adjunta una captura allí.
                  </p>
                  <Button variant="cta" className="h-12 w-full gap-2 text-base" onClick={send} disabled={text.trim().length < 3}>
                    <MessageCircleIcon className="size-5" /> Enviar por WhatsApp
                  </Button>
                </div>
              )}
            </section>
          </div>
        </SheetContent>
      </Sheet>
      <WelcomeTour audience={audience} vertical={v} open={tour} onOpenChange={setTour} />
    </>
  );
}
