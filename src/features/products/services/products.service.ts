import { supabase } from "@/lib/supabase";
import type {
  FacetOptions,
  Product,
  ProductListParams,
  ProductListResult,
} from "../types";
import { deleteFolder, removeUnusedImages } from "./storage.service";
import { storagePathFromUrl } from "../utils";

const TABLE = "products";

export async function getProducts(params: ProductListParams): Promise<ProductListResult> {
  const { page, pageSize, filters, sort } = params;
  let q = supabase.from(TABLE).select("*", { count: "exact" });

  if (filters.search.trim()) {
    const s = filters.search.trim().replaceAll(",", " ");
    q = q.or(`name.ilike.%${s}%,sku.ilike.%${s}%,brand.ilike.%${s}%`);
  }
  if (filters.brand) q = q.eq("brand", filters.brand);
  if (filters.category) q = q.eq("category", filters.category);
  if (filters.stock) q = q.eq("stock", filters.stock);

  q = q.order(sort.column, { ascending: !sort.desc, nullsFirst: false });
  const from = page * pageSize;
  q = q.range(from, from + pageSize - 1);

  const { data, count, error } = await q;
  if (error) throw new Error(error.message);
  return { rows: (data ?? []) as Product[], count: count ?? 0 };
}

export async function getProduct(id: string): Promise<Product> {
  const { data, error } = await supabase.from(TABLE).select("*").eq("id", id).single();
  if (error) throw new Error(error.message);
  return data as Product;
}

export async function createProduct(payload: Partial<Product>): Promise<Product> {
  const { data, error } = await supabase.from(TABLE).insert(payload).select().single();
  if (error) throw new Error(friendly(error.message));
  return data as Product;
}

export async function updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
  const { data, error } = await supabase
    .from(TABLE)
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(friendly(error.message));
  return data as Product;
}

/** Persist a new image order (images stays an ordered text[] column). */
export async function reorderImages(id: string, images: string[]): Promise<Product> {
  return updateProduct(id, { images });
}

/** Delete a product row and every storage file that belongs to it. */
export async function deleteProduct(product: Product): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq("id", product.id);
  if (error) throw new Error(error.message);
  // Best-effort storage cleanup: collect folders referenced by this product's images
  const folders = new Set<string>();
  for (const url of product.images ?? []) {
    const path = storagePathFromUrl(url);
    if (path?.includes("/")) folders.add(path.slice(0, path.lastIndexOf("/")));
  }
  await Promise.allSettled([...folders].map((f) => deleteFolder(f)));
}

export async function deleteProducts(products: Product[]): Promise<void> {
  const ids = products.map((p) => p.id);
  const { error } = await supabase.from(TABLE).delete().in("id", ids);
  if (error) throw new Error(error.message);
  await Promise.allSettled(
    products.flatMap((p) =>
      (p.images ?? [])
        .map((u) => storagePathFromUrl(u))
        .filter((path): path is string => !!path?.includes("/"))
        .map((path) => path.slice(0, path.lastIndexOf("/")))
        .filter((v, i, a) => a.indexOf(v) === i)
        .map((f) => deleteFolder(f)),
    ),
  );
}

export async function duplicateProduct(product: Product): Promise<Product> {
  const copy: Partial<Product> = {
    ...product,
    id: undefined,
    created_at: undefined,
    updated_at: undefined,
    sku: `${product.sku}-COPY-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    name: `${product.name} (Copy)`,
  };
  delete (copy as Record<string, unknown>).id;
  delete (copy as Record<string, unknown>).created_at;
  delete (copy as Record<string, unknown>).updated_at;
  return createProduct(copy);
}

/** Distinct filter options for brand / category / stock. */
export async function getFacets(): Promise<FacetOptions> {
  const { data, error } = await supabase.from(TABLE).select("brand,category,stock");
  if (error) throw new Error(error.message);
  const uniq = (key: "brand" | "category" | "stock") =>
    [...new Set((data ?? []).map((r) => r[key]).filter((v): v is string => !!v))].sort();
  return { brands: uniq("brand"), categories: uniq("category"), stocks: uniq("stock") };
}

export interface DashboardStats {
  total: number;
  onSale: number;
  brands: number;
  categories: Record<string, number>;
  brandCounts: Record<string, number>;
  inventoryUsd: number;
  recent: Product[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [{ data, error }, recentRes] = await Promise.all([
    supabase.from(TABLE).select("brand,category,price_usd,sale_usd,on_sale"),
    supabase.from(TABLE).select("*").order("created_at", { ascending: false }).limit(6),
  ]);
  if (error) throw new Error(error.message);
  if (recentRes.error) throw new Error(recentRes.error.message);
  const rows = data ?? [];
  const categories: Record<string, number> = {};
  const brandCounts: Record<string, number> = {};
  let onSale = 0;
  let inventoryUsd = 0;
  for (const r of rows) {
    if (r.category) categories[r.category] = (categories[r.category] ?? 0) + 1;
    if (r.brand) brandCounts[r.brand] = (brandCounts[r.brand] ?? 0) + 1;
    if (r.on_sale) onSale += 1;
    inventoryUsd += r.sale_usd ?? r.price_usd ?? 0;
  }
  return {
    total: rows.length,
    onSale,
    brands: Object.keys(brandCounts).length,
    categories,
    brandCounts,
    inventoryUsd,
    recent: (recentRes.data ?? []) as Product[],
  };
}

/** Sync product images then prune files no longer referenced. */
export async function saveImagesAndPrune(id: string, images: string[]): Promise<Product> {
  const product = await reorderImages(id, images);
  const folders = new Set<string>();
  for (const url of images) {
    const path = storagePathFromUrl(url);
    if (path?.includes("/")) folders.add(path.slice(0, path.lastIndexOf("/")));
  }
  await Promise.allSettled([...folders].map((f) => removeUnusedImages(f, images)));
  return product;
}

function friendly(message: string) {
  if (message.includes("duplicate key") && message.includes("sku")) {
    return "SKU đã tồn tại — vui lòng chọn SKU khác";
  }
  return message;
}
