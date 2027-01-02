import type { StockState } from "@/lib/types";

export function PdpStockBadge({ state, stock }: { state: StockState; stock: number }) {
  const content = {
    in: {
      label: "In stock",
      detail: "Available to order now. Choose delivery at checkout.",
    },
    low: {
      label: "Low stock",
      detail: `Only ${stock} ${stock === 1 ? "item" : "items"} left for this option.`,
    },
    out: {
      label: "Out of stock",
      detail: "We can tell you the moment it is back.",
    },
    onRequest: {
      label: "Available on request",
      detail: "Delivery timing will be confirmed at checkout.",
    },
  }[state];

  return (
    <div className={`pdp-stock-card pdp-stock-card--${state}`}>
      <span className="pdp-stock-dot" aria-hidden="true" />
      <div>
        <strong>{content.label}</strong>
        <p>{content.detail}</p>
      </div>
    </div>
  );
}
