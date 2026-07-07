"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Copy,
  Download,
  GripVertical,
  ImagePlus,
  Loader2,
  MoreHorizontal,
  Pencil,
  RefreshCcw,
  RotateCcw,
  Trash2,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { UploadItem } from "../types";
import {
  compressImage,
  downloadImage,
  renameImage,
  replaceImage,
  uploadImage,
} from "../services/storage.service";
import { ImageLightbox } from "./image-lightbox";

const MAX_IMAGES = 20;
const MAX_FILE_MB = 15;

interface ImageUploaderProps {
  /** Storage folder for new uploads, e.g. the product id or SKU. */
  folder: string;
  /** Ordered list of committed image URLs (the form value). */
  value: string[];
  onChange: (urls: string[]) => void;
}

export function ImageUploader({ folder, value, onChange }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [renameTarget, setRenameTarget] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [busyUrl, setBusyUrl] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const patchUpload = useCallback((id: string, patch: Partial<UploadItem>) => {
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }, []);

  const runUpload = useCallback(
    async (item: UploadItem) => {
      try {
        patchUpload(item.id, { status: "compressing", progress: 10, error: undefined });
        const compressed = await compressImage(item.file);
        patchUpload(item.id, { status: "uploading", progress: 40 });
        const url = await uploadImage(folder, compressed, (pct) =>
          patchUpload(item.id, { progress: 40 + Math.round(pct * 0.6) }),
        );
        // the commit effect below appends the URL to the form value
        patchUpload(item.id, { status: "done", progress: 100, url });
      } catch (e) {
        patchUpload(item.id, {
          status: "error",
          error: e instanceof Error ? e.message : "Upload thất bại",
        });
      }
    },
    [folder, patchUpload],
  );

  // commit finished uploads into the ordered form value, then drop them from the queue
  useEffect(() => {
    const done = uploads.filter((u) => u.status === "done" && u.url);
    if (!done.length) return;
    onChange([...value, ...done.map((u) => u.url!)]);
    setUploads((prev) => prev.filter((u) => !(u.status === "done" && u.url)));
    for (const u of done) URL.revokeObjectURL(u.previewUrl);
  }, [uploads, value, onChange]);

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const list = [...files].filter((f) => f.type.startsWith("image/"));
      if (!list.length) return;
      const room = MAX_IMAGES - value.length - uploads.filter((u) => u.status !== "error").length;
      if (list.length > room) {
        toast.error(`Tối đa ${MAX_IMAGES} ảnh — chỉ thêm được ${Math.max(room, 0)} ảnh nữa`);
      }
      const accepted = list.slice(0, Math.max(room, 0));
      for (const file of accepted) {
        if (file.size > MAX_FILE_MB * 1024 * 1024) {
          toast.error(`“${file.name}” vượt quá ${MAX_FILE_MB}MB`);
          continue;
        }
        const item: UploadItem = {
          id: crypto.randomUUID(),
          file,
          previewUrl: URL.createObjectURL(file),
          progress: 0,
          status: "pending",
        };
        setUploads((prev) => [...prev, item]);
        void runUpload(item);
      }
    },
    [value.length, uploads, runUpload],
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = value.indexOf(String(active.id));
    const newIndex = value.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;
    onChange(arrayMove(value, oldIndex, newIndex));
  };

  const removeImage = async (url: string) => {
    onChange(value.filter((u) => u !== url));
    // storage file is pruned on Save (removeUnusedImages) so removal stays undoable until then
  };

  const copyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url);
    toast.success("Đã copy URL ảnh");
  };

  const startRename = (url: string) => {
    setRenameTarget(url);
    const file = url.split("/").pop() ?? "";
    setRenameValue(file.replace(/\.[^.]+$/, ""));
  };

  const confirmRename = async () => {
    if (!renameTarget) return;
    setBusyUrl(renameTarget);
    try {
      const newUrl = await renameImage(renameTarget, renameValue);
      onChange(value.map((u) => (u === renameTarget ? newUrl : u)));
      toast.success("Đã đổi tên ảnh");
      setRenameTarget(null);
    } catch (e) {
      toast.error("Đổi tên thất bại", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusyUrl(null);
    }
  };

  const startReplace = (url: string) => {
    replaceTarget.current = url;
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = async (file: File | undefined) => {
    const target = replaceTarget.current;
    replaceTarget.current = null;
    if (!file || !target) return;
    setBusyUrl(target);
    try {
      const newUrl = await replaceImage(target, file);
      onChange(value.map((u) => (u === target ? newUrl : u)));
      toast.success("Đã thay ảnh");
    } catch (e) {
      toast.error("Thay ảnh thất bại", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusyUrl(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Dropzone */}
      <button
        type="button"
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors",
          dragOver ? "border-gold bg-gold/5" : "border-border hover:border-gold/60 hover:bg-accent/40",
        )}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <ImagePlus className="size-6 text-gold" />
        <p className="text-sm font-medium">Kéo thả hoặc bấm để chọn ảnh</p>
        <p className="text-xs text-muted-foreground">
          Tối đa {MAX_IMAGES} ảnh · tự nén trước khi upload · {value.length}/{MAX_IMAGES} đã dùng
        </p>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void handleReplaceFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* In-flight uploads */}
      {uploads.length > 0 && (
        <ul className="space-y-2">
          {uploads.map((u) => (
            <li key={u.id} className="flex items-center gap-3 rounded-xl border p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u.previewUrl} alt="" className="size-10 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{u.file.name}</p>
                {u.status === "error" ? (
                  <p className="text-xs text-destructive">{u.error}</p>
                ) : (
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gold transition-all duration-300"
                      style={{ width: `${u.progress}%` }}
                    />
                  </div>
                )}
              </div>
              <span className="text-xs text-muted-foreground">
                {u.status === "compressing" && "Đang nén…"}
                {u.status === "uploading" && `${u.progress}%`}
                {u.status === "done" && "Xong"}
              </span>
              {u.status === "error" ? (
                <Button type="button" variant="outline" size="icon-sm" onClick={() => void runUpload(u)} aria-label="Thử lại">
                  <RotateCcw className="size-4" />
                </Button>
              ) : u.status !== "done" ? (
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              ) : null}
              {u.status === "error" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Bỏ"
                  onClick={() => setUploads((prev) => prev.filter((x) => x.id !== u.id))}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Sortable grid */}
      {value.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={value} strategy={rectSortingStrategy}>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {value.map((url, i) => (
                <SortableImageCard
                  key={url}
                  url={url}
                  index={i}
                  busy={busyUrl === url}
                  onZoom={() => setLightboxIndex(i)}
                  onCopy={() => void copyUrl(url)}
                  onDownload={() => void downloadImage(url)}
                  onRename={() => startRename(url)}
                  onReplace={() => startReplace(url)}
                  onRemove={() => void removeImage(url)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <ImageLightbox images={value} index={lightboxIndex} onIndexChange={setLightboxIndex} />

      {/* Rename dialog */}
      <Dialog open={!!renameTarget} onOpenChange={(o) => !o && setRenameTarget(null)}>
        <DialogContent className="rounded-2xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Đổi tên ảnh</DialogTitle>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            placeholder="ten-file-moi"
            onKeyDown={(e) => e.key === "Enter" && void confirmRename()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              Hủy
            </Button>
            <Button onClick={() => void confirmRename()} disabled={busyUrl === renameTarget}>
              {busyUrl === renameTarget ? <Loader2 className="size-4 animate-spin" /> : null}
              Đổi tên
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface SortableImageCardProps {
  url: string;
  index: number;
  busy: boolean;
  onZoom: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onRename: () => void;
  onReplace: () => void;
  onRemove: () => void;
}

function SortableImageCard({
  url,
  index,
  busy,
  onZoom,
  onCopy,
  onDownload,
  onRename,
  onReplace,
  onRemove,
}: SortableImageCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: url,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-card",
        isDragging && "z-10 opacity-80 shadow-lg ring-2 ring-gold",
      )}
    >
      <div className="relative aspect-square">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={`Ảnh ${index + 1}`} className="size-full object-cover" loading="lazy" />
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        {index === 0 && (
          <span className="absolute top-2 left-2 rounded-md bg-gold px-1.5 py-0.5 text-[10px] font-semibold text-black">
            Ảnh chính
          </span>
        )}
      </div>

      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          aria-label="Kéo để sắp xếp"
          className="cursor-grab rounded-md bg-background/80 p-1 backdrop-blur-sm active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Phóng to"
            className="rounded-md bg-background/80 p-1 backdrop-blur-sm hover:text-gold"
            onClick={onZoom}
          >
            <ZoomIn className="size-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Thao tác ảnh"
                className="rounded-md bg-background/80 p-1 backdrop-blur-sm"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl">
              <DropdownMenuItem onClick={onCopy}>
                <Copy className="size-4" /> Copy URL
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDownload}>
                <Download className="size-4" /> Tải xuống
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onRename}>
                <Pencil className="size-4" /> Đổi tên
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onReplace}>
                <RefreshCcw className="size-4" /> Thay ảnh
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onRemove}>
                <Trash2 className="size-4" /> Xóa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </li>
  );
}
