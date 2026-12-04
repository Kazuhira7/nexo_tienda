import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { moveDetail, moveLabel, type KardexMove } from "@/lib/kardex";
import { cn } from "@/lib/utils";

export type KardexTableMove = KardexMove & { id: string; sale_id: string | null };

interface Props {
  moves:     KardexTableMove[];
  useBrands: boolean;
  timezone:  string;
  /** Owner: the sale's receipt. The brand portal has no receipts, so its sales show as text. */
  linkSales?: boolean;
}

/** Newest first. Shared by the owner's product page and the brand portal (read only). */
export function KardexTable({ moves, useBrands, timezone, linkSales = true }: Props) {
  if (moves.length === 0) {
    return (
      <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        Todavía no hay movimientos. Cada entrada, venta, ajuste o retiro aparecerá aquí con lo que quedó después.
      </p>
    );
  }
  const when = (iso: string) =>
    new Date(iso).toLocaleString("es-NI", { dateStyle: "short", timeStyle: "short", timeZone: timezone });
  const detail = (m: KardexTableMove) => {
    const text = moveDetail(m);
    if (linkSales && m.sale_id && (m.kind === "venta" || m.kind === "anulacion")) {
      return <Link href={`/ventas/${m.sale_id}`} className="underline underline-offset-2 hover:text-primary">{text}</Link>;
    }
    return text || <span className="text-muted-foreground">—</span>;
  };
  const qty = (n: number) => (
    <span className={cn("font-medium tabular-nums", n > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-destructive")}>
      {n > 0 ? `+${n}` : `−${-n}`}
    </span>
  );

  return (
    <>
      <div className="hidden rounded-xl border bg-card sm:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Movimiento</TableHead>
              <TableHead>Detalle</TableHead>
              <TableHead className="text-right">Entra</TableHead>
              <TableHead className="text-right">Sale</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {moves.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="whitespace-nowrap text-sm text-muted-foreground tabular-nums">{when(m.created_at)}</TableCell>
                <TableCell className="whitespace-nowrap font-medium">{moveLabel(m.kind, useBrands)}</TableCell>
                <TableCell className="max-w-72 whitespace-normal break-words text-sm">{detail(m)}</TableCell>
                <TableCell className="text-right">{m.quantity > 0 ? qty(m.quantity) : ""}</TableCell>
                <TableCell className="text-right">{m.quantity < 0 ? qty(m.quantity) : ""}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{m.balance}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="divide-y rounded-xl border bg-card sm:hidden">
        {moves.map((m) => (
          <li key={m.id} className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">{moveLabel(m.kind, useBrands)}</p>
              <p className="text-sm break-words">{detail(m)}</p>
              <p className="text-xs text-muted-foreground tabular-nums">{when(m.created_at)}</p>
            </div>
            <div className="shrink-0 text-right">
              <p>{qty(m.quantity)}</p>
              <p className="text-xs text-muted-foreground">quedan <span className="font-semibold text-foreground tabular-nums">{m.balance}</span></p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
