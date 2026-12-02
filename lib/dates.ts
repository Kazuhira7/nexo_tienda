// Timezone-aware day helpers — pure, safe for client and server.
// The server runs in UTC, so "today" must always be computed in the org's timezone
// (organizations.timezone, default America/Managua).

export const DEFAULT_TIMEZONE = "America/Managua";

function safeZone(timeZone: string | null | undefined): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timeZone ?? DEFAULT_TIMEZONE });
    return timeZone ?? DEFAULT_TIMEZONE;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

/** Calendar date (YYYY-MM-DD) of `date` as seen in `timeZone`. */
export function localDateString(timeZone?: string | null, date: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: safeZone(timeZone),
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

/** Offset (ms) of `timeZone` from UTC at instant `date` (e.g. Managua → −6 h). */
function zoneOffsetMs(timeZone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * UTC instants [start, end) covering the local calendar day `day` (YYYY-MM-DD) in `timeZone`.
 * Use with `.gte("created_at", start).lt("created_at", end)`.
 */
export function localDayRange(day: string, timeZone?: string | null): { start: string; end: string } {
  const zone = safeZone(timeZone);
  const [y, m, d] = day.split("-").map(Number);
  const toUtc = (yy: number, mm: number, dd: number) => {
    const guess = new Date(Date.UTC(yy, mm - 1, dd));
    // Re-evaluate the offset at the corrected instant to handle DST boundaries
    const first = guess.getTime() - zoneOffsetMs(zone, guess);
    return new Date(guess.getTime() - zoneOffsetMs(zone, new Date(first)));
  };
  return {
    start: toUtc(y, m, d).toISOString(),
    end:   toUtc(y, m, d + 1).toISOString(),
  };
}

/** Adds `days` to a calendar date (YYYY-MM-DD → YYYY-MM-DD), timezone-free. */
export function shiftDay(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** True for a valid YYYY-MM-DD string. */
export function isDayString(value: string | undefined | null): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** UTC instants [start, end) covering local days `from`..`to` (inclusive) in `timeZone`. */
export function localPeriodRange(from: string, to: string, timeZone?: string | null): { start: string; end: string } {
  return { start: localDayRange(from, timeZone).start, end: localDayRange(to, timeZone).end };
}

/** Current half-month (1–15 or 16–end) in `timeZone`, as YYYY-MM-DD bounds. */
export function currentFortnight(timeZone?: string | null): { start: string; end: string } {
  return periodContaining(localDateString(timeZone), "quincenal");
}

// ── Settlement periods ─────────────────────────────────────────────────────
// How often brands are settled (organizations.settlement_period):
// "quincenal" = 1–15 and 16–end of month; "mensual" = 1–end of month.
export type PeriodKind = "quincenal" | "mensual";
export interface Period { start: string; end: string }

/** The `kind` period (YYYY-MM-DD bounds) that contains the calendar day `day`. */
export function periodContaining(day: string, kind: PeriodKind): Period {
  const [y, m, d] = day.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const month = `${y}-${pad(m)}`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (kind === "mensual") return { start: `${month}-01`, end: `${month}-${pad(lastDay)}` };
  return d <= 15
    ? { start: `${month}-01`, end: `${month}-15` }
    : { start: `${month}-16`, end: `${month}-${pad(lastDay)}` };
}

/** The period in progress today, in `timeZone`. */
export function currentPeriod(kind: PeriodKind, timeZone?: string | null, now: Date = new Date()): Period {
  return periodContaining(localDateString(timeZone, now), kind);
}

/** The period right before `period`. */
export function previousPeriod(period: Period, kind: PeriodKind): Period {
  return periodContaining(shiftDay(period.start, -1), kind);
}

/** The period right after `period`. */
export function nextPeriod(period: Period, kind: PeriodKind): Period {
  return periodContaining(shiftDay(period.end, 1), kind);
}

/** True once the last day of the period is over in `timeZone`, so it can be settled. */
export function hasPeriodEnded(periodEnd: string, timeZone?: string | null, now: Date = new Date()): boolean {
  return localDateString(timeZone, now) > periodEnd;
}

/** Which kind of period `start`..`end` is (a whole fortnight or calendar month), or null. */
export function periodKindOf(start: string, end: string): PeriodKind | null {
  if (!isDayString(start) || !isDayString(end)) return null;
  for (const kind of ["quincenal", "mensual"] as const) {
    const p = periodContaining(start, kind);
    if (p.start === start && p.end === end) return kind;
  }
  return null;
}

/** The last `count` periods, newest first, starting with the one in progress (`open`). */
export function recentPeriods(
  kind: PeriodKind, timeZone?: string | null, count = 8, now: Date = new Date(),
): (Period & { open: boolean })[] {
  const list: (Period & { open: boolean })[] = [];
  let p = currentPeriod(kind, timeZone, now);
  while (list.length < count) {
    list.push({ ...p, open: !hasPeriodEnded(p.end, timeZone, now) });
    p = previousPeriod(p, kind);
  }
  return list;
}

export interface ResolvedPeriod extends Period {
  kind:    PeriodKind;
  /** The period hasn't ended yet (it can be previewed, not settled). */
  open:    boolean;
  prev:    Period;
  /** Null when the selected period is the one in progress. */
  next:    Period | null;
  /** Choices for the period selector, newest first; always includes the selected one. */
  options: { start: string; end: string; label: string }[];
}

/**
 * The period a screen shows, from ?from=&to= (snapped to a whole fortnight or month) or,
 * without them, the one in progress (`fallback: "current"`) or the last ended one ("last-ended").
 */
export function resolvePeriod(
  kind: PeriodKind,
  timeZone: string | null | undefined,
  from: string | undefined,
  to: string | undefined,
  fallback: "current" | "last-ended",
  now: Date = new Date(),
): ResolvedPeriod {
  const current = currentPeriod(kind, timeZone, now);
  let period: Period;
  let periodKind = kind;
  if (isDayString(from) && from <= current.end) {
    const exact = isDayString(to) ? periodKindOf(from, to) : null;
    periodKind = exact ?? kind;
    period = exact ? { start: from, end: to! } : periodContaining(from, kind);
  } else {
    period = fallback === "current" ? current : previousPeriod(current, kind);
  }

  const open = !hasPeriodEnded(period.end, timeZone, now);
  const label = (p: Period, isOpen: boolean) => `${periodLabel(p.start, p.end)}${isOpen ? " · en curso" : ""}`;
  const options = recentPeriods(kind, timeZone, kind === "mensual" ? 6 : 8, now)
    .map((p) => ({ start: p.start, end: p.end, label: label(p, p.open) }));
  if (!options.some((o) => o.start === period.start && o.end === period.end)) {
    options.push({ start: period.start, end: period.end, label: label(period, open) });
  }

  return {
    ...period,
    kind: periodKind,
    open,
    prev: previousPeriod(period, periodKind),
    next: open ? null : nextPeriod(period, periodKind),
    options,
  };
}

/** "15 de diciembre de 2026" for a YYYY-MM-DD day. */
export function dayLabel(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("es-NI", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

/** "1–15 de noviembre de 2026" / "28 de octubre – 3 de noviembre de 2026" for YYYY-MM-DD bounds. */
export function periodLabel(from: string, to: string): string {
  const a = new Date(`${from}T12:00:00Z`);
  const b = new Date(`${to}T12:00:00Z`);
  const month = (d: Date) => d.toLocaleDateString("es-NI", { month: "long", year: "numeric", timeZone: "UTC" });
  return a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()
    ? `${a.getUTCDate()}–${b.getUTCDate()} de ${month(a)}`
    : `${a.getUTCDate()} de ${month(a).replace(/ de \d{4}$/, "")} – ${b.getUTCDate()} de ${month(b)}`;
}
