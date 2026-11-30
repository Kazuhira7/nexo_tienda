// Small color helpers for the business's own brand color (public menu, QR cards, headers).

/** Lighten (amount > 0) or darken (amount < 0) a #RRGGBB color. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  const r = ch(n >> 16), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/** "Restaurante Alondra" → "RA" (logo placeholder). */
export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

/** The business color, or the product's orange when none was chosen. */
export const DEFAULT_BUSINESS_COLOR = "#C2410C";
