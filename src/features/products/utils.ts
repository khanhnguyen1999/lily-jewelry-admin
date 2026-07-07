import { BUCKET } from "@/lib/supabase";
import type { Product } from "./types";
import type { ProductFormParsed, ProductFormValues } from "./schemas";

export function formatUsd(v: number | null | undefined) {
  if (v == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v);
}

export function formatVnd(v: number | null | undefined) {
  if (v == null) return "—";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(v);
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function salePercent(price: number | null, sale: number | null) {
  if (!price || !sale || sale >= price) return null;
  return Math.round((1 - sale / price) * 100);
}

/** Extract the storage object path from a public URL of our bucket, or null if external. */
export function storagePathFromUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  if (i === -1) return null;
  return decodeURIComponent(url.slice(i + marker.length));
}

export function sanitizeFileName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();
}

/** Map a DB row to form values (additional_info object -> key/value rows). */
export function productToFormValues(p: Product): ProductFormValues {
  return {
    name: p.name ?? "",
    sku: p.sku ?? "",
    description: p.description ?? "",
    url: p.url ?? "",
    brand: p.brand ?? "",
    category: p.category ?? "",
    material: p.material ?? "",
    stock: p.stock ?? "Còn hàng",
    on_sale: p.on_sale ?? "",
    price_usd: p.price_usd ?? undefined,
    sale_usd: p.sale_usd,
    price_vnd: p.price_vnd,
    sale_vnd: p.sale_vnd,
    tags: p.tags ?? [],
    additional_info: Object.entries(p.additional_info ?? {}).map(([key, value]) => ({
      key,
      value: String(value),
    })),
    images: p.images ?? [],
  } as ProductFormValues;
}

/** Map parsed form values to a DB payload. */
export function formValuesToPayload(v: ProductFormParsed) {
  return {
    name: v.name,
    sku: v.sku,
    description: v.description || null,
    url: v.url || "",
    brand: v.brand || null,
    category: v.category || null,
    material: v.material || null,
    stock: v.stock || null,
    on_sale: v.on_sale || null,
    price_usd: v.price_usd,
    sale_usd: v.sale_usd,
    price_vnd: v.price_vnd,
    sale_vnd: v.sale_vnd,
    tags: v.tags,
    additional_info: Object.fromEntries(v.additional_info.map((r) => [r.key, r.value])),
    images: v.images,
  };
}
