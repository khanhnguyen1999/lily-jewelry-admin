"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useDraft } from "@/hooks/use-draft";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { productSchema, type ProductFormParsed, type ProductFormValues } from "../schemas";
import { TagsInput } from "./tags-input";
import { KeyValueEditor } from "./key-value-editor";
import { ImageUploader } from "./image-uploader";

const CATEGORIES = ["Dây chuyền", "Khuyên tai", "Lắc tay", "Nhẫn", "Khác"];
const STOCK_OPTIONS = ["Còn hàng", "Hết hàng", "Đặt trước"];

const EMPTY_VALUES: ProductFormValues = {
  name: "",
  sku: "",
  description: "",
  url: "",
  brand: "",
  category: "",
  material: "",
  stock: "Còn hàng",
  on_sale: "",
  price_usd: undefined as unknown as number,
  sale_usd: null,
  price_vnd: null,
  sale_vnd: null,
  tags: [],
  additional_info: [],
  images: [],
};

interface ProductFormProps {
  /** Existing values in edit mode; omit for create. */
  defaultValues?: ProductFormValues;
  /** Storage folder for image uploads (product id in edit, draft id in create). */
  imageFolder: string;
  submitLabel: string;
  saving: boolean;
  onSubmit: (values: ProductFormParsed) => Promise<void> | void;
  /** Enable localStorage draft autosave (create mode). */
  draftKey?: string;
}

export function ProductForm({
  defaultValues,
  imageFolder,
  submitLabel,
  saving,
  onSubmit,
  draftKey,
}: ProductFormProps) {
  const router = useRouter();
  const form = useForm<ProductFormValues, unknown, ProductFormParsed>({
    resolver: zodResolver(productSchema),
    defaultValues: defaultValues ?? EMPTY_VALUES,
    mode: "onBlur",
  });
  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = form;

  useUnsavedChanges(isDirty && !saving);

  // ---- draft autosave (create mode) ----
  const watched = watch();
  const { loadDraft, clearDraft } = useDraft(draftKey ?? "unused", watched, !!draftKey && isDirty);
  const [draftRestored, setDraftRestored] = useState(false);
  useEffect(() => {
    if (!draftKey || draftRestored) return;
    setDraftRestored(true);
    const draft = loadDraft();
    if (draft?.value && (draft.value.name || draft.value.sku)) {
      reset(draft.value, { keepDefaultValues: true });
      toast.info("Đã khôi phục bản nháp", {
        action: {
          label: "Bỏ nháp",
          onClick: () => {
            clearDraft();
            reset(defaultValues ?? EMPTY_VALUES);
          },
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    clearDraft();
  });

  useKeyboardShortcuts(
    useMemo(
      () => ({
        "mod+s": () => void submit(),
        escape: () => router.back(),
      }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [],
    ),
  );

  const syncVnd = (usd: number | null | undefined, field: "price_vnd" | "sale_vnd") => {
    if (typeof usd === "number" && !Number.isNaN(usd)) {
      setValue(field, Math.round(usd * 28000), { shouldDirty: true });
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          {/* Basic info */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Thông tin cơ bản</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Tên sản phẩm *" error={errors.name?.message} className="sm:col-span-2">
                <Input placeholder="Dây Chuyền BVL Astrale Cerchi…" {...register("name")} />
              </Field>
              <Field label="SKU *" error={errors.sku?.message}>
                <Input placeholder="PGJ18118" {...register("sku")} />
              </Field>
              <Field label="URL trang gốc" error={errors.url?.message}>
                <Input placeholder="https://…" {...register("url")} />
              </Field>
              <Field label="Thương hiệu" error={errors.brand?.message}>
                <Input placeholder="BVLGARI" {...register("brand")} />
              </Field>
              <Field label="Chất liệu" error={errors.material?.message}>
                <Input placeholder="18K Rose Gold" {...register("material")} />
              </Field>
              <Field label="Danh mục" error={errors.category?.message}>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Chọn danh mục" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field label="Tồn kho" error={errors.stock?.message}>
                <Controller
                  control={control}
                  name="stock"
                  render={({ field }) => (
                    <Select value={field.value || "Còn hàng"} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STOCK_OPTIONS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field
                label="Mô tả"
                error={errors.description?.message}
                className="sm:col-span-2"
              >
                <Textarea rows={5} placeholder="Mô tả sản phẩm…" {...register("description")} />
              </Field>
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Giá bán</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Giá USD *" error={errors.price_usd?.message}>
                <Input
                  type="number"
                  step="any"
                  placeholder="3800"
                  {...register("price_usd", {
                    valueAsNumber: true,
                    onBlur: (e) => syncVnd(e.target.valueAsNumber, "price_vnd"),
                  })}
                />
              </Field>
              <Field label="Giá sale USD" error={errors.sale_usd?.message}>
                <Input
                  type="number"
                  step="any"
                  placeholder="3400"
                  {...register("sale_usd", {
                    valueAsNumber: true,
                    onBlur: (e) => syncVnd(e.target.valueAsNumber, "sale_vnd"),
                  })}
                />
              </Field>
              <Field label="Giá VND" error={errors.price_vnd?.message}>
                <Input type="number" step="any" placeholder="106400000" {...register("price_vnd", { valueAsNumber: true })} />
              </Field>
              <Field label="Giá sale VND" error={errors.sale_vnd?.message}>
                <Input type="number" step="any" placeholder="95200000" {...register("sale_vnd", { valueAsNumber: true })} />
              </Field>
              <Field label="Nhãn sale (on_sale)" error={errors.on_sale?.message}>
                <Input placeholder="Sale 11%" {...register("on_sale")} />
              </Field>
              <p className="self-end pb-2 text-xs text-muted-foreground">
                Tip: nhập giá USD rồi rời ô — giá VND tự tính theo tỉ giá 28.000.
              </p>
            </CardContent>
          </Card>

          {/* Images */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">
                Hình ảnh{" "}
                <span className="ml-1 align-middle text-xs font-normal text-muted-foreground">
                  kéo thả để sắp xếp — ảnh đầu tiên là ảnh chính
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Controller
                control={control}
                name="images"
                render={({ field }) => (
                  <ImageUploader folder={imageFolder} value={field.value ?? []} onChange={field.onChange} />
                )}
              />
              {errors.images?.message ? (
                <p className="mt-2 text-sm text-destructive">{errors.images.message}</p>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Tags */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <Controller
                control={control}
                name="tags"
                render={({ field }) => <TagsInput value={field.value ?? []} onChange={field.onChange} />}
              />
            </CardContent>
          </Card>

          {/* Additional info */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Thông tin bổ sung</CardTitle>
            </CardHeader>
            <CardContent>
              <Controller
                control={control}
                name="additional_info"
                render={({ field }) => (
                  <KeyValueEditor value={field.value ?? []} onChange={field.onChange} />
                )}
              />
              {errors.additional_info ? (
                <p className="mt-2 text-sm text-destructive">Key/Value không được để trống</p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Sticky action bar */}
      <div className="sticky bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border bg-background/90 p-3 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {isDirty ? (
            <Badge variant="outline" className="border-gold/50 text-gold">
              Chưa lưu
            </Badge>
          ) : (
            <Badge variant="outline">Đã đồng bộ</Badge>
          )}
          <span className="hidden sm:inline">⌘S để lưu · Esc để quay lại</span>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            <Undo2 className="size-4" /> Quay lại
          </Button>
          <Button type="submit" disabled={saving} className="min-w-32">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="mb-2 block">{label}</Label>
      {children}
      {error ? <p className="mt-1.5 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
