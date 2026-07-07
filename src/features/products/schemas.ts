import { z } from "zod";

const optionalNumber = z
  .union([z.number(), z.nan(), z.literal("")])
  .transform((v) => (typeof v === "number" && !Number.isNaN(v) ? v : null))
  .nullable();

export const productSchema = z
  .object({
    name: z.string().min(3, "Tên sản phẩm tối thiểu 3 ký tự"),
    sku: z
      .string()
      .min(2, "SKU tối thiểu 2 ký tự")
      .regex(/^[A-Za-z0-9_-]+$/, "SKU chỉ gồm chữ, số, gạch ngang/dưới"),
    description: z.string().optional().default(""),
    url: z.string().url("URL không hợp lệ").or(z.literal("")).default(""),
    brand: z.string().optional().default(""),
    category: z.string().optional().default(""),
    material: z.string().optional().default(""),
    stock: z.string().optional().default("Còn hàng"),
    on_sale: z.string().optional().default(""),
    price_usd: z.number({ error: "Giá USD bắt buộc" }).positive("Giá phải > 0"),
    sale_usd: optionalNumber,
    price_vnd: optionalNumber,
    sale_vnd: optionalNumber,
    tags: z.array(z.string().min(1)).default([]),
    additional_info: z
      .array(
        z.object({
          key: z.string().min(1, "Key trống"),
          value: z.string().min(1, "Value trống"),
        }),
      )
      .default([]),
    images: z.array(z.string().url()).max(20, "Tối đa 20 ảnh").default([]),
  })
  .refine((d) => d.sale_usd == null || d.sale_usd < d.price_usd, {
    message: "Giá sale phải nhỏ hơn giá gốc",
    path: ["sale_usd"],
  });

export type ProductFormValues = z.input<typeof productSchema>;
export type ProductFormParsed = z.output<typeof productSchema>;
