"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api";
import {
  validateProductForm,
  type ProductFormValues,
  type ProductFormErrors,
} from "@/lib/productForm";
import type { Category } from "@/types/api";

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

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadCategories() {
      try {
        const res = await apiFetch("/api/categories");

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const json: Category[] = await res.json();

        if (!ignore) {
          setCategories(json);
        }
      } catch (error) {
        if (!ignore) {
          setCategoryError(
            error instanceof Error ? error.message : "Unknown error",
          );
        }
      }
    }

    loadCategories();

    return () => {
      ignore = true;
    };
  }, []);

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
        setValues(EMPTY_VALUES);
        router.push("/?sort_by=id&sort_order=desc");
        return;
      }

      if (res.status === 422) {
        const body = (await res.json()) as {
          detail?: {
            loc?: (string | number)[];
            msg?: string;
          }[];
        };

        const fieldMap: Record<string, keyof ProductFormValues> = {
          name: "name",
          description: "description",
          price: "price",
          category_id: "categoryId",
          quantity: "quantity",
        };

        const serverErrors: ProductFormErrors = {};
        let generalError: string | null = null;

        for (const issue of body.detail ?? []) {
          const fieldName = String(issue.loc?.[1] ?? "");
          const formField = fieldMap[fieldName];
          const message = issue.msg ?? "Invalid value";

          if (formField) {
            serverErrors[formField] = message;
          } else {
            generalError = message;
          }
        }

        setErrors(serverErrors);

        if (generalError) {
          setFormError(generalError);
        } else if (Object.keys(serverErrors).length === 0) {
          setFormError("The server rejected the submitted data.");
        }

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
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Name</span>
        <input
          type="text"
          value={values.name}
          onChange={(event) => setField("name", event.target.value)}
          className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
          aria-invalid={!!errors.name}
        />
        {errors.name && (
          <span role="alert" className="mt-1 block text-sm text-danger-fg">
            {errors.name}
          </span>
        )}
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Description</span>
        <textarea
          value={values.description}
          onChange={(event) => setField("description", event.target.value)}
          className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
          aria-invalid={!!errors.description}
        />
        {errors.description && (
          <span role="alert" className="mt-1 block text-sm text-danger-fg">
            {errors.description}
          </span>
        )}
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Price</span>
        <input
          type="text"
          inputMode="decimal"
          value={values.price}
          onChange={(event) => setField("price", event.target.value)}
          className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
          aria-invalid={!!errors.price}
        />
        {errors.price && (
          <span role="alert" className="mt-1 block text-sm text-danger-fg">
            {errors.price}
          </span>
        )}
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Category</span>
        <select
          value={values.categoryId}
          onChange={(event) => setField("categoryId", event.target.value)}
          className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
          aria-invalid={!!errors.categoryId}
        >
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        {errors.categoryId && (
          <span role="alert" className="mt-1 block text-sm text-danger-fg">
            {errors.categoryId}
          </span>
        )}

        {categoryError && (
          <span role="alert" className="mt-1 block text-sm text-danger-fg">
            Could not load categories: {categoryError}
          </span>
        )}
      </label>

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
