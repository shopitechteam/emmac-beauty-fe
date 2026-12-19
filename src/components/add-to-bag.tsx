"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import type { Cart, Variant } from "@/lib/types";
import { money } from "@/lib/site";
export function AddToBag({ productId, variants }: { productId: string; variants: Variant[] }) {
  const [selected, setSelected] = useState(variants[0]?.id || "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const client = useQueryClient();
  const variant = variants.find((v) => v.id === selected);
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<Cart>("cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, variantId: selected, quantity }),
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["cart"] });
      setAdded(true);
      setTimeout(() => setAdded(false), 2500);
    },
  });
  if (!variants.length) return <p className="notice">This product is not available yet.</p>;
  return (
    <div className="purchase-box">
      {variants.length > 1 && (
        <>
          <label className="field-label" htmlFor="variant">
            Choose an option
          </label>
          <select id="variant" value={selected} onChange={(e) => setSelected(e.target.value)}>
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.attributes?.map((a) => a.value || a.name).join(" · ") || v.sku} —{" "}
                {money(v.price)}
              </option>
            ))}
          </select>
        </>
      )}
      <div className="purchase-controls">
        <div className="quantity-control">
          <button
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span>{quantity}</span>
          <button
            onClick={() => setQuantity(Math.min(99, quantity + 1))}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <button
          className="button button-dark add-button"
          disabled={
            mutation.isPending || !variant || (!variant.isOnRequest && variant.stock < quantity)
          }
          onClick={() => mutation.mutate()}
        >
          {added ? <Check size={18} /> : <ShoppingBag size={18} />}{" "}
          {mutation.isPending ? "Adding..." : added ? "Added to bag" : "Add to bag"}
        </button>
      </div>
      {mutation.isError && (
        <p role="alert" className="form-error">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
