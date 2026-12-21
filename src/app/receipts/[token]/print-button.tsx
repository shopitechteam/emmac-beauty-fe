"use client";

import { Printer } from "lucide-react";

export function PrintReceiptButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-emmac-line px-5 text-sm font-semibold text-emmac-ink hover:border-emmac-rose hover:text-emmac-rose"
    >
      <Printer size={15} /> Save or print
    </button>
  );
}
