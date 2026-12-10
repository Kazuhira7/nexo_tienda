"use client";

import { useCallback, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockIcon } from "lucide-react";
import { loginWithPin } from "@/lib/staff-actions";
import PinKeypad from "@/components/staff/pin-keypad";
import BrandBackdrop from "@/components/auth/brand-backdrop";
import { BRAND } from "@/lib/brand";
import { businessTheme } from "@/lib/color";
import { CompanyCredit } from "@/components/brand-logo";

interface Props {
  orgName:   string;
  /** The business's logo and color: the lock screen is theirs, ventti stays small. */
  orgLogo?:  string | null;
  brandColor?: string | null;
  canLeave?: boolean; // owner on her own device can go to the admin panel instead
}

// Full-screen PIN lock for shared devices. Auto-submits on the 4th digit.
export default function PinPad({ orgName, orgLogo, brandColor, canLeave }: Props) {
  const theme = businessTheme(brandColor);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = useCallback((pin: string) => {
    startTransition(async () => {
      const result = await loginWithPin(pin);
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }, [router]);

  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center px-5 py-10">
      {theme ? <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: theme.sidebar }} /> : <BrandBackdrop />}

      <div className="relative z-10 w-full max-w-sm space-y-6">
        <div className="text-center text-white nx-fade">
          {orgLogo && (
            // eslint-disable-next-line @next/next/no-img-element -- business logo on Supabase Storage
            <img src={orgLogo} alt="" className="mx-auto mb-3 size-16 rounded-2xl bg-white object-contain p-1" />
          )}
          <p className="font-display text-3xl font-extrabold tracking-[-0.03em] break-words">{orgName}</p>
          <p className="mt-1 text-xs text-white/85">en <span className="font-display font-bold">{BRAND.name}</span></p>
        </div>

        <div className="rounded-3xl bg-card text-card-foreground p-6 shadow-xl
                        animate-in fade-in slide-in-from-bottom-6 zoom-in-95 duration-500 delay-150 fill-mode-both space-y-5">
          <div className="flex items-center justify-center gap-2 text-sm font-medium">
            <LockIcon className="size-4 text-primary" />
            Ingresa tu PIN
          </div>
          <PinKeypad onComplete={submit} pending={pending} error={error} onInput={() => setError(null)} />
        </div>

        <div className="text-center space-y-3">
          {canLeave && (
            <Link href="/dashboard" className="block text-sm text-white/80 underline-offset-4 hover:text-white hover:underline">
              Ir al panel de administración
            </Link>
          )}
          <p className="text-xs text-white/85">{BRAND.name} · <CompanyCredit onDark /></p>
        </div>
      </div>
    </div>
  );
}
