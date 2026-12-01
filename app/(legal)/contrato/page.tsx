import type { Metadata } from "next";
import LegalPage, { LegalDocument } from "@/components/legal/legal-page";
import { contractSections } from "@/components/legal/documents";
import { LEGAL } from "@/lib/legal";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = { title: pageTitle("Contrato de Servicio") };

export default function ContratoPage() {
  return (
    <LegalPage title="Contrato de Prestación de Servicios" version={LEGAL.contractVersion}>
      <p className="mb-8 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
        Modelo del contrato que cada negocio acepta al terminar su prueba gratis, desde Configuración → Suscripción.
        Ahí aparece completo con el nombre del negocio, su plan y su precio.
      </p>
      <LegalDocument sections={contractSections()} numbered={false} />
    </LegalPage>
  );
}
