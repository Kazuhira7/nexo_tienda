// PROVISIONAL: se reemplaza por las guías completas de cada pantalla (en redacción).
export type HelpVertical = "restaurante" | "retail" | "colectivo";

export interface Guide {
  id:         string;
  title:      string;
  summary:    string;
  steps:      string[];
  tips?:      string[];
  audience:   ("owner" | "brand" | "staff")[];
  verticals?: HelpVertical[];
}

export const GUIDES: Guide[] = [];

export function findGuide(_pathname: string, _ctx: { role: "owner" | "brand" | "staff"; vertical: HelpVertical }): Guide | null {
  return null;
}

export const WELCOME: Record<HelpVertical | "brand", { title: string; slides: { title: string; text: string }[] }> = {
  restaurante: { title: "Bienvenida", slides: [{ title: "Bienvenida a ventti", text: "Toca «Ayuda» en cualquier pantalla para ver cómo se usa o escribirnos." }] },
  retail:      { title: "Bienvenida", slides: [{ title: "Bienvenida a ventti", text: "Toca «Ayuda» en cualquier pantalla para ver cómo se usa o escribirnos." }] },
  colectivo:   { title: "Bienvenida", slides: [{ title: "Bienvenida a ventti", text: "Toca «Ayuda» en cualquier pantalla para ver cómo se usa o escribirnos." }] },
  brand:       { title: "Bienvenida", slides: [{ title: "Bienvenida a ventti", text: "Toca «Ayuda» en cualquier pantalla para ver cómo se usa o escribirnos." }] },
};
