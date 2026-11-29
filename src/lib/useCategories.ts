"use client";

import { useEffect, useState } from "react";
import type { Category } from "@/types/api";
import { apiFetch } from "@/lib/api";

export function useCategories() {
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

  return { categories, categoryError };
}
