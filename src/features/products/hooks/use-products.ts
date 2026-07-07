"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type { Product, ProductListParams, ProductListResult } from "../types";
import {
  createProduct,
  deleteProduct,
  deleteProducts,
  duplicateProduct,
  getDashboardStats,
  getFacets,
  getProduct,
  getProducts,
  saveImagesAndPrune,
  updateProduct,
} from "../services/products.service";

export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  list: (params: ProductListParams) => [...productKeys.lists(), params] as const,
  detail: (id: string) => [...productKeys.all, "detail", id] as const,
  facets: ["products", "facets"] as const,
  stats: ["products", "stats"] as const,
};

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => getProducts(params),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => getProduct(id),
    enabled: !!id,
  });
}

export function useFacets() {
  return useQuery({ queryKey: productKeys.facets, queryFn: getFacets, staleTime: 60_000 });
}

export function useDashboardStats() {
  return useQuery({ queryKey: productKeys.stats, queryFn: getDashboardStats });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createProduct,
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: productKeys.all });
      toast.success(`Đã tạo sản phẩm “${p.name}”`);
    },
    onError: (e: Error) => toast.error("Tạo sản phẩm thất bại", { description: e.message }),
  });
}

export function useUpdateProduct(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Product>) => updateProduct(id, payload),
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: productKeys.detail(id) });
      const previous = qc.getQueryData<Product>(productKeys.detail(id));
      if (previous) {
        qc.setQueryData<Product>(productKeys.detail(id), { ...previous, ...payload });
      }
      return { previous };
    },
    onError: (e: Error, _payload, ctx) => {
      if (ctx?.previous) qc.setQueryData(productKeys.detail(id), ctx.previous);
      toast.error("Lưu thất bại", { description: e.message });
    },
    onSuccess: (p) => {
      qc.setQueryData(productKeys.detail(id), p);
      qc.invalidateQueries({ queryKey: productKeys.lists() });
      toast.success("Đã lưu thay đổi");
    },
  });
}

export function useSaveImages(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (images: string[]) => saveImagesAndPrune(id, images),
    onMutate: async (images) => {
      await qc.cancelQueries({ queryKey: productKeys.detail(id) });
      const previous = qc.getQueryData<Product>(productKeys.detail(id));
      if (previous) qc.setQueryData<Product>(productKeys.detail(id), { ...previous, images });
      return { previous };
    },
    onError: (e: Error, _images, ctx) => {
      if (ctx?.previous) qc.setQueryData(productKeys.detail(id), ctx.previous);
      toast.error("Lưu thứ tự ảnh thất bại", { description: e.message });
    },
    onSuccess: (p) => {
      qc.setQueryData(productKeys.detail(id), p);
      qc.invalidateQueries({ queryKey: productKeys.lists() });
      toast.success("Đã lưu ảnh");
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteProduct,
    onMutate: async (product) => {
      await qc.cancelQueries({ queryKey: productKeys.lists() });
      const snapshots = qc.getQueriesData<ProductListResult>({ queryKey: productKeys.lists() });
      for (const [key, data] of snapshots) {
        if (!data) continue;
        qc.setQueryData<ProductListResult>(key, {
          count: data.count - 1,
          rows: data.rows.filter((r) => r.id !== product.id),
        });
      }
      return { snapshots };
    },
    onError: (e: Error, _p, ctx) => {
      ctx?.snapshots.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error("Xóa thất bại", { description: e.message });
    },
    onSuccess: (_d, product) => {
      qc.invalidateQueries({ queryKey: productKeys.all });
      toast.success(`Đã xóa “${product.name}”`);
    },
  });
}

export function useDeleteProducts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteProducts,
    onMutate: async (products) => {
      await qc.cancelQueries({ queryKey: productKeys.lists() });
      const ids = new Set(products.map((p) => p.id));
      const snapshots = qc.getQueriesData<ProductListResult>({ queryKey: productKeys.lists() });
      for (const [key, data] of snapshots) {
        if (!data) continue;
        qc.setQueryData<ProductListResult>(key, {
          count: data.count - products.length,
          rows: data.rows.filter((r) => !ids.has(r.id)),
        });
      }
      return { snapshots };
    },
    onError: (e: Error, _p, ctx) => {
      ctx?.snapshots.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error("Xóa hàng loạt thất bại", { description: e.message });
    },
    onSuccess: (_d, products) => {
      qc.invalidateQueries({ queryKey: productKeys.all });
      toast.success(`Đã xóa ${products.length} sản phẩm`);
    },
  });
}

export function useDuplicateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: duplicateProduct,
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: productKeys.all });
      toast.success(`Đã nhân bản thành “${p.sku}”`);
    },
    onError: (e: Error) => toast.error("Nhân bản thất bại", { description: e.message }),
  });
}
