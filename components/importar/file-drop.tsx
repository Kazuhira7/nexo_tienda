"use client";

import { useRef } from "react";
import { FileIcon, UploadIcon } from "lucide-react";

interface FileDropProps {
  fileName: string | null;
  busy:     boolean;
  /** Shown while busy: "Leyendo el archivo". */
  busyText: string;
  onFile:   (file: File) => void;
}

/** Drop zone that also opens the file picker; accepts Excel (.xlsx) and CSV. */
export function FileDrop({ fileName, busy, busyText, onFile }: FileDropProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const open = () => fileRef.current?.click();
  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xlsm,.xls,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";   // choosing the same file again (after fixing it in Excel) must fire again
          if (f) onFile(f);
        }}
      />
      <div
        role="button"
        tabIndex={0}
        aria-label="Elegir archivo de Excel"
        aria-busy={busy}
        className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
          busy ? "pointer-events-none opacity-60" : "border-border hover:border-primary/50 hover:bg-muted/50"
        }`}
        onClick={open}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files[0];
          if (file) onFile(file);
        }}
      >
        <div className="flex flex-col items-center gap-2">
          {fileName ? <FileIcon className="size-10 text-primary" /> : <UploadIcon className="size-10 text-muted-foreground/50" />}
          {fileName && <p className="font-semibold break-all">{fileName}</p>}
          <p className="font-medium">
            {busy ? busyText : fileName ? "Toca para elegir otro archivo" : "Arrastra tu archivo de Excel aquí"}
          </p>
          {!fileName && <p className="text-sm text-muted-foreground">o toca para elegirlo (.xlsx o .csv)</p>}
        </div>
      </div>
    </>
  );
}

/** Opens the file picker from any button («Elegir otro archivo» in the mapping and preview steps). */
export function chooseFile(onFile: (file: File) => void) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".xlsx,.xlsm,.xls,.csv,.txt";
  input.onchange = () => {
    const f = input.files?.[0];
    if (f) onFile(f);
  };
  input.click();
}
