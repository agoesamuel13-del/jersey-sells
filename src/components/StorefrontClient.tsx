"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  Lock,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
} from "lucide-react";
import { CartDrawer } from "@/components/CartDrawer";
import { CheckoutModal } from "@/components/CheckoutModal";
import { ImageZoomModal } from "@/components/ImageZoomModal";
import { JerseyCard } from "@/components/JerseyCard";
import { ShopBackdrop } from "@/components/ShopBackdrop";
import {
  buildWhatsAppChatUrl,
  formatCedis,
  STORE_NAME,
  STORE_PHONE_DISPLAY,
  STORE_PHONE_TEL,
} from "@/lib/ghana";
import {
  CATEGORIES,
  type CartItem,
  type Category,
  type Jersey,
  type Order,
  type SizeKey,
} from "@/lib/types";

interface StorefrontClientProps {
  initialJerseys: Jersey[];
}

type PriceFilter = "all" | "under-250" | "250-300" | "over-300";
type PriceSort = "featured" | "price-asc" | "price-desc";

const CART_STORAGE_KEY = "babajerseys_cart_v1";

export function StorefrontClient({ initialJerseys }: StorefrontClientProps) {
  const [jerseys, setJerseys] = useState<Jersey[]>(initialJerseys);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | Category>(
    "All"
  );
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [priceSort, setPriceSort] = useState<PriceSort>("featured");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [zoomTarget, setZoomTarget] = useState<{
    jersey: Jersey;
    index: number;
  } | null>(null);

  // Hydrate cart from localStorage on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // ignore storage errors
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart, cartHydrated]);

  const filteredJerseys = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = jerseys.filter((j) => {
      if (selectedCategory !== "All" && j.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const haystack = `${j.name} ${j.category} ${j.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (priceFilter === "under-250" && j.price >= 250) return false;
      if (priceFilter === "250-300" && (j.price < 250 || j.price > 300)) {
        return false;
      }
      if (priceFilter === "over-300" && j.price <= 300) return false;
      return true;
    });

    if (priceSort === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (priceSort === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [jerseys, search, selectedCategory, priceFilter, priceSort]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function handleAddToCart(jersey: Jersey, size: SizeKey, quantity: number) {
    const maxStock = jersey.stock[size] || 0;
    if (maxStock <= 0) return;

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.jerseyId === jersey.id && item.size === size
      );
      if (idx !== -1) {
        const next = [...prev];
        const newQty = Math.min(maxStock, next[idx].quantity + quantity);
        next[idx] = { ...next[idx], quantity: newQty, maxStock };
        return next;
      }
      return [
        ...prev,
        {
          jerseyId: jersey.id,
          jerseyName: jersey.name,
          price: jersey.price,
          size,
          quantity: Math.min(maxStock, quantity),
          image: jersey.images?.[0] || "/images/jerseys/real-madrid-home.svg",
          maxStock,
        },
      ];
    });
  }

  function handleUpdateQty(jerseyId: string, size: SizeKey, qty: number) {
    if (qty <= 0) {
      handleRemoveItem(jerseyId, size);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.jerseyId === jerseyId && item.size === size
          ? { ...item, quantity: Math.min(item.maxStock, qty) }
          : item
      )
    );
  }

  function handleRemoveItem(jerseyId: string, size: SizeKey) {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.jerseyId === jerseyId && item.size === size)
      )
    );
  }

  async function refreshJerseys() {
    try {
      const res = await fetch("/api/jerseys", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { jerseys?: Jersey[] };
      if (data.jerseys) setJerseys(data.jerseys);
    } catch {
      // keep existing state
    }
  }

  function handleOrderSuccess(_order: Order) {
    setCart([]);
    void refreshJerseys();
  }

  function resetFilters() {
    setSearch("");
    setSelectedCategory("All");
    setPriceFilter("all");
    setPriceSort("featured");
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      <ShopBackdrop />

      {/* ==================== STICKY HEADER ==================== */}
      <header className="sticky top-0 z-30 border-b border-amber-500/20 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Sporty Logo */}
          <a href="#top" className="flex items-center gap-2.5">
            <div className="flex h-9 w-2.5 flex-col overflow-hidden rounded-sm">
              <span className="flex-1 bg-red-600" />
              <span className="flex-1 bg-amber-400" />
              <span className="flex-1 bg-emerald-600" />
            </div>
            <div>
              <span className="font-display block text-3xl font-bold leading-none tracking-wider text-amber-400">
                {STORE_NAME}
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                Ghana Kit Store
              </span>
            </div>
          </a>

          {/* Header Enquiries & Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={STORE_PHONE_TEL}
              className="flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/90 px-3 py-2 text-xs font-bold text-zinc-100 transition hover:border-amber-400 hover:text-amber-300 sm:text-sm"
              aria-label={`Call enquiries ${STORE_PHONE_DISPLAY}`}
            >
              <Phone className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden xs:inline sm:inline">Enquiries:</span>
              <span className="text-amber-300">{STORE_PHONE_DISPLAY}</span>
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 rounded-full bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-zinc-950 shadow-md shadow-amber-500/25 transition hover:bg-amber-400 sm:px-4 sm:text-sm"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-extrabold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ==================== HERO SECTION ==================== */}
      <section
        id="top"
        className="relative flex min-h-[72vh] flex-col items-center justify-center px-4 py-14 text-center sm:min-h-[76vh] sm:px-6"
      >
        <div className="mx-auto max-w-3xl">
          {/* Illuminated Shop Sign Banner */}
          <div className="mx-auto mb-6 inline-flex flex-col items-center rounded-2xl border-2 border-amber-400/75 bg-zinc-950/85 px-7 py-4 shadow-[0_0_45px_rgba(245,158,11,0.28)] backdrop-blur-md">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="h-2 w-6 rounded-full bg-red-600" />
              <span className="h-2 w-6 rounded-full bg-amber-400" />
              <span className="h-2 w-6 rounded-full bg-emerald-500" />
            </div>
            <h1 className="font-display text-5xl font-bold tracking-wider text-amber-400 drop-shadow sm:text-7xl">
              {STORE_NAME}
            </h1>
            <span className="text-[11px] font-bold uppercase tracking-[0.28em] text-amber-100/80">
              Official Football Jersey Shop
            </span>
          </div>

          <p className="mx-auto max-w-xl text-xl font-bold leading-snug text-white drop-shadow sm:text-3xl">
            Authentic jerseys. Delivered to your door.
          </p>
          <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-300 sm:text-base">
            Club kits, Black Stars, classic retro legends &amp; kids jerseys in{" "}
            <span className="font-bold text-amber-300">GH₵</span>. Same-day
            Accra dispatch &amp; fast nationwide delivery.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#catalog"
              className="flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 px-8 text-base font-extrabold text-zinc-950 shadow-xl shadow-amber-500/25 transition hover:scale-[1.02] hover:brightness-105 sm:w-auto"
            >
              <span>Shop Now</span>
              <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href={buildWhatsAppChatUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/75 px-6 text-sm font-bold text-emerald-300 backdrop-blur-md transition hover:bg-emerald-600 hover:text-white sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Order via WhatsApp</span>
            </a>
          </div>

          {/* Trust Pills */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-zinc-200">
            <span className="flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-1.5 backdrop-blur-sm">
              <Truck className="h-3.5 w-3.5 text-amber-400" />
              Pay on Delivery / MoMo
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-1.5 backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Match-Grade Quality
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-1.5 backdrop-blur-sm">
              <RefreshCw className="h-3.5 w-3.5 text-red-400" />
              7-Day Size Exchange
            </span>
          </div>
        </div>
      </section>

      {/* ==================== CATALOG: SEARCH, FILTERS & GRID ==================== */}
      <main id="catalog" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6">
        {/* Search & Filter Panel */}
        <section
          aria-label="Search and filter jerseys"
          className="mb-7 space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-4 shadow-xl backdrop-blur-md sm:p-5"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search jersey (e.g. Real Madrid, Black Stars, Retro...)"
                className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {/* Price Filter & Sort */}
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <div className="flex flex-1 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 sm:flex-initial">
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <select
                  aria-label="Filter by price range"
                  value={priceFilter}
                  onChange={(e) =>
                    setPriceFilter(e.target.value as PriceFilter)
                  }
                  className="h-11 bg-transparent text-xs font-semibold text-zinc-100 focus:outline-none sm:text-sm"
                >
                  <option value="all" className="bg-zinc-900">
                    All Prices
                  </option>
                  <option value="under-250" className="bg-zinc-900">
                    Under GH₵ 250
                  </option>
                  <option value="250-300" className="bg-zinc-900">
                    GH₵ 250 – GH₵ 300
                  </option>
                  <option value="over-300" className="bg-zinc-900">
                    Above GH₵ 300
                  </option>
                </select>
              </div>

              <select
                aria-label="Sort by price"
                value={priceSort}
                onChange={(e) => setPriceSort(e.target.value as PriceSort)}
                className="h-11 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-100 focus:border-amber-400 focus:outline-none sm:flex-initial sm:text-sm"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(["All", ...CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20"
                      : "border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-amber-400/60 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}

            <span className="ml-auto shrink-0 text-xs font-medium text-zinc-400">
              {filteredJerseys.length} jersey
              {filteredJerseys.length === 1 ? "" : "s"}
            </span>
          </div>
        </section>

        {/* Product Grid */}
        {filteredJerseys.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/85 p-10 text-center backdrop-blur-md">
            <p className="font-display text-3xl font-bold text-white">
              No matching jerseys found
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Try clearing your search or choosing another category or price
              range.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-extrabold text-zinc-950 hover:bg-amber-400"
            >
              Show All Jerseys
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredJerseys.map((jersey) => (
              <JerseyCard
                key={jersey.id}
                jersey={jersey}
                onAddToCart={handleAddToCart}
                onZoomImage={(j, index) => setZoomTarget({ jersey: j, index })}
              />
            ))}
          </div>
        )}

        {/* ==================== CONTACT SECTION ==================== */}
        <section
          id="contact"
          className="mt-14 rounded-2xl border border-amber-500/25 bg-zinc-950/90 p-6 backdrop-blur-md sm:p-8"
        >
          <div className="grid gap-6 md:grid-cols-2 md:items-center">
            <div>
              <span className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-400">
                Need Help Choosing Your Size?
              </span>
              <h2 className="mt-2 font-display text-4xl font-bold tracking-wide text-white">
                Call or WhatsApp BabaJerseys
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                Looking for a specific club, retro kit, bulk team order, or
                player name &amp; number print? Reach our Accra desk directly on{" "}
                <a
                  href={STORE_PHONE_TEL}
                  className="font-bold text-amber-400 underline underline-offset-4"
                >
                  {STORE_PHONE_DISPLAY}
                </a>
                .
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row md:justify-end">
              <a
                href={STORE_PHONE_TEL}
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-zinc-900 px-6 text-sm font-bold text-amber-300 transition hover:bg-amber-500 hover:text-zinc-950"
              >
                <Phone className="h-4 w-4" />
                <span>Call {STORE_PHONE_DISPLAY}</span>
              </a>
              <a
                href={buildWhatsAppChatUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-extrabold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4 fill-current" />
                <span>WhatsApp Chat</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== STICKY MOBILE CART BAR ==================== */}
      {cartCount > 0 && !cartOpen && !checkoutOpen && (
        <div className="sticky bottom-3 z-30 mx-auto w-full max-w-md px-4 sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl border border-amber-300/60 bg-amber-500 px-4 py-3.5 text-zinc-950 shadow-2xl shadow-black/80"
          >
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <ShoppingBag className="h-4 w-4" />
              <span>
                View Cart ({cartCount} item{cartCount === 1 ? "" : "s"})
              </span>
            </div>
            <span className="text-base font-black">
              {formatCedis(cartTotal)}
            </span>
          </button>
        </div>
      )}

      {/* ==================== FOOTER ==================== */}
      <footer className="border-t border-zinc-800 bg-zinc-950/95 px-4 py-12 text-sm text-zinc-400 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <span className="font-display text-3xl font-bold tracking-wider text-amber-400">
              {STORE_NAME}
            </span>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Authentic football jerseys delivered across Ghana. Built for fans
              who demand crisp quality and fast doorstep service.
            </p>
            <p className="mt-3 text-sm font-bold text-white">
              Enquiries:{" "}
              <a
                href={STORE_PHONE_TEL}
                className="text-amber-400 hover:underline"
              >
                {STORE_PHONE_DISPLAY}
              </a>
            </p>
          </div>

          {/* Delivery Info */}
          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-white">
              Delivery Information
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed">
              <li>Accra &amp; Tema: Same-day or next-day rider delivery.</li>
              <li>
                Kumasi, Takoradi, Cape Coast &amp; Tamale: 24–48 hrs via VIP
                parcel / express courier.
              </li>
              <li>Pay on Delivery (Accra) &amp; Mobile Money nationwide.</li>
            </ul>
          </div>

          {/* Return Policy */}
          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-white">
              Return &amp; Exchange Policy
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed">
              <li>
                7-day hassle-free size exchange if jersey is unworn, unwashed,
                with tags intact.
              </li>
              <li>
                Inspect your jersey on delivery before confirming with the
                rider.
              </li>
            </ul>
          </div>

          {/* Social & Admin */}
          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-white">
              Connect With Us
            </h3>
            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href={buildWhatsAppChatUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-semibold text-emerald-400 hover:border-emerald-500"
              >
                WhatsApp
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-semibold text-zinc-200 hover:border-amber-400"
              >
                Instagram
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-semibold text-zinc-200 hover:border-amber-400"
              >
                TikTok
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-semibold text-zinc-200 hover:border-amber-400"
              >
                X / Twitter
              </a>
            </div>
            <div className="mt-5">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-amber-400"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Owner Admin Panel</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-zinc-900 pt-6 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} {STORE_NAME} Ghana. All rights reserved.
        </div>
      </footer>

      {/* ==================== MODALS & DRAWERS ==================== */}
      <ImageZoomModal
        jersey={zoomTarget?.jersey || null}
        initialIndex={zoomTarget?.index || 0}
        onClose={() => setZoomTarget(null)}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        onClose={() => setCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
      />
    </div>
  );
}
