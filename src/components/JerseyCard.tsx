"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Plus, ShoppingBag, ZoomIn } from "lucide-react";
import {
  formatCedis,
  getFirstAvailableSize,
  getTotalStock,
  isJerseySoldOut,
} from "@/lib/ghana";
import { SIZES, type Jersey, type SizeKey } from "@/lib/types";

interface JerseyCardProps {
  jersey: Jersey;
  onAddToCart: (jersey: Jersey, size: SizeKey, quantity: number) => void;
  onZoomImage: (jersey: Jersey, imageIndex: number) => void;
}

export function JerseyCard({
  jersey,
  onAddToCart,
  onZoomImage,
}: JerseyCardProps) {
  const soldOut = isJerseySoldOut(jersey);
  const totalStock = getTotalStock(jersey.stock);

  const [selectedSize, setSelectedSize] = useState<SizeKey | null>(() =>
    soldOut ? null : getFirstAvailableSize(jersey.stock)
  );
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [sizeWarning, setSizeWarning] = useState(false);

  // Sync selectedSize if stock changes after an order or admin restock
  useEffect(() => {
    if (soldOut) {
      setSelectedSize(null);
      setQuantity(1);
      return;
    }
    if (!selectedSize || (jersey.stock[selectedSize] || 0) <= 0) {
      setSelectedSize(getFirstAvailableSize(jersey.stock));
      setQuantity(1);
    } else {
      const maxForSize = jersey.stock[selectedSize] || 1;
      if (quantity > maxForSize) {
        setQuantity(maxForSize);
      }
    }
  }, [jersey.stock, soldOut, selectedSize, quantity]);

  const maxStock = selectedSize ? jersey.stock[selectedSize] || 0 : 0;
  const primaryImage =
    jersey.images?.[0] || "/images/jerseys/real-madrid-home.svg";

  function handleSelectSize(size: SizeKey) {
    if ((jersey.stock[size] || 0) <= 0 || soldOut) return;
    setSelectedSize(size);
    setQuantity(1);
    setSizeWarning(false);
  }

  function handleAdd() {
    if (soldOut) return;
    if (!selectedSize || maxStock <= 0) {
      setSizeWarning(true);
      return;
    }
    onAddToCart(jersey, selectedSize, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-950/85 shadow-xl shadow-black/50 backdrop-blur-md transition duration-200 hover:border-amber-500/50">
      {/* Large Jersey Photo (tap to zoom) */}
      <button
        type="button"
        onClick={() => onZoomImage(jersey, 0)}
        className="relative aspect-[10/11] w-full overflow-hidden bg-zinc-900 text-left focus:outline-none focus:ring-2 focus:ring-amber-400"
        aria-label={`Zoom photo of ${jersey.name}`}
      >
        <img
          src={primaryImage}
          alt={jersey.name}
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
            soldOut ? "opacity-55 grayscale-[45%]" : ""
          }`}
        />

        {/* Category Pill */}
        <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-amber-300 backdrop-blur-sm">
          {jersey.category}
        </span>

        {/* Sold Out Badge OR Low Stock Alert */}
        {soldOut ? (
          <span className="absolute right-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-md">
            Sold Out
          </span>
        ) : totalStock <= 5 ? (
          <span className="absolute right-3 top-3 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-sm">
            Only {totalStock} left
          </span>
        ) : null}

        {/* Tap to Zoom hint */}
        <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-sm transition group-hover:bg-amber-500 group-hover:text-black">
          <ZoomIn className="h-3.5 w-3.5" />
          Tap to zoom
        </span>

        {jersey.images.length > 1 && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] text-zinc-200 backdrop-blur-sm">
            +{jersey.images.length - 1} photos
          </span>
        )}
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <h3 className="font-display text-2xl font-bold leading-tight tracking-wide text-white">
            {jersey.name}
          </h3>
          {/* Price clearly shown under jersey in GH₵ */}
          <p className="mt-1 text-xl font-extrabold text-amber-400">
            {formatCedis(jersey.price)}
          </p>
          {jersey.description && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
              {jersey.description}
            </p>
          )}
        </div>

        {/* Size Buttons */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-zinc-400">
              Select Size
            </span>
            {selectedSize && !soldOut && (
              <span className="font-medium text-emerald-400">
                {jersey.stock[selectedSize]} in stock ({selectedSize})
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {SIZES.map((size) => {
              const qty = jersey.stock[size] || 0;
              const disabled = soldOut || qty <= 0;
              const active = !disabled && selectedSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectSize(size)}
                  title={disabled ? `${size} out of stock` : `${qty} available`}
                  className={`relative flex h-10 items-center justify-center rounded-lg border text-xs font-bold transition ${
                    disabled
                      ? "cursor-not-allowed border-zinc-800 bg-zinc-900/60 text-zinc-600 line-through"
                      : active
                      ? "border-amber-400 bg-amber-500 text-zinc-950 shadow-sm shadow-amber-500/30"
                      : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-amber-400/60 hover:text-amber-300"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
          {sizeWarning && (
            <p className="text-xs font-medium text-red-400">
              Please select an available size.
            </p>
          )}
        </div>

        {/* Quantity + Add to Cart */}
        <div className="flex items-center gap-2 pt-1">
          <div className="flex h-11 items-center rounded-xl border border-zinc-700 bg-zinc-900">
            <button
              type="button"
              disabled={soldOut || quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-full w-9 items-center justify-center text-zinc-300 transition hover:text-white disabled:opacity-35"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-7 text-center text-sm font-bold text-white">
              {soldOut ? 0 : quantity}
            </span>
            <button
              type="button"
              disabled={soldOut || !selectedSize || quantity >= maxStock}
              onClick={() =>
                setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))
              }
              className="flex h-full w-9 items-center justify-center text-zinc-300 transition hover:text-white disabled:opacity-35"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={handleAdd}
            className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold tracking-wide transition active:scale-[0.98] ${
              soldOut
                ? "cursor-not-allowed bg-zinc-800 text-zinc-500"
                : justAdded
                ? "bg-emerald-500 text-zinc-950"
                : "bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-zinc-950 shadow-md shadow-amber-500/20 hover:brightness-105"
            }`}
          >
            {soldOut ? (
              <span>Sold Out</span>
            ) : justAdded ? (
              <>
                <Check className="h-4 w-4" />
                <span>Added!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
