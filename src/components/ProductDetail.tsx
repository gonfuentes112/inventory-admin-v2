"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError, fetchJson } from "@/lib/api";
import Link from "next/link";

import { useCategories } from "@/lib/useCategories";
import type { Product } from "@/types/api";
import EditProductForm from "@/components/EditProductForm";
import Button from "@/components/Button";

import StockPanel from "@/components/StockPanel";

type ProductDetailProps = {
  productId: number;
};

export default function ProductDetail({ productId }: ProductDetailProps) {
  const [editing, setEditing] = useState(false);

  const { categories, categoryError } = useCategories();

  const queryClient = useQueryClient();

  const {
    data: product,
    error,
    isPending,
    isLoadingError,
  } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => fetchJson<Product>(`/api/products/${productId}`),
  });

  // Called after a save or stock change, with the product the API returned.
  function handleProductChanged(updated: Product) {
    queryClient.setQueryData(["product", productId], updated);
    queryClient.invalidateQueries({ queryKey: ["products"] });
  }

  if (isPending) {
    return <p className="text-muted">Loading product...</p>;
  }

  if (isLoadingError) {
    const message =
      error instanceof ApiError && error.status === 404
        ? "Product not found"
        : error.message;

    return (
      <div className="space-y-4">
        <p role="alert" className="text-sm text-danger-fg">
          {message}
        </p>

        <Link href="/" className="text-sm text-muted hover:text-foreground">
          Back to products
        </Link>
      </div>
    );
  }

  if (editing) {
    return (
      <EditProductForm
        product={product}
        onSaved={(updated) => {
          handleProductChanged(updated);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  const category = categories.find((item) => item.id === product.category_id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{product.name}</h1>
        <p className="mt-2 text-muted">
          {product.description || "No description"}
        </p>
      </div>

      <dl className="space-y-3">
        <div>
          <dt className="text-sm font-medium text-muted">Price</dt>
          <dd>{product.price}</dd>
        </div>

        <div>
          <dt className="text-sm font-medium text-muted">Quantity</dt>
          <dd>{product.quantity}</dd>
        </div>

        <div>
          <dt className="text-sm font-medium text-muted">Category</dt>
          <dd>
            {category?.name ?? (categoryError ? "Unavailable" : "Loading...")}
          </dd>
        </div>
      </dl>

      <StockPanel product={product} onChanged={handleProductChanged} />

      <div className="flex items-center gap-4">
        <Button onClick={() => setEditing(true)}>Edit</Button>

        <Link href="/" className="text-sm text-muted hover:text-foreground">
          Back to products
        </Link>
      </div>
    </div>
  );
}
