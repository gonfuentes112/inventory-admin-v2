"use client";

import type { Product, Paginated } from "@/types/api";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Button from "./Button";
import {
  parseProductQuery,
  toSearchParams,
  hasActiveFilters,
} from "@/lib/productQuery";
import { withUpdates } from "@/lib/urlParams";
import Link from "next/link";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/api";

const LOW_STOCK_THRESHOLD = 10;
const PAGE_SIZE = 20;

export default function ProductList() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const query = parseProductQuery(searchParams);
  const page = query.page;

  const apiParams = toSearchParams(query);
  apiParams.set("page_size", String(PAGE_SIZE));

  const queryString = apiParams.toString();

  const { data, error, isPending, isError, isPlaceholderData } = useQuery({
    queryKey: ["products", queryString],
    queryFn: () =>
      fetchJson<Paginated<Product>>(`/api/products?${queryString}`),
    placeholderData: keepPreviousData,
  });

  if (isPending) {
    return <p className="text-muted">Loading...</p>;
  }

  if (isError) {
    return <p className="text-danger-fg">Error: {error.message}</p>;
  }

  if (!isPlaceholderData && data.total === 0) {
    return hasActiveFilters(query) ? (
      <div>
        <p>No products match these filters.</p>
        <Button onClick={() => router.push(pathname)} className="mt-3">
          Clear filters
        </Button>
      </div>
    ) : (
      <p>No products found.</p>
    );
  }

  return (
    <div className={isPlaceholderData ? "opacity-60" : ""}>
      {data.items.length === 0 ? (
        <div>
          {page >= data.pages ? (
            <p>
              Invalid page.
              <Button onClick={() => router.push(`${pathname}?page=1`)}>
                Go to page 1
              </Button>
            </p>
          ) : (
            <p>This page is empty.</p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                <th className="border-b border-border px-3 py-2 font-medium">
                  Name
                </th>
                <th className="border-b border-border px-3 py-2 font-medium">
                  Description
                </th>
                <th className="border-b border-border px-3 py-2 font-medium text-right">
                  Price
                </th>
                <th className="border-b border-border px-3 py-2 font-medium text-right">
                  Quantity
                </th>
              </tr>
            </thead>

            <tbody>
              {data.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-border"
                  data-testid={`product-row-${item.id}`}
                >
                  <td className="px-3 py-2">
                    <Link
                      href={`/products/${item.id}`}
                      className="hover:underline"
                    >
                      {item.name}
                    </Link>
                    {item.quantity < LOW_STOCK_THRESHOLD && (
                      <span className="ml-2 rounded-full bg-danger-bg px-2 py-1 text-xs font-medium text-danger-fg">
                        Low stock
                      </span>
                    )}
                  </td>

                  <td className="max-w-xs truncate px-3 py-2">
                    {item.description || "No description"}
                  </td>

                  <td className="px-3 py-2 text-right">{item.price}</td>

                  <td className="px-3 py-2 text-right">
                    {item.quantity < LOW_STOCK_THRESHOLD ? (
                      <span className="text-danger-fg">{item.quantity}</span>
                    ) : (
                      item.quantity
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pt-4 text-sm text-center">
        <p className="mb-3">Total products: {data.total}</p>

        <div className="flex items-center justify-center gap-3">
          <Button
            onClick={() => {
              const result = withUpdates(searchParams, {
                page: String(page - 1),
              });

              router.push(`${pathname}?${result}`);
            }}
            disabled={page === 1}
          >
            Previous
          </Button>

          <span>
            Page {page} of {data.pages}
          </span>

          <Button
            onClick={() => {
              const result = withUpdates(searchParams, {
                page: String(page + 1),
              });
              router.push(`${pathname}?${result}`);
            }}
            disabled={page >= data.pages}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
