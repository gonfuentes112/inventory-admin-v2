import type { ProductCreate, ProductUpdate } from "@/types/api";

export type ProductDetailsValues = Omit<ProductFormValues, "quantity">;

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

export function validateProductDetails(values: ProductDetailsValues): {
  errors: ProductFormErrors;
  payload: ProductUpdate | null;
} {
  const errors: ProductFormErrors = {};

  const name = values.name.trim();
  const description = values.description.trim();
  const price = values.price.trim();
  const categoryId = values.categoryId.trim();

  if (name.length < 1 || name.length > 200) {
    errors.name = "Name must be between 1 and 200 characters";
  }

  if (!isStorablePrice(price)) {
    errors.price = "Enter a valid non-negative price";
  }

  const parsedCategoryId = Number(categoryId);

  if (
    categoryId === "" ||
    !Number.isSafeInteger(parsedCategoryId) ||
    parsedCategoryId <= 0
  ) {
    errors.categoryId = "Select a category";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  return {
    errors,
    payload: {
      name,
      description,
      price,
      category_id: parsedCategoryId,
    },
  };
}

export function validateProductForm(values: ProductFormValues): {
  errors: ProductFormErrors;
  payload: ProductCreate | null;
} {
  const details = validateProductDetails(values);
  const errors: ProductFormErrors = { ...details.errors };

  const quantity = values.quantity.trim();

  // Quantity
  const parsedQuantity = Number(quantity);

  if (!isWholeNumber(quantity) || parsedQuantity > MAX_QUANTITY) {
    errors.quantity = "Quantity must be a non-negative whole number";
  }

  if (!details.payload || errors.quantity) {
    return { errors, payload: null };
  }

  const payload: ProductCreate = {
    ...details.payload,
    description: details.payload.description || null,
    quantity: parsedQuantity,
  };

  return { errors, payload };
}

type ValidationErrorBody = {
  detail?: { loc?: (string | number)[]; msg?: string }[];
};

const SERVER_FIELD_MAP: Record<string, keyof ProductFormValues> = {
  name: "name",
  description: "description",
  price: "price",
  category_id: "categoryId",
  quantity: "quantity",
};

// Turns FastAPI's 422 response body into errors the form can display.
export function mapServerErrors(body: ValidationErrorBody): {
  errors: ProductFormErrors;
  formError: string | null;
} {
  const errors: ProductFormErrors = {};
  let formError: string | null = null;

  for (const issue of body.detail ?? []) {
    const formField = SERVER_FIELD_MAP[String(issue.loc?.[1] ?? "")];
    const message = issue.msg ?? "Invalid value";

    if (formField) {
      errors[formField] = message;
    } else {
      formError = message;
    }
  }

  if (!formError && Object.keys(errors).length === 0) {
    formError = "The server rejected the submitted data.";
  }

  return { errors, formError };
}

export function parseStockAmount(text: string): number | null {
  const trimmed = text.trim();

  if (!isWholeNumber(trimmed)) {
    return null;
  }

  const amount = Number(trimmed);

  if (amount < 1 || amount > MAX_QUANTITY) {
    return null;
  }

  return amount;
}
