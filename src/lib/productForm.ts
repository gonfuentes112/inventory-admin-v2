import type { ProductCreate } from "@/types/api";

const MAX_QUANTITY = 2_147_483_647;

// The database column is Numeric(12, 2):
// at most 10 digits before the point and 2 after it.
//
//   ^             start of the text
//   \d{1,10}      1 to 10 digits
//   (\.\d{1,2})?  optionally, a point followed by 1 or 2 digits
//   $             end of the text
//
// Accepts: "0", "19.9", "19.99"
// Rejects: "", "-1", "1.", ".5", "1.999", "1,50"
const PRICE_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

function isStorablePrice(text: string): boolean {
  return PRICE_PATTERN.test(text);
}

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
  if (!isStorablePrice(price)) {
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

  //   ^    start of the text
//   \d+  one or more digits
//   $    end of the text
//
// Accepts: "0", "42"
// Rejects: "", "-1", "1.5", " 3", "1e5"
const WHOLE_NUMBER_PATTERN = /^\d+$/;

function isWholeNumber(text: string): boolean {
  return WHOLE_NUMBER_PATTERN.test(text);
}

if (!isWholeNumber(quantity) || parsedQuantity > MAX_QUANTITY) {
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
