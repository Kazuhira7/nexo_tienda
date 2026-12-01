// Business identity and ticket settings — pure data, safe on client and server
// (the /configuracion/marca live preview builds a TicketInfo from unsaved form state).
import type { Database } from "@/types/database";

type Org = Database["public"]["Tables"]["organizations"]["Row"];

/** The business's own brand: shown in the app header, tickets and the public menu. */
export interface BusinessIdentity {
  slug:       string;
  logoUrl:    string | null;
  slogan:     string | null;
  brandColor: string | null;
  menuPublic: boolean;
}

/** Business data printed on tickets (pre-cuenta, recibo, comanda). */
export interface TicketInfo {
  address:    string | null;
  phone:      string | null;
  taxId:      string | null;
  footer:     string | null;
  header:     string | null;
  slogan:     string | null;
  social:     string | null;
  /** Logo to print (null when the owner turned it off or has none). */
  logoUrl:    string | null;
  /** Suggested tip on the pre-bill, e.g. 10 → "Propina sugerida (10 %)". */
  tipPercent: number | null;
  paper:      58 | 80;
  /** Path of the public menu ("/m/slug") to print as a QR, or null. */
  menuPath:   string | null;
}

export const NO_TICKET: TicketInfo = {
  address: null, phone: null, taxId: null, footer: null, header: null, slogan: null, social: null,
  logoUrl: null, tipPercent: null, paper: 80, menuPath: null,
};

export type TicketSource = Pick<Org,
  "slug" | "ticket_address" | "ticket_phone" | "ticket_tax_id" | "ticket_footer" | "logo_url" | "slogan" |
  "menu_public" | "ticket_show_logo" | "ticket_paper" | "ticket_header" | "ticket_social" | "ticket_tip_percent" | "ticket_show_qr">;

/** Ticket settings from an organization row (also used by the live preview in /configuracion/marca). */
export function ticketInfoFromOrg(org: TicketSource): TicketInfo {
  return {
    address:    org.ticket_address,
    phone:      org.ticket_phone,
    taxId:      org.ticket_tax_id,
    footer:     org.ticket_footer,
    header:     org.ticket_header,
    slogan:     org.slogan,
    social:     org.ticket_social,
    logoUrl:    org.ticket_show_logo ? org.logo_url : null,
    tipPercent: org.ticket_tip_percent === null ? null : Number(org.ticket_tip_percent),
    paper:      org.ticket_paper === 58 ? 58 : 80,
    menuPath:   org.ticket_show_qr && org.menu_public && org.slug ? `/m/${org.slug}` : null,
  };
}
