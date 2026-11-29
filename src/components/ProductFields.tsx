"use client";

import type {
  ProductDetailsValues,
  ProductFormErrors,
} from "@/lib/productForm";
import { useCategories } from "@/lib/useCategories";

type ProductFieldsProps = {
  values: ProductDetailsValues;
  errors: ProductFormErrors;
  onChange: (name: keyof ProductDetailsValues, value: string) => void;
};

export default function ProductFields({
  values,
  errors,
  onChange,
}: ProductFieldsProps) {
  const { categories, categoryError } = useCategories();

  return (
    <>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Name</span>
        <input
          type="text"
          value={values.name}
          onChange={(event) => onChange("name", event.target.value)}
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
          onChange={(event) => onChange("description", event.target.value)}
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
          onChange={(event) => onChange("price", event.target.value)}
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
          onChange={(event) => onChange("categoryId", event.target.value)}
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
    </>
  );
}
