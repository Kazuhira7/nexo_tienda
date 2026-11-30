// Server-side org context, memoized per request with React.cache.
// Single source of truth for org name, currency, timezone, vertical and enabled modules.
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_EXCHANGE_RATE } from "@/lib/money";
import { DEFAULT_TIMEZONE } from "@/lib/dates";
import type { CurrencyCode, Database, ModuleId, VerticalType } from "@/types/database";
import { NO_TICKET, ticketInfoFromOrg, type BusinessIdentity, type TicketInfo } from "@/lib/ticket-info";

export type { BusinessIdentity, TicketInfo };

export interface OrgContext {
  orgId:        string | null;
  orgName:      string;
  currency:     CurrencyCode;
  exchangeRate: number;
  vertical:     VerticalType;
  modules:      ModuleId[];
  timezone:     string;
  ticket:       TicketInfo;
  identity:     BusinessIdentity;
}


const NO_IDENTITY: BusinessIdentity = { slug: "", logoUrl: null, slogan: null, brandColor: null, menuPublic: false };

type OrgRow = Pick<Database["public"]["Tables"]["organizations"]["Row"],
  "name" | "slug" | "currency" | "exchange_rate" | "vertical" | "enabled_modules" | "timezone" |
  "ticket_address" | "ticket_phone" | "ticket_tax_id" | "ticket_footer" | "logo_url" | "slogan" | "brand_color" |
  "menu_public" | "ticket_show_logo" | "ticket_paper" | "ticket_header" | "ticket_social" | "ticket_tip_percent" | "ticket_show_qr">;

export const ORG_CONTEXT_COLUMNS =
  "name, slug, currency, exchange_rate, vertical, enabled_modules, timezone, ticket_address, ticket_phone, ticket_tax_id, ticket_footer, " +
  "logo_url, slogan, brand_color, menu_public, ticket_show_logo, ticket_paper, ticket_header, ticket_social, ticket_tip_percent, ticket_show_qr";


const FALLBACK: OrgContext = {
  orgId:        null,
  orgName:      "",
  currency:     "NIO",
  exchangeRate: DEFAULT_EXCHANGE_RATE,
  vertical:     "colectivo",
  modules:      [],
  timezone:     DEFAULT_TIMEZONE,
  ticket:       NO_TICKET,
  identity:     NO_IDENTITY,
};

export const getOrgContext = cache(async (): Promise<OrgContext> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return FALLBACK;

  const { data } = await supabase
    .from("profiles")
    .select(`organization_id, organizations(${ORG_CONTEXT_COLUMNS})`)
    .eq("id", user.id)
    .single();

  const org = data?.organizations as unknown as OrgRow | null;
  if (!org) return FALLBACK;

  return {
    orgId:        data?.organization_id ?? null,
    orgName:      org.name,
    currency:     org.currency ?? "NIO",
    exchangeRate: org.exchange_rate ?? DEFAULT_EXCHANGE_RATE,
    vertical:     org.vertical ?? "colectivo",
    modules:      org.enabled_modules ?? [],
    timezone:     org.timezone ?? DEFAULT_TIMEZONE,
    ticket:       ticketInfoFromOrg(org),
    identity: {
      slug:       org.slug,
      logoUrl:    org.logo_url,
      slogan:     org.slogan,
      brandColor: org.brand_color,
      menuPublic: org.menu_public,
    },
  };
});
