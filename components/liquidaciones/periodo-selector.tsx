"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Range = { start: string; end: string };

interface Props {
  value:   Range;
  options: (Range & { label: string })[];
  prev:    Range | null;
  next:    Range | null;
}

/** Fortnight / month picker. Period math happens on the server (resolvePeriod in lib/dates). */
export default function PeriodoSelector({ value, options, prev, next }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const go = (p: Range) => router.push(`${pathname}?from=${p.start}&to=${p.end}`);

  const currentValue = `${value.start}|${value.end}`;
  const currentLabel = options.find((o) => o.start === value.start && o.end === value.end)?.label ?? "";

  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <Button
        variant="outline"
        size="icon"
        className="size-11 shrink-0"
        aria-label="Periodo anterior"
        disabled={!prev}
        onClick={() => prev && go(prev)}
      >
        <ChevronLeftIcon className="size-5" />
      </Button>
      <Select
        value={currentValue}
        onValueChange={(val) => {
          if (typeof val !== "string" || !val) return;
          const [start, end] = val.split("|");
          go({ start, end });
        }}
      >
        <SelectTrigger
          aria-label="Periodo"
          className="min-w-0 flex-1 whitespace-normal text-left data-[size=default]:h-auto min-h-11 sm:w-72 sm:flex-none *:data-[slot=select-value]:line-clamp-none"
        >
          <SelectValue>{currentLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={`${o.start}|${o.end}`} value={`${o.start}|${o.end}`} className="min-h-11">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="icon"
        className="size-11 shrink-0"
        aria-label="Periodo siguiente"
        disabled={!next}
        onClick={() => next && go(next)}
      >
        <ChevronRightIcon className="size-5" />
      </Button>
    </div>
  );
}
