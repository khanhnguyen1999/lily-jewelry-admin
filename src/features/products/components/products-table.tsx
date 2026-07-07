"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ColumnDef, RowSelectionState, SortingState } from "@tanstack/react-table";
import {
  ArrowUpDown,
  Copy,
  Eye,
  Gem,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/data-table";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { Product } from "../types";
import { formatDate, formatUsd, salePercent } from "../utils";
import {
  useDeleteProduct,
  useDeleteProducts,
  useDuplicateProduct,
  useFacets,
  useProducts,
} from "../hooks/use-products";

const ALL = "__all__";

export function ProductsTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [brand, setBrand] = useState<string | null>(searchParams.get("brand"));
  const [category, setCategory] = useState<string | null>(searchParams.get("category"));
  const [stock, setStock] = useState<string | null>(searchParams.get("stock"));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const params = useMemo(
    () => ({
      page,
      pageSize,
      filters: { search: debouncedSearch, brand, category, stock },
      sort: {
        column: (sorting[0]?.id ?? "created_at") as keyof Product,
        desc: sorting[0]?.desc ?? true,
      },
    }),
    [page, pageSize, debouncedSearch, brand, category, stock, sorting],
  );

  const { data, isLoading, isFetching } = useProducts(params);
  const { data: facets } = useFacets();
  const deleteOne = useDeleteProduct();
  const deleteMany = useDeleteProducts();
  const duplicate = useDuplicateProduct();

  const rows = data?.rows ?? [];
  const selected = rows.filter((r) => rowSelection[r.id]);
  const selectedCount = Object.keys(rowSelection).length;

  useKeyboardShortcuts(
    useMemo(
      () => ({
        "/": () => searchRef.current?.focus(),
        n: () => router.push("/products/new"),
      }),
      [router],
    ),
  );

  const resetToFirstPage = () => {
    setPage(0);
    setRowSelection({});
  };

  const hasFilters = !!(debouncedSearch || brand || category || stock);

  const columns = useMemo<ColumnDef<Product, unknown>[]>(
    () => [
      {
        id: "select",
        size: 36,
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            aria-label="Chọn tất cả"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            onClick={(e) => e.stopPropagation()}
            aria-label="Chọn dòng"
          />
        ),
      },
      {
        id: "thumbnail",
        header: "",
        size: 56,
        cell: ({ row }) => {
          const src = row.original.images?.[0];
          return (
            <div className="relative size-11 overflow-hidden rounded-lg border bg-muted">
              {src ? (
                <Image src={src} alt={row.original.name} fill sizes="44px" className="object-cover" />
              ) : (
                <Gem className="absolute inset-0 m-auto size-4 text-muted-foreground" />
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "name",
        header: () => <SortButton label="Sản phẩm" column="name" sorting={sorting} setSorting={setSorting} />,
        cell: ({ row }) => (
          <div className="max-w-72">
            <p className="truncate font-medium">{row.original.name}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.material ?? "—"}</p>
          </div>
        ),
      },
      {
        accessorKey: "sku",
        header: () => <SortButton label="SKU" column="sku" sorting={sorting} setSorting={setSorting} />,
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.sku}</span>,
      },
      {
        accessorKey: "brand",
        header: () => <SortButton label="Thương hiệu" column="brand" sorting={sorting} setSorting={setSorting} />,
        cell: ({ row }) =>
          row.original.brand ? <Badge variant="outline">{row.original.brand}</Badge> : "—",
      },
      {
        accessorKey: "category",
        header: "Danh mục",
        cell: ({ row }) => row.original.category ?? "—",
      },
      {
        accessorKey: "price_usd",
        header: () => (
          <SortButton label="Giá USD" column="price_usd" sorting={sorting} setSorting={setSorting} />
        ),
        cell: ({ row }) => <span className="tabular-nums">{formatUsd(row.original.price_usd)}</span>,
      },
      {
        accessorKey: "sale_usd",
        header: "Giá sale",
        cell: ({ row }) => {
          const { price_usd, sale_usd } = row.original;
          if (sale_usd == null) return <span className="text-muted-foreground">—</span>;
          const pct = salePercent(price_usd, sale_usd);
          return (
            <span className="flex items-center gap-1.5 tabular-nums">
              <span className="font-medium text-gold">{formatUsd(sale_usd)}</span>
              {pct ? (
                <Badge variant="secondary" className="rounded-md px-1 text-[10px]">
                  -{pct}%
                </Badge>
              ) : null}
            </span>
          );
        },
      },
      {
        accessorKey: "stock",
        header: "Kho",
        cell: ({ row }) => {
          const stock = row.original.stock;
          if (!stock) return "—";
          const ok = stock === "Còn hàng";
          return (
            <Badge
              variant="outline"
              className={
                ok
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-destructive/40 bg-destructive/10 text-destructive"
              }
            >
              {stock}
            </Badge>
          );
        },
      },
      {
        accessorKey: "created_at",
        header: () => (
          <SortButton label="Ngày tạo" column="created_at" sorting={sorting} setSorting={setSorting} />
        ),
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap text-muted-foreground">
            {formatDate(row.original.created_at)}
          </span>
        ),
      },
      {
        id: "actions",
        size: 44,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Thao tác"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem asChild>
                <Link href={`/products/${row.original.id}`}>
                  <Eye className="size-4" /> Xem chi tiết
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/products/${row.original.id}/edit`}>
                  <Pencil className="size-4" /> Chỉnh sửa
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => duplicate.mutate(row.original)}>
                <Copy className="size-4" /> Nhân bản
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(row.original)}>
                <Trash2 className="size-4" /> Xóa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [sorting, duplicate],
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={search}
            placeholder="Tìm tên, SKU, thương hiệu…  ( / )"
            className="pl-9"
            onChange={(e) => {
              setSearch(e.target.value);
              resetToFirstPage();
            }}
          />
        </div>

        <FacetSelect
          placeholder="Thương hiệu"
          value={brand}
          options={facets?.brands ?? []}
          onChange={(v) => {
            setBrand(v);
            resetToFirstPage();
          }}
        />
        <FacetSelect
          placeholder="Danh mục"
          value={category}
          options={facets?.categories ?? []}
          onChange={(v) => {
            setCategory(v);
            resetToFirstPage();
          }}
        />
        <FacetSelect
          placeholder="Kho"
          value={stock}
          options={facets?.stocks ?? []}
          onChange={(v) => {
            setStock(v);
            resetToFirstPage();
          }}
        />

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setBrand(null);
              setCategory(null);
              setStock(null);
              resetToFirstPage();
            }}
          >
            <X className="size-4" /> Xóa lọc
          </Button>
        )}

        <div className="ml-auto flex items-center gap-2">
          {selectedCount > 0 && (
            <Button variant="destructive" size="sm" onClick={() => setBulkOpen(true)}>
              <Trash2 className="size-4" /> Xóa {selectedCount} mục
            </Button>
          )}
          <Button asChild size="sm">
            <Link href="/products/new">
              <Plus className="size-4" /> Thêm sản phẩm
            </Link>
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        rowCount={data?.count ?? 0}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(s) => {
          setPageSize(s);
          resetToFirstPage();
        }}
        sorting={sorting}
        onSortingChange={setSorting}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        getRowId={(r) => r.id}
        isLoading={isLoading}
        isFetching={isFetching}
        onRowClick={(r) => router.push(`/products/${r.id}`)}
        emptyState={
          <EmptyState
            icon={Gem}
            title={hasFilters ? "Không tìm thấy sản phẩm nào" : "Chưa có sản phẩm"}
            description={
              hasFilters ? "Thử đổi từ khóa hoặc xóa bộ lọc." : "Bắt đầu bằng cách thêm sản phẩm đầu tiên."
            }
            className="border-0"
            action={
              !hasFilters ? (
                <Button asChild size="sm">
                  <Link href="/products/new">
                    <Plus className="size-4" /> Thêm sản phẩm
                  </Link>
                </Button>
              ) : undefined
            }
          />
        }
      />

      {/* Delete one */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Xóa sản phẩm?"
        description={
          <>
            “{deleteTarget?.name}” (SKU {deleteTarget?.sku}) và toàn bộ ảnh trong Storage sẽ bị xóa
            vĩnh viễn.
          </>
        }
        confirmLabel="Xóa vĩnh viễn"
        destructive
        loading={deleteOne.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteOne.mutateAsync(deleteTarget);
          setDeleteTarget(null);
        }}
      />

      {/* Bulk delete */}
      <ConfirmDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        title={`Xóa ${selectedCount} sản phẩm?`}
        description="Toàn bộ sản phẩm đã chọn và ảnh Storage tương ứng sẽ bị xóa vĩnh viễn."
        confirmLabel={`Xóa ${selectedCount} mục`}
        destructive
        loading={deleteMany.isPending}
        onConfirm={async () => {
          await deleteMany.mutateAsync(selected);
          setRowSelection({});
          setBulkOpen(false);
        }}
      />
    </div>
  );
}

function SortButton({
  label,
  column,
  sorting,
  setSorting,
}: {
  label: string;
  column: string;
  sorting: SortingState;
  setSorting: (s: SortingState) => void;
}) {
  const current = sorting[0];
  const active = current?.id === column;
  return (
    <button
      type="button"
      className="flex items-center gap-1 font-medium hover:text-foreground"
      onClick={() => setSorting([{ id: column, desc: active ? !current.desc : false }])}
    >
      {label}
      <ArrowUpDown className={`size-3.5 ${active ? "text-gold" : "text-muted-foreground/50"}`} />
    </button>
  );
}

function FacetSelect({
  placeholder,
  value,
  options,
  onChange,
}: {
  placeholder: string;
  value: string | null;
  options: string[];
  onChange: (v: string | null) => void;
}) {
  return (
    <Select value={value ?? ALL} onValueChange={(v) => onChange(v === ALL ? null : v)}>
      <SelectTrigger size="sm" className="min-w-32">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{placeholder}: tất cả</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
