"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ProductForm } from "@/features/products/components/product-form";
import { useCreateProduct } from "@/features/products/hooks/use-products";
import { formValuesToPayload } from "@/features/products/utils";

export default function NewProductPage() {
  const router = useRouter();
  const create = useCreateProduct();
  // stable per-mount draft folder so images land in one place before the row exists
  const draftFolder = useMemo(() => `drafts/${crypto.randomUUID().slice(0, 8)}`, []);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Thêm sản phẩm</h1>
        <p className="text-sm text-muted-foreground">
          Bản nháp tự lưu trên trình duyệt — thoát ra vẫn còn.
        </p>
      </div>
      <ProductForm
        imageFolder={draftFolder}
        submitLabel="Tạo sản phẩm"
        saving={create.isPending}
        draftKey="product-draft"
        onSubmit={async (values) => {
          const product = await create.mutateAsync(formValuesToPayload(values));
          router.replace(`/products/${product.id}`);
        }}
      />
    </div>
  );
}
