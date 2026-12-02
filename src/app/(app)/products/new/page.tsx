import Link from "next/link";
import ProductForm from "@/components/ProductForm";
import { Suspense } from "react";

export default function NewProductPage() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="mb-6 text-2xl font-bold">New product</h1>
      <Suspense fallback={<p className="text-muted">Loading...</p>}>
        <ProductForm />
      </Suspense>
      <div className="mt-6">
        <Link href="/" className="text-sm text-muted hover:text-foreground">
          Cancel
        </Link>
      </div>
    </main>
  );
}
