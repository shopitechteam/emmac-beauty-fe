import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MapPin, XCircle } from "lucide-react";
import { getPublic } from "@/lib/server-api";
import { money } from "@/lib/site";
import { PrintReceiptButton } from "./print-button";

/** A shop receipt as the API gives it: what was bought and paid, nothing staff-only. */
interface Receipt {
  reference: string;
  status: string;
  createdAt: string;
  customerName: string;
  servedBy: string;
  items: Array<{
    name: string;
    brand: string;
    label: string;
    quantity: number;
    unitPrice: number;
    listPrice: number;
    lineTotal: number;
  }>;
  totals: { subtotal: number; total: number; vatIncluded: number };
  payment: {
    method: "cash" | "mpesa" | "cod";
    status: string;
    receipt?: string;
    paidAt?: string | null;
    tendered?: number;
    change?: number;
  };
  refundedTotal?: number;
}

// The link is private to the customer it was sent to.
export const metadata: Metadata = {
  title: "Your receipt",
  robots: { index: false, follow: false },
};

function when(iso: string) {
  return new Date(iso).toLocaleString("en-KE", {
    timeZone: "Africa/Nairobi",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function ReceiptPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const receipt = await getPublic<Receipt>(`receipts/${token}`, true);
  if (!receipt) notFound();

  const paid = receipt.payment.status === "paid" && receipt.status !== "cancelled";
  const saved = receipt.items.reduce(
    (n, i) => n + Math.max(0, (i.listPrice || i.unitPrice) - i.unitPrice) * i.quantity,
    0,
  );
  const method = receipt.payment.method === "mpesa" ? "M-Pesa" : "Cash";
  const refunded = receipt.refundedTotal ?? 0;

  return (
    <div className="container py-10 sm:py-14 print:py-0">
      <article className="mx-auto max-w-md rounded-3xl border border-emmac-line bg-emmac-paper p-6 shadow-[0_18px_50px_-30px_rgba(63,42,44,0.45)] sm:p-8 print:max-w-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-col items-center gap-2 text-center">
          <span className={paid ? "text-emmac-rose" : "text-emmac-muted"}>
            {paid ? <CheckCircle2 size={34} /> : <XCircle size={34} />}
          </span>
          <p className="text-xs font-bold tracking-[0.16em] text-emmac-rose uppercase">
            Emmac Beauty
          </p>
          <h1 className="font-emmac-display text-3xl leading-tight text-emmac-berry">
            {paid ? "Thank you for shopping with us" : "This sale was not completed"}
          </h1>
          <p className="text-sm text-emmac-muted">
            {receipt.customerName ? `${receipt.customerName}, here` : "Here"} is your receipt from
            the shop.
          </p>
        </header>

        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-y border-dashed border-emmac-line py-4 text-sm">
          <dt className="text-emmac-muted">Receipt</dt>
          <dd className="text-right font-semibold tracking-wide">{receipt.reference}</dd>
          <dt className="text-emmac-muted">Date</dt>
          <dd className="text-right">{when(receipt.payment.paidAt ?? receipt.createdAt)}</dd>
          {receipt.servedBy && (
            <>
              <dt className="text-emmac-muted">Served by</dt>
              <dd className="text-right">{receipt.servedBy}</dd>
            </>
          )}
        </dl>

        <ul className="flex flex-col gap-3 py-4">
          {receipt.items.map((item, i) => (
            <li key={i} className="flex items-start justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-emmac-ink">{item.name}</p>
                <p className="text-xs text-emmac-muted">
                  {[item.brand, item.label].filter(Boolean).join(" · ")}
                </p>
                <p className="text-xs text-emmac-muted">
                  {item.quantity} × {money(item.unitPrice)}
                  {item.listPrice > item.unitPrice && (
                    <span className="ml-1 line-through">{money(item.listPrice)}</span>
                  )}
                </p>
              </div>
              <p className="shrink-0 font-semibold">{money(item.lineTotal)}</p>
            </li>
          ))}
        </ul>

        <dl className="flex flex-col gap-1.5 border-t border-dashed border-emmac-line pt-4 text-sm">
          {saved > 0 && (
            <div className="flex justify-between text-emmac-rose">
              <dt>You saved</dt>
              <dd>{money(saved)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between">
            <dt className="font-semibold">Total</dt>
            <dd className="font-emmac-display text-2xl text-emmac-berry">
              {money(receipt.totals.total)}
            </dd>
          </div>
          <div className="flex justify-between text-emmac-muted">
            <dt>Paid by</dt>
            <dd>
              {method}
              {receipt.payment.receipt && ` · ${receipt.payment.receipt}`}
            </dd>
          </div>
          {(receipt.payment.tendered ?? 0) > 0 && (
            <div className="flex justify-between text-emmac-muted">
              <dt>Cash given · change</dt>
              <dd>
                {money(receipt.payment.tendered ?? 0)} · {money(receipt.payment.change ?? 0)}
              </dd>
            </div>
          )}
          {refunded > 0 && (
            <div className="flex justify-between text-emmac-muted">
              <dt>Refunded</dt>
              <dd>{money(refunded)}</dd>
            </div>
          )}
          <p className="text-xs text-emmac-muted">
            Prices include VAT of {money(receipt.totals.vatIncluded)}.
          </p>
        </dl>

        <footer className="mt-6 flex flex-col items-center gap-3 border-t border-emmac-line pt-5 text-center text-sm text-emmac-muted">
          <p className="flex items-start gap-1.5">
            <MapPin size={15} className="mt-0.5 shrink-0 text-emmac-rose" />
            Mairo Inya, near the 4NTE and tuktuk stages, Nyahururu
          </p>
          <div className="flex flex-wrap justify-center gap-2 print:hidden">
            <PrintReceiptButton />
            <Link
              href="/shop"
              className="inline-flex min-h-11 items-center rounded-full bg-emmac-berry px-5 text-sm font-semibold text-white hover:bg-emmac-rose"
            >
              Shop online
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
