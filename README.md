# Lily Jewelry Admin

Admin dashboard quản lý trang sức (Lily Jewelry) — Next.js 15 + React 19 + TypeScript + TailwindCSS 4 + shadcn/ui + TanStack Table/Query + React Hook Form + Zod + dnd-kit + Supabase.

## Chạy dự án

```bash
npm install
npm run dev        # http://localhost:3000
```

Cấu hình trong `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=…
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=…
NEXT_PUBLIC_SUPABASE_BUCKET=product-images
```

Schema DB + Storage policies: `supabase/schema.sql` (bảng `products` và bucket `product-images` đã tồn tại sẵn trên project — file này để tham chiếu/tái tạo).

> ⚠️ App dùng publishable key với RLS mở cho anon (đọc/ghi). Chỉ phù hợp tool nội bộ. Khi đưa ra production, bật Supabase Auth và đổi các policy từ `anon` sang `authenticated`.

## Trang

| Route | Nội dung |
|---|---|
| `/` | Dashboard — KPI, phân bố danh mục/thương hiệu, sản phẩm mới |
| `/products` | Danh sách: search (`/`), lọc brand/danh mục/kho, sort, phân trang, multi-select + bulk delete, sticky header |
| `/products/new` | Tạo sản phẩm (`n` từ trang danh sách) — autosave nháp vào localStorage |
| `/products/[id]` | Chi tiết: gallery + lightbox zoom, giá, tags, thông tin bổ sung |
| `/products/[id]/edit` | Chỉnh sửa — dirty state, cảnh báo khi rời trang, ⌘S để lưu |

## Cấu trúc thư mục (feature-based)

```
src/
├── app/
│   ├── layout.tsx                  # root: fonts, Providers
│   └── (dashboard)/
│       ├── layout.tsx              # sidebar + header + ErrorBoundary
│       ├── page.tsx                # Dashboard
│       └── products/
│           ├── page.tsx            # Product List
│           ├── new/page.tsx        # Create
│           └── [id]/
│               ├── page.tsx        # Detail
│               └── edit/page.tsx   # Edit
├── components/
│   ├── ui/                         # shadcn/ui
│   ├── data-table.tsx              # DataTable tái sử dụng (TanStack Table)
│   ├── confirm-dialog.tsx          # ConfirmDialog tái sử dụng
│   ├── empty-state.tsx / error-boundary.tsx / theme-toggle.tsx / providers.tsx
│   └── layout/sidebar-nav.tsx
├── features/products/
│   ├── components/
│   │   ├── products-table.tsx      # bảng + toolbar filter + bulk actions
│   │   ├── product-form.tsx        # ProductForm tái sử dụng (RHF + Zod)
│   │   ├── image-uploader.tsx      # ImageUploader (dnd-kit, nén, progress, retry…)
│   │   └── image-lightbox.tsx / tags-input.tsx / key-value-editor.tsx
│   ├── hooks/use-products.ts       # TanStack Query + optimistic updates
│   ├── services/
│   │   ├── products.service.ts     # getProducts/getProduct/create/update/delete/duplicate/reorderImages…
│   │   └── storage.service.ts      # upload/delete/rename/replace/list/prune + getPublicUrl
│   ├── schemas.ts                  # Zod schema
│   ├── types.ts                    # Product, filters, upload types
│   └── utils.ts                    # format tiền/ngày, map form ⇄ DB
├── hooks/                          # use-debounced-value, use-draft, use-unsaved-changes, use-keyboard-shortcuts
└── lib/supabase.ts
```

## Quản lý ảnh

- Upload nhiều ảnh (kéo thả hoặc chọn), nén client-side (`browser-image-compression`, ~0.8MB/2048px), progress bar, retry khi lỗi, tối đa 20 ảnh
- Kéo thả sắp xếp bằng dnd-kit — UI cập nhật ngay, bấm **Lưu** mới ghi mảng `images` (text[], có thứ tự) xuống DB
- Mỗi ảnh: preview/zoom, copy URL, tải xuống, đổi tên (storage move), thay ảnh, xóa
- Ảnh mới upload vào `product-images/{sku}/…` (trang tạo mới dùng `drafts/{id}/…`)
- Khi **Lưu**: file trong folder không còn được tham chiếu sẽ bị dọn (remove unused); khi **xóa sản phẩm**: xóa cả folder ảnh trên Storage

## Phím tắt

- `/` focus ô tìm kiếm · `n` thêm sản phẩm mới (trang danh sách)
- `⌘S` lưu form · `Esc` quay lại
- Lightbox: `←`/`→` chuyển ảnh, click để zoom
