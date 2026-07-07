export interface Product {
  id: string;
  url: string;
  name: string;
  sku: string;
  description: string | null;
  stock: string | null;
  price_usd: number | null;
  sale_usd: number | null;
  price_vnd: number | null;
  sale_vnd: number | null;
  category: string | null;
  images: string[] | null;
  tags: string[] | null;
  additional_info: Record<string, string> | null;
  brand: string | null;
  material: string | null;
  on_sale: string | null;
  created_at: string;
  updated_at: string;
}

export type ProductInput = Omit<Product, "id" | "created_at" | "updated_at">;

export interface ProductFilters {
  search: string;
  brand: string | null;
  category: string | null;
  stock: string | null;
}

export interface ProductSort {
  column: keyof Product;
  desc: boolean;
}

export interface ProductListParams {
  page: number;
  pageSize: number;
  filters: ProductFilters;
  sort: ProductSort;
}

export interface ProductListResult {
  rows: Product[];
  count: number;
}

export interface FacetOptions {
  brands: string[];
  categories: string[];
  stocks: string[];
}

export type UploadStatus = "pending" | "compressing" | "uploading" | "done" | "error";

export interface UploadItem {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: UploadStatus;
  error?: string;
  /** Public URL once uploaded */
  url?: string;
}
