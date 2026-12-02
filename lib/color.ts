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

const isHex = (v: string | null | undefined): v is string => !!v && /^#[0-9a-fA-F]{6}$/.test(v);

/**
 * The app in the business's own color (owner's request: "the system in my collective's colors").
 * Every value is adjusted until text on it passes AA, so any color the owner picks stays readable:
 * - primary: buttons and accents in light mode (white text ≥ 4.5:1)
 * - primaryDark: buttons in dark mode (dark text ≥ 4.5:1 on it, and it reads on the dark background)
 * - sidebar: the side menu background (white text ≥ 7:1)
 * - highlight: the active-item bar and small accents on that sidebar (≥ 3:1)
 * Returns null without a valid color: the app keeps ventti's own palette.
 */
export function businessTheme(hex: string | null | undefined) {
  if (!isHex(hex)) return null;
  const primary = readableOnWhite(hex);
  let primaryDark = hex;
  for (let i = 0; i < 14 && (contrast(primaryDark, "#0f172a") < 4.5); i++) primaryDark = shade(primaryDark, 0.12);
  let sidebar = shade(hex, -0.7);
  for (let i = 0; i < 12 && contrast(sidebar, "#ffffff") < 7; i++) sidebar = shade(sidebar, -0.15);
  let highlight = hex;
  for (let i = 0; i < 14 && contrast(highlight, sidebar) < 3; i++) highlight = shade(highlight, 0.12);
  return { primary, primaryDark, sidebar, highlight };
}

/** CSS custom properties for businessTheme (set on the app's root element). */
export function businessThemeStyle(hex: string | null | undefined): Record<string, string> | undefined {
  const t = businessTheme(hex);
  if (!t) return undefined;
  return { "--biz-primary": t.primary, "--biz-primary-dark": t.primaryDark, "--app-sidebar": t.sidebar, "--app-highlight": t.highlight };
}
