import ProductList from "@/components/ProductList";
import { Suspense } from "react";
import ProductFilters from "@/components/ProductFilters";
import Link from "next/link";
export default function Home() {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link
          href="/products/new"
          className="rounded border border-border px-3 py-1 hover:bg-hover"
        >
          New product
        </Link>
      </div>
      <Suspense fallback={<p className="text-muted">Loading...</p>}>
        <ProductFilters />
        <div className="mt-4">
          <ProductList />
        </div>
      </Suspense>
    </main>
  );
}
