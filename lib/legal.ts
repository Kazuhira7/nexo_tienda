// Legal documents (public pages /terminos, /privacidad, /contrato). Bump a version when its text changes:
// new signups record TERMS_VERSION, and owners accept CONTRACT_VERSION from Configuración → Suscripción.
import { BRAND } from "@/lib/brand";
import { SALES } from "@/lib/site";

export const LEGAL = {
  provider:        BRAND.company,           // razón social: completar cuando la empresa esté inscrita
  product:         BRAND.displayName,
  city:            "Managua, Nicaragua",
  whatsapp:        SALES.whatsapp,
  updated:         "1 de diciembre de 2026",
  termsVersion:    "1.0",
  privacyVersion:  "1.0",
  contractVersion: "1.0",
  dataRetentionDays: 60,                    // after the service ends, before deleting the business's data
  priceNoticeDays:   30,                    // notice before a price change
  termNoticeDays:    15,                    // notice to end the contract
} as const;

export const TERMS_VERSION = LEGAL.termsVersion;
export const CONTRACT_VERSION = LEGAL.contractVersion;

/** "+505 8937 4127" for display. */
export function legalPhone(): string {
  const d = LEGAL.whatsapp.replace(/\D/g, "");
  return d.length === 11 ? `+${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7)}` : `+${d}`;
}
