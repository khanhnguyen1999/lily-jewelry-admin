"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Gem } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { ProductForm } from "@/features/products/components/product-form";
import { useProduct, useUpdateProduct } from "@/features/products/hooks/use-products";
import { formValuesToPayload, productToFormValues } from "@/features/products/utils";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: product, isLoading, error } = useProduct(id);
  const update = useUpdateProduct(id);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
          <div className="space-y-6">
            <Skeleton className="h-96 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-56 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <EmptyState
        icon={Gem}
        title="Không tìm thấy sản phẩm"
        description={error?.message}
        action={
          <Button asChild variant="outline">
            <Link href="/products">
              <ArrowLeft className="size-4" /> Về danh sách
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1 text-muted-foreground">
          <Link href={`/products/${product.id}`}>
            <ArrowLeft className="size-4" /> {product.name}
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Chỉnh sửa sản phẩm</h1>
        <p className="text-sm text-muted-foreground">
          SKU <span className="font-mono">{product.sku}</span>
        </p>
      </div>

      <ProductForm
        key={product.updated_at}
        defaultValues={productToFormValues(product)}
        imageFolder={product.sku || product.id}
        submitLabel="Lưu thay đổi"
        saving={update.isPending}
        onSubmit={async (values) => {
          await update.mutateAsync(formValuesToPayload(values));
          router.push(`/products/${product.id}`);
        }}
      />
    </div>
  );
}
