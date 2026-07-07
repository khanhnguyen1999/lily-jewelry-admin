"use client";

import { use, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  Gem,
  Pencil,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { ImageLightbox } from "@/features/products/components/image-lightbox";
import {
  useDeleteProduct,
  useDuplicateProduct,
  useProduct,
} from "@/features/products/hooks/use-products";
import { formatDate, formatUsd, formatVnd, salePercent } from "@/features/products/utils";

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: product, isLoading, error } = useProduct(id);
  const deleteProduct = useDeleteProduct();
  const duplicate = useDuplicateProduct();
  const [activeImage, setActiveImage] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isLoading) return <DetailSkeleton />;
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

  const images = product.images ?? [];
  const pct = salePercent(product.price_usd, product.sale_usd);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1 text-muted-foreground">
            <Link href="/products">
              <ArrowLeft className="size-4" /> Sản phẩm
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="font-mono text-xs">{product.sku}</span>
            {product.brand && <Badge variant="outline">{product.brand}</Badge>}
            {product.category && <Badge variant="secondary">{product.category}</Badge>}
            {product.on_sale && (
              <Badge className="bg-gold text-black hover:bg-gold">{product.on_sale}</Badge>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => duplicate.mutate(product)}>
            <Copy className="size-4" /> Nhân bản
          </Button>
          <Button asChild size="sm">
            <Link href={`/products/${product.id}/edit`}>
              <Pencil className="size-4" /> Chỉnh sửa
            </Link>
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[26rem_1fr]">
        {/* Gallery */}
        <Card className="h-fit rounded-2xl">
          <CardContent className="space-y-3 p-4">
            <button
              type="button"
              className="relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl border bg-muted"
              onClick={() => images.length && setLightbox(activeImage)}
            >
              {images[activeImage] ? (
                <Image
                  src={images[activeImage]}
                  alt={product.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 416px"
                  className="object-cover transition-transform duration-500 hover:scale-105"
                  priority
                />
              ) : (
                <Gem className="absolute inset-0 m-auto size-10 text-muted-foreground" />
              )}
            </button>
            {images.length > 1 && (
              <div className="grid grid-cols-6 gap-2">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    className={`relative aspect-square overflow-hidden rounded-lg border transition-all ${
                      i === activeImage ? "ring-2 ring-gold" : "opacity-70 hover:opacity-100"
                    }`}
                    onClick={() => setActiveImage(i)}
                  >
                    <Image src={src} alt="" fill sizes="64px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info */}
        <div className="space-y-6">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Giá bán</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-x-8 gap-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Giá hiện tại</p>
                <p className="text-2xl font-semibold text-gold tabular-nums">
                  {formatUsd(product.sale_usd ?? product.price_usd)}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatVnd(product.sale_vnd ?? product.price_vnd)}
                </p>
              </div>
              {product.sale_usd != null && (
                <div>
                  <p className="text-xs text-muted-foreground">Giá gốc</p>
                  <p className="text-lg text-muted-foreground line-through tabular-nums">
                    {formatUsd(product.price_usd)}
                  </p>
                  <p className="text-sm text-muted-foreground line-through tabular-nums">
                    {formatVnd(product.price_vnd)}
                  </p>
                </div>
              )}
              {pct != null && (
                <Badge className="mb-1 bg-gold text-black hover:bg-gold">Tiết kiệm {pct}%</Badge>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Thông tin</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <InfoRow label="SKU" value={<span className="font-mono text-sm">{product.sku}</span>} />
                <InfoRow label="Thương hiệu" value={product.brand ?? "—"} />
                <InfoRow label="Danh mục" value={product.category ?? "—"} />
                <InfoRow label="Chất liệu" value={product.material ?? "—"} />
                <InfoRow
                  label="Tồn kho"
                  value={
                    product.stock ? (
                      <Badge
                        variant="outline"
                        className={
                          product.stock === "Còn hàng"
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "border-destructive/40 bg-destructive/10 text-destructive"
                        }
                      >
                        {product.stock}
                      </Badge>
                    ) : (
                      "—"
                    )
                  }
                />
                <InfoRow
                  label="URL gốc"
                  value={
                    product.url ? (
                      <a
                        href={product.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-gold hover:underline"
                      >
                        Xem trang gốc <ExternalLink className="size-3.5" />
                      </a>
                    ) : (
                      "—"
                    )
                  }
                />
                <InfoRow label="Ngày tạo" value={formatDate(product.created_at)} />
                <InfoRow label="Cập nhật" value={formatDate(product.updated_at)} />
              </dl>

              {(product.tags?.length ?? 0) > 0 && (
                <>
                  <Separator className="my-4" />
                  <p className="mb-2 text-xs font-medium text-muted-foreground uppercase">Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.tags!.map((t) => (
                      <Badge key={t} variant="secondary" className="rounded-lg">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </>
              )}

              {Object.keys(product.additional_info ?? {}).length > 0 && (
                <>
                  <Separator className="my-4" />
                  <p className="mb-2 text-xs font-medium text-muted-foreground uppercase">
                    Thông tin bổ sung
                  </p>
                  <dl className="divide-y rounded-xl border">
                    {Object.entries(product.additional_info!).map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[10rem_1fr] gap-3 px-3 py-2 text-sm">
                        <dt className="text-muted-foreground">{k}</dt>
                        <dd>{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </CardContent>
          </Card>

          {product.description && (
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-base">Mô tả</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                  {product.description}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ImageLightbox images={images} index={lightbox} onIndexChange={setLightbox} />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Xóa sản phẩm?"
        description={`“${product.name}” và toàn bộ ảnh trong Storage sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa vĩnh viễn"
        destructive
        loading={deleteProduct.isPending}
        onConfirm={async () => {
          await deleteProduct.mutateAsync(product);
          router.replace("/products");
        }}
      />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-96 max-w-full" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[26rem_1fr]">
        <Skeleton className="aspect-square rounded-2xl" />
        <div className="space-y-6">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
