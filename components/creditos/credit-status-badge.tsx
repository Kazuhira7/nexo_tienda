import { cn } from "@/lib/utils";
import { CREDIT_STATUS_LABEL, type CreditStatus, type CustomerCredit } from "@/lib/credits";

const TONE: Record<CreditStatus, string> = {
  pagado:    "border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300",
  al_dia:    "border-border text-muted-foreground",
  vence_hoy: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  vencido:   "border-destructive/40 bg-destructive/10 text-destructive",
};

const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-NI", { day: "numeric", month: "short", timeZone: "UTC" });

function pill(status: CreditStatus, text: string) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", TONE[status])}>{text}</span>
  );
}

/** A customer's state: «Vencido hace 4 días», «Vence hoy», «Vence el 18 dic». */
export default function CreditStatusBadge({ credit }: { credit: CustomerCredit }) {
  if (credit.balance <= 0) return pill("pagado", "Al corriente");
  if (credit.maxLate > 0) return pill("vencido", `Vencido hace ${credit.maxLate} ${credit.maxLate === 1 ? "día" : "días"}`);
  if (credit.lines.some((l) => l.status === "vence_hoy")) return pill("vence_hoy", "Vence hoy");
  return pill("al_dia", credit.nextDue ? `Vence el ${short(credit.nextDue)}` : CREDIT_STATUS_LABEL.al_dia);
}

/** One fiado line's state. */
export function LineStatusBadge({ status, daysLate }: { status: CreditStatus; daysLate: number }) {
  return pill(status, status === "vencido" ? `Vencido · ${daysLate} ${daysLate === 1 ? "día" : "días"}` : CREDIT_STATUS_LABEL[status]);
}
