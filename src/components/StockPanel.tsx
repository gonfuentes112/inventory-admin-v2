"use client";

import { useState } from "react";

import { apiFetch } from "@/lib/api";
import { parseStockAmount } from "@/lib/productForm";
import type { Product } from "@/types/api";
import Button from "@/components/Button";

type StockPanelProps = {
  product: Product;
  onChanged: (updated: Product) => void;
};

export default function StockPanel({ product, onChanged }: StockPanelProps) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function changeStock(action: "add" | "remove") {
    const quantity = parseStockAmount(amount);

    if (quantity === null) {
      setError("Enter a whole number greater than 0");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await apiFetch(
        `/api/products/${product.id}/stock/${action}`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({ quantity }),
        },
      );

      if (res.ok) {
        const updated: Product = await res.json();
        onChanged(updated);
        setAmount("");
        return;
      }

      if ([400, 404, 409].includes(res.status)) {
        const body: { detail?: string } = await res.json();
        setError(body.detail ?? "Could not change stock.");
        return;
      }

      if (res.status === 403) {
        setError("You don't have permission to change this product's stock.");
        return;
      }

      setError(`Failed to change stock (HTTP ${res.status}).`);
    } catch {
      setError(
        "Could not reach the server. Reload to check the quantity before trying again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-3 rounded border border-border p-4">
      <h2 className="font-semibold">Stock</h2>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Amount</span>
        <input
          type="text"
          inputMode="numeric"
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
            setError(null);
          }}
          className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
        />
      </label>

      {error && (
        <p role="alert" className="text-sm text-danger-fg">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          onClick={() => changeStock("add")}
          disabled={submitting}
        >
          Add stock
        </Button>

        <Button
          type="button"
          onClick={() => changeStock("remove")}
          disabled={submitting}
        >
          Remove stock
        </Button>
      </div>
    </section>
  );
}
