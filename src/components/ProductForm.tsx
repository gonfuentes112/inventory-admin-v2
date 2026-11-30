"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

import {
  validateProductForm,
  type ProductFormValues,
  type ProductFormErrors,
  mapServerErrors,
} from "@/lib/productForm";
import ProductFields from "@/components/ProductFields";
import type { Product } from "@/types/api";

const EMPTY_VALUES: ProductFormValues = {
  name: "",
  description: "",
  price: "",
  categoryId: "",
  quantity: "",
};

export default function ProductForm() {
  const router = useRouter();

  const [values, setValues] = useState<ProductFormValues>(EMPTY_VALUES);

  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function setField(name: keyof ProductFormValues, value: string) {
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

    const result = validateProductForm(values);

    if (!result.payload) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await apiFetch("/api/products", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(result.payload),
      });

      if (res.ok) {
        const created: Product = await res.json();
        setValues(EMPTY_VALUES);
        router.push(`/products/${created.id}`);
        return;
      }

      if (res.status === 422) {
        const mapped = mapServerErrors(await res.json());
        setErrors(mapped.errors);
        setFormError(mapped.formError);
        return;
      }

      if (res.status === 404) {
        setErrors({
          categoryId: "That category no longer exists. Reload the page.",
        });
        return;
      }

      if (res.status === 403) {
        setFormError("You don't have permission to create products.");
      } else {
        setFormError(`Failed to create product (HTTP ${res.status}).`);
      }
    } catch {
      setFormError("Could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <ProductFields values={values} errors={errors} onChange={setField} />
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Quantity</span>
        <input
          type="text"
          inputMode="numeric"
          value={values.quantity}
          onChange={(event) => setField("quantity", event.target.value)}
          className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
          aria-invalid={!!errors.quantity}
        />
        {errors.quantity && (
          <span role="alert" className="mt-1 block text-sm text-danger-fg">
            {errors.quantity}
          </span>
        )}
      </label>

      {formError && (
        <p role="alert" className="text-sm text-danger-fg">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded bg-primary px-3 py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Create product"}
      </button>
    </form>
  );
}
