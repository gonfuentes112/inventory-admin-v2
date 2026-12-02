"use client";
const STALE_TIME = 5 * 60 * 1000; //five minutes

import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/api";
import type { Category } from "@/types/api";

export function useCategories() {
  const { data, error } = useQuery({
    queryKey: ["categories"],
    queryFn: () => fetchJson<Category[]>("/api/categories"),
    staleTime: STALE_TIME,
  });

  return {
    categories: data ?? [],
    categoryError: error instanceof Error ? error.message : null,
  };
}
