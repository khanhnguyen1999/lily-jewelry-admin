import imageCompression from "browser-image-compression";
import { supabase, BUCKET } from "@/lib/supabase";
import { sanitizeFileName, storagePathFromUrl } from "../utils";

const COMPRESSION_OPTIONS = {
  maxSizeMB: 0.8,
  maxWidthOrHeight: 2048,
  useWebWorker: true,
  initialQuality: 0.85,
};

export function getPublicUrl(path: string) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function compressImage(file: File): Promise<File> {
  // GIFs/SVGs are not worth recompressing; keep originals
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    return await imageCompression(file, COMPRESSION_OPTIONS);
  } catch {
    return file; // compression failure should not block upload
  }
}

/** Upload one file under {folder}/, returns its public URL. */
export async function uploadImage(
  folder: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const base = sanitizeFileName(file.name.replace(/\.[^.]+$/, "")) || "image";
  const path = `${folder}/${Date.now()}-${base}.${ext}`;

  onProgress?.(5);
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "image/jpeg",
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw new Error(error.message);
  onProgress?.(100);
  return getPublicUrl(path);
}

/** Delete a storage object given its public URL. External URLs are ignored. */
export async function deleteImageByUrl(url: string): Promise<void> {
  const path = storagePathFromUrl(url);
  if (!path) return;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) throw new Error(error.message);
}

/** Rename (move) a storage object; returns the new public URL. */
export async function renameImage(url: string, newName: string): Promise<string> {
  const path = storagePathFromUrl(url);
  if (!path) throw new Error("Ảnh không nằm trong Supabase Storage");
  const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
  const ext = path.split(".").pop() || "jpg";
  const clean = sanitizeFileName(newName.replace(/\.[^.]+$/, ""));
  if (!clean) throw new Error("Tên file không hợp lệ");
  const newPath = dir ? `${dir}/${clean}.${ext}` : `${clean}.${ext}`;
  if (newPath === path) return url;
  const { error } = await supabase.storage.from(BUCKET).move(path, newPath);
  if (error) throw new Error(error.message);
  return getPublicUrl(newPath);
}

/** Replace: upload the new file next to the old one, delete the old one. Returns new URL. */
export async function replaceImage(oldUrl: string, file: File): Promise<string> {
  const path = storagePathFromUrl(oldUrl);
  const folder = path?.includes("/") ? path.slice(0, path.lastIndexOf("/")) : path ?? "misc";
  const compressed = await compressImage(file);
  const newUrl = await uploadImage(folder || "misc", compressed);
  if (path) await deleteImageByUrl(oldUrl).catch(() => undefined);
  return newUrl;
}

export async function listFolder(folder: string) {
  const { data, error } = await supabase.storage.from(BUCKET).list(folder, { limit: 100 });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Delete every storage object under a folder (used when deleting a product). */
export async function deleteFolder(folder: string): Promise<void> {
  const entries = await listFolder(folder);
  if (!entries.length) return;
  const paths = entries.map((e) => `${folder}/${e.name}`);
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) throw new Error(error.message);
}

/** Remove storage files that are in the folder but not referenced by `keptUrls`. */
export async function removeUnusedImages(folder: string, keptUrls: string[]): Promise<void> {
  const kept = new Set(
    keptUrls.map((u) => storagePathFromUrl(u)).filter((p): p is string => !!p),
  );
  const entries = await listFolder(folder);
  const orphans = entries.map((e) => `${folder}/${e.name}`).filter((p) => !kept.has(p));
  if (orphans.length) {
    await supabase.storage.from(BUCKET).remove(orphans);
  }
}

export async function downloadImage(url: string, fileName?: string) {
  const res = await fetch(url);
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = fileName || url.split("/").pop() || "image.jpg";
  a.click();
  URL.revokeObjectURL(a.href);
}
