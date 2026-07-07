"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Gem, Package, Tags, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { useDashboardStats } from "@/features/products/hooks/use-products";
import { formatDate, formatUsd } from "@/features/products/utils";

export default function DashboardPage() {
  const { data, isLoading, error } = useDashboardStats();

  if (error) {
    return <EmptyState icon={Gem} title="Không tải được dữ liệu" description={error.message} />;
  }

  const categories = Object.entries(data?.categories ?? {}).sort((a, b) => b[1] - a[1]);
  const brands = Object.entries(data?.brandCounts ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Tổng quan cửa hàng Lily Jewelry.</p>
      </div>

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Tổng sản phẩm"
          value={data?.total}
          loading={isLoading}
          icon={<Package className="size-4.5" />}
        />
        <StatTile
          label="Đang giảm giá"
          value={data?.onSale}
          hint={data ? `${Math.round((data.onSale / Math.max(data.total, 1)) * 100)}% danh mục` : undefined}
          loading={isLoading}
          icon={<TrendingUp className="size-4.5" />}
        />
        <StatTile
          label="Thương hiệu"
          value={data?.brands}
          loading={isLoading}
          icon={<Tags className="size-4.5" />}
        />
        <StatTile
          label="Giá trị niêm yết"
          value={data ? formatUsd(data.inventoryUsd) : undefined}
          hint="theo giá bán hiện tại"
          loading={isLoading}
          icon={<Gem className="size-4.5" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Category distribution */}
        <BarListCard
          title="Sản phẩm theo danh mục"
          items={categories}
          loading={isLoading}
          hrefFor={(name) => `/products?category=${encodeURIComponent(name)}`}
        />
        {/* Top brands */}
        <BarListCard
          title="Top thương hiệu"
          items={brands}
          loading={isLoading}
          hrefFor={(name) => `/products?brand=${encodeURIComponent(name)}`}
        />
      </div>

      {/* Recent products */}
      <Card className="rounded-2xl">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Sản phẩm mới nhất</CardTitle>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-gold"
          >
            Xem tất cả <ArrowRight className="size-4" />
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : (
            <ul className="divide-y">
              {data?.recent.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/products/${p.id}`}
                    className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-accent/50"
                  >
                    <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border bg-muted">
                      {p.images?.[0] ? (
                        <Image src={p.images[0]} alt={p.name} fill sizes="44px" className="object-cover" />
                      ) : (
                        <Gem className="absolute inset-0 m-auto size-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.sku} · {formatDate(p.created_at)}
                      </p>
                    </div>
                    {p.on_sale && (
                      <Badge variant="outline" className="border-gold/50 text-gold">
                        {p.on_sale}
                      </Badge>
                    )}
                    <span className="text-sm font-medium tabular-nums">
                      {formatUsd(p.sale_usd ?? p.price_usd)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatTile({
  label,
  value,
  hint,
  icon,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <Card className="rounded-2xl transition-shadow hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-24" />
          ) : (
            <p className="mt-1 truncate text-[1.7rem] leading-tight font-semibold tracking-tight tabular-nums">
              {value ?? "—"}
            </p>
          )}
          {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gold/12 text-gold">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}

/**
 * Single-hue bar list (magnitude by category). Every row carries its own visible
 * text label + value, so identity/value never rely on the bar color alone.
 */
function BarListCard({
  title,
  items,
  loading,
  hrefFor,
}: {
  title: string;
  items: [string, number][];
  loading?: boolean;
  hrefFor: (name: string) => string;
}) {
  const max = Math.max(...items.map(([, n]) => n), 1);
  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 rounded-lg" />
            ))}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map(([name, count]) => (
              <li key={name}>
                <Link href={hrefFor(name)} className="group block">
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate transition-colors group-hover:text-gold">{name}</span>
                    <span className="text-muted-foreground tabular-nums">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gold transition-all duration-500"
                      style={{ width: `${(count / max) * 100}%` }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
