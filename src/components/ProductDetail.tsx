"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { apiFetch } from "@/lib/api";
import { useCategories } from "@/lib/useCategories";
import type { Product } from "@/types/api";
import EditProductForm from "@/components/EditProductForm";
import Button from "@/components/Button";

import StockPanel from "@/components/StockPanel";

type ProductDetailProps = {
  productId: number;
};

export default function ProductDetail({ productId }: ProductDetailProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const { categories, categoryError } = useCategories();

  useEffect(() => {
    let ignore = false;

    async function loadProduct() {
      setLoading(true);
      setError(null);
      setProduct(null);
      setEditing(false);

      try {
        const res = await apiFetch(`/api/products/${productId}`);

        if (res.status === 404) {
          throw new Error("Product not found");
        }

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const json: Product = await res.json();

        if (!ignore) {
          setProduct(json);
        }
      } catch (error) {
        if (!ignore) {
          setError(error instanceof Error ? error.message : "Unknown error");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      ignore = true;
    };
  }, [productId]);

  if (loading) {
    return <p className="text-muted">Loading product...</p>;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-sm text-danger-fg">
          {error}
        </p>
        <Link href="/" className="text-sm text-muted hover:text-foreground">
          Back to products
        </Link>
      </div>
    );
  }

  if (!product) {
    return null;
  }
  if (editing) {
    return (
      <EditProductForm
        product={product}
        onSaved={(updated) => {
          setProduct(updated);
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

      <StockPanel product={product} onChanged={setProduct} />

      <div className="flex items-center gap-4">
        <Button onClick={() => setEditing(true)}>Edit</Button>

        <Link href="/" className="text-sm text-muted hover:text-foreground">
          Back to products
        </Link>
      </div>
    </div>
  );
}
