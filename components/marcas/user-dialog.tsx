"use client";

import { cloneElement, isValidElement, useState, useTransition } from "react";
import { toast } from "sonner";
import { CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BRAND } from "@/lib/brand";
import { createBrandUser } from "@/app/(owner)/marcas/user-actions";

// The login link is the address the owner is using right now (ventti.vercel.app, a custom domain later…),
// so the message never points to an old domain.
const loginUrl = () => (typeof window === "undefined" ? "/login" : `${window.location.origin}/login`);

interface Props {
  brandId: string;
  brandName: string;
  trigger: React.ReactNode;
}

/** Ready to paste in WhatsApp. Lives only in this dialog's memory: nothing is saved. */
function accessMessage(name: string, brandName: string, email: string, password: string) {
  return [
    `Hola, ${name}. Ya tienes acceso a ${BRAND.displayName} para ver las ventas e inventario de ${brandName}.`,
    `Entra aquí: ${loginUrl()}`,
    `Correo: ${email}`,
    `Contraseña: ${password}`,
    "Cuando entres, cámbiala en Mi perfil.",
  ].join("\n");
}

export default function UserDialog({ brandId, brandName, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      // Forget the password as soon as the dialog closes
      setMessage(null);
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await createBrandUser(brandId, formData);
      if ("error" in result && result.error) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      const email = "email" in result && result.email ? result.email : String(formData.get("email") ?? "");
      setMessage(accessMessage(
        String(formData.get("full_name") ?? "").trim(), brandName, email, String(formData.get("password") ?? ""),
      ));
      toast.success(`Acceso creado para ${brandName}`);
    });
  }

  async function copy() {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Mensaje copiado. Pégalo en WhatsApp.");
    } catch {
      toast.error("No se pudo copiar. Selecciona el texto y cópialo a mano.");
    }
  }

  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger as React.ReactElement<{ onClick?: () => void }>, {
        onClick: () => setOpen(true),
      })
    : trigger;

  return (
    <>
      {triggerEl}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-sm">
          {message ? (
            <>
              <DialogHeader>
                <DialogTitle>Acceso listo para {brandName}</DialogTitle>
                <DialogDescription>
                  Copia este mensaje y envíaselo por WhatsApp. La contraseña no se guarda: si cierras sin copiarla,
                  tendrás que crear otra.
                </DialogDescription>
              </DialogHeader>
              <pre className="whitespace-pre-wrap break-words rounded-lg border bg-muted/40 p-3 text-sm font-sans select-all">
                {message}
              </pre>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => handleOpenChange(false)}>
                  Listo
                </Button>
                <Button type="button" variant="cta" className="h-11 gap-1.5 sm:h-8" onClick={copy}>
                  <CopyIcon className="size-4" />
                  Copiar mensaje
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Dar acceso a {brandName}</DialogTitle>
                <DialogDescription>
                  La marca podrá entrar a ver sus ventas e inventario. Al final te damos un mensaje listo para enviarle.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Nombre de la persona</Label>
                  <Input id="full_name" name="full_name" placeholder="Ej. María José Hernández" autoComplete="off" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Correo electrónico</Label>
                  <Input id="email" name="email" type="email" placeholder="marca@correo.com" autoComplete="off" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Contraseña para la marca</Label>
                  <Input id="password" name="password" type="text" minLength={8} placeholder="Mínimo 8 caracteres"
                    autoComplete="new-password" required />
                  <p className="text-xs text-muted-foreground">Se la vas a enviar tú; la marca puede cambiarla después.</p>
                </div>

                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => handleOpenChange(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={pending} variant="cta" className="h-11 sm:h-8">
                    {pending ? "Creando acceso" : "Dar acceso"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
