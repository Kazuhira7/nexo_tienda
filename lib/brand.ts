// Product identity in ONE place: name, maker, palette and logo mark. A rebrand starts here
// (plus the --color-brand-* tokens and --primary/--accent in app/globals.css, which must match).
// Pure data — safe on client and server, and in the OG image renderer (which can't read CSS).

/** One piece of the logo mark on a 512×512 grid. "main" takes the mark color, "accent" the accent. */
export type MarkShape = {
  d: string;
  tone: "main" | "accent";
  /** Filled shape (else stroke only). */
  fill?: boolean;
  /** Stroke width on the 512 grid (round caps and joins). */
  stroke?: number;
};

/** The maker (Azulia Labs, formerly AG Systems): its mark is a blue tile with a white sacuanjoche (Nicaragua's national flower). */
export const COMPANY = {
  name: "Azulia Labs",
  colors: { primary: "#1D4ED8", accent: "#FACC15" },
  /** One petal on the 512 grid; the flower is this petal rotated 5 times (72°) around the center. */
  petal: "M256 256C246 170 286 100 362 96C380 168 336 236 256 256Z",
} as const;

export const BRAND = {
  /** Wordmark, as drawn in the logo (lowercase by design). */
  name: "ventti",
  /** In titles and sentences that start with it. */
  displayName: "Ventti",
  /** Maker shown in "Desarrollado por …". */
  company: COMPANY.name,
  colors: {
    primary:   "#EA580C", // brand orange (logo)
    accent:    "#1E3A8A", // "azul noche": the smile in the logo
    cta:       "#C2410C", // buttons (white text passes AA)
    highlight: "#FB923C", // orange details on dark surfaces
    light:     "#FB923C", // top of the logo gradient
    surface:   "#D0470C", // hero orange (white text 4.6:1)
    ember:     "#9A3412", // deep orange text on white
    deep:      "#0B1530", // dark brand surface (landing, sign-in)
    mid:       "#111C3D", // middle of the brand gradient
    bright:    "#1E3A8A", // light end of the brand gradient
  },
  /** Logo mark: a shopping bag that smiles ("Bolsa feliz"). */
  mark: [
    { d: "M196 190V148A60 60 0 0 1 316 148V190", tone: "main", stroke: 32 },
    { d: "M110 172H402L380 388Q376 416 348 416H164Q136 416 132 388Z", tone: "main", fill: true, stroke: 16 },
    { d: "M200 276Q256 336 312 276", tone: "accent", stroke: 34 },
  ] satisfies MarkShape[] as readonly MarkShape[],
} as const;

/** "Restaurante · ventti" style titles. */
export function pageTitle(title: string): string {
  return `${title} · ${BRAND.name}`;
}
