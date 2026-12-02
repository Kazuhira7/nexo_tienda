// Questions and fault reports go to ventti's WhatsApp with the context already written, so the person
// only explains what happened. Pure helpers (no imports): safe on client, server and node tests. No emojis.

export type ReportKind = "pregunta" | "falla" | "idea";
export type HelpAudience = "owner" | "brand" | "staff";

export const REPORT_KINDS: { id: ReportKind; label: string; hint: string; placeholder: string }[] = [
  { id: "pregunta", label: "Tengo una pregunta", hint: "Algo que no sabes cómo hacer",
    placeholder: "Ej. ¿Cómo le cambio la mensualidad a una marca?" },
  { id: "falla", label: "Algo falló", hint: "Un error o algo que no hace lo que debería",
    placeholder: "Qué hiciste, qué esperabas y qué pasó. Ej. Toqué «Liquidar» y salió un aviso rojo." },
  { id: "idea", label: "Una idea o algo que falta", hint: "Lo que te ayudaría en tu negocio",
    placeholder: "Ej. Me serviría ver las ventas de cada marca por semana." },
];

const ROLE_LABEL: Record<HelpAudience, string> = { owner: "dueña o dueño", brand: "marca", staff: "personal" };

/** "iPhone · Safari", "Android · Chrome", "Windows · Edge"… — enough to reproduce, nothing personal. */
export function describeDevice(userAgent: string): string {
  const ua = userAgent || "";
  const os = /iPhone|iPad|iPod/.test(ua) ? "iPhone/iPad"
    : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows"
    : /Mac OS X|Macintosh/.test(ua) ? "Mac"
    : /Linux/.test(ua) ? "Linux" : "Otro";
  const browser = /Edg\//.test(ua) ? "Edge"
    : /OPR\/|Opera/.test(ua) ? "Opera"
    : /CriOS|Chrome\//.test(ua) ? "Chrome"
    : /FxiOS|Firefox\//.test(ua) ? "Firefox"
    : /Safari\//.test(ua) ? "Safari" : "otro navegador";
  return `${os} · ${browser}`;
}

export function buildReportMessage(input: {
  appName:   string;
  kind:      ReportKind;
  text:      string;
  orgName:   string;
  userName:  string;
  audience:  HelpAudience;
  pathname:  string;
  device:    string;
  when:      Date;
}): string {
  const head = input.kind === "falla" ? "Falla" : input.kind === "idea" ? "Idea" : "Pregunta";
  const when = input.when.toLocaleString("es-NI", { dateStyle: "medium", timeStyle: "short" });
  return [
    `${head} en ${input.appName}`,
    "",
    input.text.trim(),
    "",
    `Negocio: ${input.orgName || "sin nombre"}`,
    `Usuario: ${input.userName || "sin nombre"} (${ROLE_LABEL[input.audience]})`,
    `Pantalla: ${input.pathname}`,
    `Equipo: ${input.device}`,
    `Fecha: ${when}`,
  ].join("\n");
}
