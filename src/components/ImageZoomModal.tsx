"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { formatCedis } from "@/lib/ghana";
import type { Jersey } from "@/lib/types";

interface ImageZoomModalProps {
  jersey: Jersey | null;
  initialIndex?: number;
  onClose: () => void;
}

export function ImageZoomModal({
  jersey,
  initialIndex = 0,
  onClose,
}: ImageZoomModalProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);

  if (!jersey) return null;

  const images =
    jersey.images.length > 0
      ? jersey.images
      : ["/images/jerseys/real-madrid-home.svg"];
  const safeIndex = Math.min(index, images.length - 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${jersey.name} image viewer`}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">
              {jersey.name}
            </h3>
            <p className="text-sm font-bold text-amber-400">
              {formatCedis(jersey.price)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-amber-400 hover:text-amber-400"
              aria-label={zoomed ? "Zoom out" : "Zoom in"}
            >
              {zoomed ? (
                <ZoomOut className="h-5 w-5" />
              ) : (
                <ZoomIn className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-red-400 hover:text-red-400"
              aria-label="Close zoom modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Zoomable Image Stage */}
        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-zinc-900 p-4">
          <img
            src={images[safeIndex]}
            alt={`${jersey.name} view ${safeIndex + 1}`}
            onClick={() => setZoomed((z) => !z)}
            className={`max-h-[65vh] cursor-zoom-in rounded-xl object-contain transition-transform duration-300 ${
              zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
            }`}
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setIndex((i) => (i - 1 + images.length) % images.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/75 p-2.5 text-white hover:bg-amber-500 hover:text-black"
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((i) => (i + 1) % images.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/75 p-2.5 text-white hover:bg-amber-500 hover:text-black"
                aria-label="Next photo"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails if multiple photos */}
        {images.length > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-zinc-800 bg-zinc-950 p-3">
            {images.map((src, i) => (
              <button
                key={`${src}-${i}`}
                type="button"
                onClick={() => setIndex(i)}
                className={`h-14 w-14 overflow-hidden rounded-lg border-2 ${
                  i === safeIndex
                    ? "border-amber-400"
                    : "border-zinc-700 opacity-60 hover:opacity-100"
                }`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
