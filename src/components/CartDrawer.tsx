"use client";

import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatCedis } from "@/lib/ghana";
import type { CartItem, SizeKey } from "@/lib/types";

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (jerseyId: string, size: SizeKey, quantity: number) => void;
  onRemoveItem: (jerseyId: string, size: SizeKey) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const grandTotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Your Cart ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-amber-400 hover:text-white"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Items List */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 rounded-full bg-zinc-900 p-5 text-zinc-500">
                <ShoppingBag className="h-10 w-10" />
              </div>
              <p className="font-display text-2xl font-bold text-white">
                Your bag is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-zinc-400">
                Pick a club, national team, or retro jersey to get started.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-xl bg-amber-500 px-6 py-3 text-sm font-extrabold text-zinc-950 hover:bg-amber-400"
              >
                Browse Jerseys
              </button>
            </div>
          ) : (
            items.map((item) => {
              const lineTotal = item.price * item.quantity;
              return (
                <div
                  key={`${item.jerseyId}-${item.size}`}
                  className="flex gap-3 rounded-xl border border-zinc-800 bg-zinc-900/75 p-3"
                >
                  <img
                    src={item.image}
                    alt={item.jerseyName}
                    className="h-24 w-20 shrink-0 rounded-lg bg-zinc-950 object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold leading-snug text-white">
                          {item.jerseyName}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          Size:{" "}
                          <span className="font-bold text-amber-400">
                            {item.size}
                          </span>{" "}
                          • {formatCedis(item.price)} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.jerseyId, item.size)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-500/15 hover:text-red-400"
                        aria-label={`Remove ${item.jerseyName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-lg border border-zinc-700 bg-zinc-950">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(
                              item.jerseyId,
                              item.size,
                              item.quantity - 1
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center text-zinc-300 hover:text-white"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() =>
                            onUpdateQty(
                              item.jerseyId,
                              item.size,
                              item.quantity + 1
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center text-zinc-300 hover:text-white disabled:opacity-35"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-sm font-extrabold text-amber-400">
                        {formatCedis(lineTotal)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals & Checkout CTA */}
        {items.length > 0 && (
          <div className="border-t border-zinc-800 bg-zinc-950 p-5">
            <div className="mb-3 flex items-center justify-between text-sm text-zinc-400">
              <span>Delivery fee</span>
              <span className="text-emerald-400">Confirmed on dispatch</span>
            </div>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-bold text-white">Grand Total</span>
              <span className="text-2xl font-extrabold text-amber-400">
                {formatCedis(grandTotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-base font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 active:scale-[0.99]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
