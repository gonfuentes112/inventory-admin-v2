"use client";

import { useState } from "react";

import { apiFetch } from "@/lib/api";
import {
  validateProductDetails,
  mapServerErrors,
  type ProductDetailsValues,
  type ProductFormErrors,
} from "@/lib/productForm";
import type { Product } from "@/types/api";

import ProductFields from "@/components/ProductFields";
import Button from "@/components/Button";

type EditProductFormProps = {
  product: Product;
  onSaved: (updated: Product) => void;
  onCancel: () => void;
};

export default function EditProductForm({
  product,
  onSaved,
  onCancel,
}: EditProductFormProps) {
  const [values, setValues] = useState<ProductDetailsValues>({
    name: product.name,
    description: product.description ?? "",
    price: product.price,
    categoryId: String(product.category_id),
  });

  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function setField(name: keyof ProductDetailsValues, value: string) {
    setValues((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: undefined,
    }));
  }

  async function onSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = validateProductDetails(values);

    if (!result.payload) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await apiFetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(result.payload),
      });

      if (res.ok) {
        const updated: Product = await res.json();
        onSaved(updated);
        return;
      }

      if (res.status === 422) {
        const mapped = mapServerErrors(await res.json());
        setErrors(mapped.errors);
        setFormError(mapped.formError);
        return;
      }

      if (res.status === 403) {
        setFormError("You don't have permission to edit this product.");
        return;
      }

      if (res.status === 404) {
        const body: { detail?: string } = await res.json();
        setFormError(body.detail ?? "Not found.");
        return;
      }

      setFormError(`Failed to save product (HTTP ${res.status}).`);
    } catch {
      setFormError("Could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <h1 className="text-2xl font-bold">Edit product</h1>

      <ProductFields values={values} errors={errors} onChange={setField} />

      {formError && (
        <p role="alert" className="text-sm text-danger-fg">
          {formError}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-primary px-3 py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Save changes"}
        </button>

        <Button type="button" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
