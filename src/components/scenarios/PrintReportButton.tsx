"use client";

import { PrinterIcon } from "@/components/Icons";

export function PrintReportButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
    >
      <PrinterIcon className="size-4" />
      <span>Export PDF / Print</span>
    </button>
  );
}
