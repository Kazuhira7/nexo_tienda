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

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch(n >> 16) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

/** WCAG contrast ratio between two #RRGGBB colors. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** The business color, darkened just enough to read as text on white (4.5:1). */
export function readableOnWhite(hex: string): string {
  let c = hex;
  for (let i = 0; i < 12 && contrast(c, "#ffffff") < 4.5; i++) c = shade(c, -0.08);
  return c;
}
