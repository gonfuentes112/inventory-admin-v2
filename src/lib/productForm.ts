import type { ProductCreate } from "@/types/api";

const MAX_QUANTITY = 2_147_483_647;

export type ProductFormValues = {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  quantity: string;
};

export type ProductFormErrors = Partial<
  Record<keyof ProductFormValues, string>
>;

export function validateProductForm(values: ProductFormValues): {
  errors: ProductFormErrors;
  payload: ProductCreate | null;
} {
  const errors: ProductFormErrors = {};

  const name = values.name.trim();
  const description = values.description.trim();
  const price = values.price.trim();
  const categoryId = values.categoryId.trim();
  const quantity = values.quantity.trim();

  // Name
  if (name.length < 1 || name.length > 200) {
    errors.name = "Name must be between 1 and 200 characters";
  }

  // Price
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(price)) {
    errors.price = "Enter a non-negative price with at most 2 decimals";
  }

  // Category
  const parsedCategoryId = Number(categoryId);

  if (
    categoryId === "" ||
    !Number.isSafeInteger(parsedCategoryId) ||
    parsedCategoryId <= 0
  ) {
    errors.categoryId = "Select a category";
  }

  // Quantity
  const parsedQuantity = Number(quantity);

  if (
    !/^\d+$/.test(quantity) ||
    !Number.isSafeInteger(parsedQuantity) ||
    parsedQuantity > MAX_QUANTITY
  ) {
    errors.quantity = "Quantity must be a non-negative whole number";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  const payload: ProductCreate = {
    name,
    description: description === "" ? null : description,
    price,
    category_id: parsedCategoryId,
    quantity: parsedQuantity,
  };

  return { errors, payload };
}
