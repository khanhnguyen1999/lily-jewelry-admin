import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductsTable } from "@/features/products/components/products-table";

export const metadata: Metadata = { title: "Sản phẩm" };

export default function ProductsPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sản phẩm</h1>
        <p className="text-sm text-muted-foreground">
          Quản lý toàn bộ trang sức — tìm kiếm, lọc, sắp xếp và chỉnh sửa.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <ProductsTable />
      </Suspense>
    </div>
  );
}
