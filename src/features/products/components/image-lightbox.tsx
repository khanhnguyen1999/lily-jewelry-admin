"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageLightboxProps {
  images: string[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

export function ImageLightbox({ images, index, onIndexChange }: ImageLightboxProps) {
  const [zoomed, setZoomed] = useState(false);
  const open = index !== null && index >= 0 && index < images.length;

  const step = (delta: number) => {
    if (index === null) return;
    const next = (index + delta + images.length) % images.length;
    setZoomed(false);
    onIndexChange(next);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setZoomed(false);
          onIndexChange(null);
        }
      }}
    >
      <DialogContent
        className="max-w-[92vw] gap-2 rounded-2xl p-2 sm:max-w-3xl"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        <DialogTitle className="sr-only">Xem ảnh</DialogTitle>
        {open && (
          <>
            <div className="relative overflow-hidden rounded-xl bg-black/5 dark:bg-white/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[index]}
                alt={`Ảnh ${index + 1}`}
                className={cn(
                  "mx-auto max-h-[72vh] w-auto cursor-zoom-in object-contain transition-transform duration-300",
                  zoomed && "scale-200 cursor-zoom-out",
                )}
                onClick={() => setZoomed((z) => !z)}
              />
            </div>
            <div className="flex items-center justify-between px-1 pb-1">
              <Button variant="ghost" size="icon-sm" onClick={() => step(-1)} aria-label="Ảnh trước">
                <ChevronLeft className="size-4" />
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {index + 1} / {images.length}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label={zoomed ? "Thu nhỏ" : "Phóng to"}
                >
                  {zoomed ? <ZoomOut className="size-4" /> : <ZoomIn className="size-4" />}
                </Button>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => step(1)} aria-label="Ảnh sau">
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
