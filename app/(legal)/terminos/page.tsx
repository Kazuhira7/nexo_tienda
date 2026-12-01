import type { Metadata } from "next";
import LegalPage, { LegalDocument } from "@/components/legal/legal-page";
import { TERMS } from "@/components/legal/documents";
import { LEGAL } from "@/lib/legal";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = { title: pageTitle("Términos y Condiciones") };

export default function TerminosPage() {
  return <LegalPage title="Términos y Condiciones" version={LEGAL.termsVersion}><LegalDocument sections={TERMS} /></LegalPage>;
}
