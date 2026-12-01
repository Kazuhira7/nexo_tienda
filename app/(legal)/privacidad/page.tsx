import type { Metadata } from "next";
import LegalPage, { LegalDocument } from "@/components/legal/legal-page";
import { PRIVACY } from "@/components/legal/documents";
import { LEGAL } from "@/lib/legal";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = { title: pageTitle("Política de Privacidad") };

export default function PrivacidadPage() {
  return <LegalPage title="Política de Privacidad" version={LEGAL.privacyVersion}><LegalDocument sections={PRIVACY} /></LegalPage>;
}
