"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Download,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { ShopBackdrop } from "@/components/ShopBackdrop";
import {
  formatCedis,
  getTotalStock,
  isJerseySoldOut,
} from "@/lib/ghana";
import { compressImageFile } from "@/lib/image-compress";
import {
  CATEGORIES,
  ORDER_STATUSES,
  SIZES,
  type Category,
  type Jersey,
  type Order,
  type OrderStatus,
  type SizeKey,
  type StockMap,
} from "@/lib/types";

interface AdminClientProps {
  initialAuthenticated: boolean;
  storageMode: "supabase" | "local-json";
}

type AdminTab = "inventory" | "add" | "orders";

const EMPTY_STOCK: StockMap = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };

const STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  New: "border-amber-400/50 bg-amber-500/15 text-amber-300",
  Confirmed: "border-sky-400/50 bg-sky-500/15 text-sky-300",
  Delivered: "border-emerald-400/50 bg-emerald-500/15 text-emerald-300",
  Cancelled: "border-red-400/50 bg-red-500/15 text-red-300",
};

export function AdminClient({
  initialAuthenticated,
  storageMode,
}: AdminClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("inventory");
  const [jerseys, setJerseys] = useState<Jersey[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Inventory filter & local editable stock drafts
  const [invSearch, setInvSearch] = useState("");
  const [stockDrafts, setStockDrafts] = useState<Record<string, StockMap>>({});
  const [savingStockId, setSavingStockId] = useState<string | null>(null);

  // Add Jersey form state
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("280");
  const [newCategory, setNewCategory] = useState<Category>("Clubs");
  const [newDesc, setNewDesc] = useState("");
  const [newStock, setNewStock] = useState<StockMap>({
    S: 3,
    M: 5,
    L: 5,
    XL: 3,
    XXL: 2,
  });
  const [newImages, setNewImages] = useState<string[]>([]);
  const [uploadingNewImgs, setUploadingNewImgs] = useState(false);
  const [creatingJersey, setCreatingJersey] = useState(false);

  // Edit Jersey Modal state
  const [editingJersey, setEditingJersey] = useState<Jersey | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCategory, setEditCategory] = useState<Category>("Clubs");
  const [editDesc, setEditDesc] = useState("");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editStock, setEditStock] = useState<StockMap>(EMPTY_STOCK);
  const [uploadingEditImgs, setUploadingEditImgs] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Orders filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "All" | OrderStatus
  >("All");

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  }

  const fetchAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [jRes, oRes] = await Promise.all([
        fetch("/api/jerseys", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
      ]);

      if (jRes.ok) {
        const jData = (await jRes.json()) as { jerseys: Jersey[] };
        setJerseys(jData.jerseys || []);
        const drafts: Record<string, StockMap> = {};
        for (const j of jData.jerseys || []) {
          drafts[j.id] = { ...j.stock };
        }
        setStockDrafts(drafts);
      }

      if (oRes.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (oRes.ok) {
        const oData = (await oRes.json()) as { orders: Order[] };
        setOrders(oData.orders || []);
      }
    } catch {
      notify("err", "Failed to load shop data.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void fetchAllData();
    }
  }, [authenticated, fetchAllData]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setLoginError(data.error || "Invalid password.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
    } catch {
      setLoginError("Could not reach server. Try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
  }

  // Upload helper with mobile image compression
  async function uploadSelectedFiles(files: FileList | null): Promise<string[]> {
    if (!files || files.length === 0) return [];
    const formData = new FormData();
    for (const rawFile of Array.from(files)) {
      const compressed = await compressImageFile(rawFile);
      formData.append("files", compressed);
    }

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as { urls?: string[]; error?: string };
    if (!res.ok || !data.urls) {
      throw new Error(data.error || "Photo upload failed.");
    }
    return data.urls;
  }

  async function handleNewPhotosChange(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingNewImgs(true);
    try {
      const urls = await uploadSelectedFiles(files);
      setNewImages((prev) => [...prev, ...urls]);
      notify("ok", `Uploaded ${urls.length} photo(s).`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingNewImgs(false);
      e.target.value = "";
    }
  }

  async function handleEditPhotosChange(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingEditImgs(true);
    try {
      const urls = await uploadSelectedFiles(files);
      setEditImages((prev) => [...prev, ...urls]);
      notify("ok", `Added ${urls.length} photo(s).`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingEditImgs(false);
      e.target.value = "";
    }
  }

  async function handleCreateJersey(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      notify("err", "Please enter a jersey name.");
      return;
    }
    const priceNum = Number(newPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      notify("err", "Price must be greater than 0 GH₵.");
      return;
    }

    setCreatingJersey(true);
    try {
      const res = await fetch("/api/jerseys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          price: priceNum,
          category: newCategory,
          description: newDesc.trim(),
          images: newImages,
          stock: newStock,
        }),
      });
      const data = (await res.json()) as { jersey?: Jersey; error?: string };
      if (!res.ok || !data.jersey) {
        throw new Error(data.error || "Failed to add jersey.");
      }

      setJerseys((prev) => [data.jersey!, ...prev]);
      setStockDrafts((prev) => ({
        ...prev,
        [data.jersey!.id]: { ...data.jersey!.stock },
      }));
      setNewName("");
      setNewPrice("280");
      setNewDesc("");
      setNewImages([]);
      setNewStock({ S: 3, M: 5, L: 5, XL: 3, XXL: 2 });
      setActiveTab("inventory");
      notify("ok", `"${data.jersey.name}" added to shop!`);
    } catch (err) {
      notify(
        "err",
        err instanceof Error ? err.message : "Could not add jersey."
      );
    } finally {
      setCreatingJersey(false);
    }
  }

  function adjustDraftStock(jerseyId: string, size: SizeKey, value: number) {
    const safeVal = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    setStockDrafts((prev) => ({
      ...prev,
      [jerseyId]: {
        ...(prev[jerseyId] || EMPTY_STOCK),
        [size]: safeVal,
      },
    }));
  }

  async function handleSaveStock(jersey: Jersey) {
    const draft = stockDrafts[jersey.id] || jersey.stock;
    setSavingStockId(jersey.id);
    try {
      const res = await fetch(`/api/jerseys/${jersey.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: draft }),
      });
      const data = (await res.json()) as { jersey?: Jersey; error?: string };
      if (!res.ok || !data.jersey) {
        throw new Error(data.error || "Could not save stock.");
      }
      setJerseys((prev) =>
        prev.map((j) => (j.id === jersey.id ? data.jersey! : j))
      );
      setStockDrafts((prev) => ({
        ...prev,
        [jersey.id]: { ...data.jersey!.stock },
      }));
      notify("ok", `Stock updated for ${data.jersey.name}`);
    } catch (err) {
      notify(
        "err",
        err instanceof Error ? err.message : "Failed to update stock."
      );
    } finally {
      setSavingStockId(null);
    }
  }

  async function handleToggleSoldOut(jersey: Jersey) {
    const currentlySoldOut = isJerseySoldOut(jersey);
    // If owner marks Available when all sizes are 0, give M=1 so it's immediately buyable
    const nextSoldOut = !currentlySoldOut;
    const stockPatch =
      !nextSoldOut && getTotalStock(jersey.stock) === 0
        ? { ...jersey.stock, M: 1 }
        : undefined;

    try {
      const res = await fetch(`/api/jerseys/${jersey.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          is_sold_out: nextSoldOut,
          ...(stockPatch ? { stock: stockPatch } : {}),
        }),
      });
      const data = (await res.json()) as { jersey?: Jersey; error?: string };
      if (!res.ok || !data.jersey) {
        throw new Error(data.error || "Failed to update status.");
      }
      setJerseys((prev) =>
        prev.map((j) => (j.id === jersey.id ? data.jersey! : j))
      );
      setStockDrafts((prev) => ({
        ...prev,
        [jersey.id]: { ...data.jersey!.stock },
      }));
      notify(
        "ok",
        `${data.jersey.name} marked ${
          isJerseySoldOut(data.jersey) ? "Sold Out" : "Available"
        }`
      );
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Update failed.");
    }
  }

  function openEditModal(jersey: Jersey) {
    setEditingJersey(jersey);
    setEditName(jersey.name);
    setEditPrice(String(jersey.price));
    setEditCategory(jersey.category);
    setEditDesc(jersey.description);
    setEditImages([...jersey.images]);
    setEditStock({ ...jersey.stock });
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingJersey) return;
    const priceNum = Number(editPrice);
    if (!editName.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
      notify("err", "Valid name and price are required.");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/jerseys/${editingJersey.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          price: priceNum,
          category: editCategory,
          description: editDesc.trim(),
          images: editImages,
          stock: editStock,
        }),
      });
      const data = (await res.json()) as { jersey?: Jersey; error?: string };
      if (!res.ok || !data.jersey) {
        throw new Error(data.error || "Failed to save changes.");
      }
      setJerseys((prev) =>
        prev.map((j) => (j.id === editingJersey.id ? data.jersey! : j))
      );
      setStockDrafts((prev) => ({
        ...prev,
        [editingJersey.id]: { ...data.jersey!.stock },
      }));
      setEditingJersey(null);
      notify("ok", `Saved changes to ${data.jersey.name}`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteJersey(jersey: Jersey) {
    if (!window.confirm(`Delete "${jersey.name}" permanently?`)) return;
    try {
      const res = await fetch(`/api/jerseys/${jersey.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed.");
      setJerseys((prev) => prev.filter((j) => j.id !== jersey.id));
      notify("ok", `Deleted "${jersey.name}".`);
    } catch {
      notify("err", "Could not delete jersey.");
    }
  }

  async function handleOrderStatusChange(orderId: string, status: OrderStatus) {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Could not update order status.");
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? data.order! : o))
      );
      notify("ok", `Order ${data.order.order_number} → ${status}`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Update failed.");
    }
  }

  function handleExportCsv() {
    const headers = [
      "Order Number",
      "Date",
      "Customer Name",
      "Phone",
      "Alt Phone",
      "Region",
      "Town/Area",
      "Landmark",
      "Rider Notes",
      "Payment Method",
      "Items",
      "Total (GHS)",
      "Status",
    ];

    const escapeCsv = (val: string | number | undefined) => {
      const str = String(val ?? "").replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = orders.map((o) => [
      o.order_number,
      new Date(o.created_at).toLocaleString("en-GH"),
      o.customer_name,
      o.phone,
      o.alt_phone || "",
      o.region,
      o.town_area,
      o.landmark,
      o.notes || "",
      o.payment_method,
      o.items
        .map((i) => `${i.jerseyName} (${i.size}) x${i.quantity}`)
        .join("; "),
      o.total.toFixed(2),
      o.status,
    ]);

    const csv = [
      headers.map(escapeCsv).join(","),
      ...rows.map((r) => r.map(escapeCsv).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `babajerseys-orders-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return jerseys;
    return jerseys.filter(
      (j) =>
        j.name.toLowerCase().includes(q) ||
        j.category.toLowerCase().includes(q)
    );
  }, [jerseys, invSearch]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === "All") return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const newOrdersCount = orders.filter((o) => o.status === "New").length;
  const totalRevenue = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((s, o) => s + Number(o.total || 0), 0);

  // ============================================================================
  // LOGIN VIEW
  // ============================================================================
  if (!authenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
        <ShopBackdrop />
        <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-zinc-950/90 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-display text-4xl font-bold tracking-wider text-amber-400">
              BabaJerseys Admin
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Owner portal to restock jerseys, update prices &amp; manage orders
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div className="rounded-xl border border-red-500/50 bg-red-950/60 p-3 text-xs font-medium text-red-200">
                {loginError}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                Owner Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 pl-4 pr-11 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-extrabold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
            >
              {loggingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              <span>Sign In to Dashboard</span>
            </button>
          </form>

          <div className="mt-6 border-t border-zinc-800 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-amber-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to BabaJerseys Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // AUTHENTICATED ADMIN DASHBOARD
  // ============================================================================
  return (
    <div className="relative min-h-screen pb-24">
      <ShopBackdrop />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full border px-4 py-2 text-xs font-bold shadow-xl backdrop-blur-md ${
            toast.type === "ok"
              ? "border-emerald-400/50 bg-emerald-950/90 text-emerald-200"
              : "border-red-400/50 bg-red-950/90 text-red-200"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-amber-500/20 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-amber-400 hover:text-white"
              title="View Storefront"
              aria-label="Back to Storefront"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-display text-2xl font-bold leading-none tracking-wider text-amber-400 sm:text-3xl">
                BabaJerseys Owner
              </h1>
              <p className="text-[11px] text-zinc-400">
                DB:{" "}
                <span className="font-semibold text-emerald-400">
                  {storageMode === "supabase"
                    ? "Supabase Cloud"
                    : "Local JSON Store"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchAllData()}
              disabled={loadingData}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-bold text-zinc-200 hover:border-amber-400"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/40 px-3 text-xs font-bold text-red-300 hover:bg-red-600 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile-First Navigation Tabs */}
        <div className="mx-auto grid max-w-6xl grid-cols-3 gap-2 px-4 pb-3 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("inventory")}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition sm:text-sm ${
              activeTab === "inventory"
                ? "bg-amber-500 text-zinc-950"
                : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Stock ({jerseys.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("add")}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition sm:text-sm ${
              activeTab === "add"
                ? "bg-amber-500 text-zinc-950"
                : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>Add Jersey</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`relative flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition sm:text-sm ${
              activeTab === "orders"
                ? "bg-amber-500 text-zinc-950"
                : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Orders ({orders.length})</span>
            {newOrdersCount > 0 && (
              <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                {newOrdersCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* ==================== TAB 1: INVENTORY & QUICK RESTOCK ==================== */}
        {activeTab === "inventory" && (
          <section className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Filter jerseys to restock or edit..."
                className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950/90 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {filteredInventory.map((jersey) => {
                const draft = stockDrafts[jersey.id] || jersey.stock;
                const soldOut = isJerseySoldOut(jersey);
                const stockDirty = SIZES.some(
                  (s) => (draft[s] || 0) !== (jersey.stock[s] || 0)
                );

                return (
                  <div
                    key={jersey.id}
                    className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4 backdrop-blur-md"
                  >
                    {/* Top Row: Photo + Details + Actions */}
                    <div className="flex gap-3">
                      <img
                        src={
                          jersey.images?.[0] ||
                          "/images/jerseys/real-madrid-home.svg"
                        }
                        alt={jersey.name}
                        className="h-20 w-18 shrink-0 rounded-xl bg-zinc-900 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                              {jersey.category}
                            </span>
                            <h2 className="truncate font-display text-2xl font-bold leading-tight text-white">
                              {jersey.name}
                            </h2>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              soldOut
                                ? "bg-red-600/20 text-red-400 border border-red-500/40"
                                : "bg-emerald-600/20 text-emerald-400 border border-emerald-500/40"
                            }`}
                          >
                            {soldOut ? "Sold Out" : "Available"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-base font-extrabold text-amber-300">
                          {formatCedis(jersey.price)}
                        </p>
                      </div>
                    </div>

                    {/* Quick Phone-Friendly Size Restock Grid */}
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          Quick Restock (Tap + / - or Type)
                        </span>
                        <span className="text-xs font-semibold text-zinc-300">
                          Total: {getTotalStock(draft)}
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {SIZES.map((size) => {
                          const qty = draft[size] ?? 0;
                          return (
                            <div
                              key={size}
                              className="flex flex-col items-center rounded-lg border border-zinc-800 bg-zinc-950 p-1.5"
                            >
                              <span className="text-[11px] font-extrabold text-amber-400">
                                {size}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  adjustDraftStock(jersey.id, size, qty + 1)
                                }
                                className="mt-1 flex h-8 w-full items-center justify-center rounded bg-zinc-800 text-zinc-100 hover:bg-emerald-600"
                                aria-label={`Increase ${jersey.name} ${size} stock`}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={qty}
                                onChange={(e) =>
                                  adjustDraftStock(
                                    jersey.id,
                                    size,
                                    Number(e.target.value)
                                  )
                                }
                                aria-label={`${jersey.name} ${size} quantity`}
                                className="my-1 h-8 w-full rounded border border-zinc-800 bg-zinc-900 text-center text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  adjustDraftStock(jersey.id, size, qty - 1)
                                }
                                className="flex h-8 w-full items-center justify-center rounded bg-zinc-800 text-zinc-100 hover:bg-red-600"
                                aria-label={`Decrease ${jersey.name} ${size} stock`}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {stockDirty && (
                        <button
                          type="button"
                          disabled={savingStockId === jersey.id}
                          onClick={() => void handleSaveStock(jersey)}
                          className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-extrabold text-zinc-950 transition hover:bg-emerald-400"
                        >
                          {savingStockId === jersey.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                          <span>Save New Stock Counts</span>
                        </button>
                      )}
                    </div>

                    {/* Bottom Action Bar */}
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleSoldOut(jersey)}
                        className={`h-10 rounded-xl border text-xs font-bold transition ${
                          soldOut
                            ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-600 hover:text-white"
                            : "border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-500 hover:text-black"
                        }`}
                      >
                        {soldOut ? "Mark Available" : "Mark Sold Out"}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(jersey)}
                        className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-200 hover:border-amber-400 hover:text-amber-300"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit / Price</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeleteJersey(jersey)}
                        className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/30 text-xs font-bold text-red-300 hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== TAB 2: ADD NEW JERSEY ==================== */}
        {activeTab === "add" && (
          <section className="mx-auto max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-950/90 p-5 backdrop-blur-md sm:p-6">
            <h2 className="font-display text-3xl font-bold text-white">
              Add a New Jersey
            </h2>
            <p className="mb-5 text-xs text-zinc-400">
              Photos are automatically compressed for fast loading on mobile
              networks.
            </p>

            <form onSubmit={handleCreateJersey} className="space-y-4">
              {/* Multiple Photo Upload */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Jersey Photos (Multiple Supported)
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-900/70 p-6 text-center transition hover:border-amber-400">
                  {uploadingNewImgs ? (
                    <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
                  ) : (
                    <ImagePlus className="h-7 w-7 text-amber-400" />
                  )}
                  <span className="text-sm font-bold text-white">
                    {uploadingNewImgs
                      ? "Compressing & uploading..."
                      : "Tap to select or take photos"}
                  </span>
                  <span className="text-xs text-zinc-400">
                    JPG, PNG, or WebP (up to 5MB each)
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleNewPhotosChange}
                    className="hidden"
                  />
                </label>

                {newImages.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {newImages.map((src, i) => (
                      <div
                        key={`${src}-${i}`}
                        className="relative h-20 w-20 overflow-hidden rounded-xl border border-zinc-700"
                      >
                        <img
                          src={src}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setNewImages((prev) =>
                              prev.filter((_, idx) => idx !== i)
                            )
                          }
                          className="absolute right-1 top-1 rounded-full bg-black/80 p-1 text-red-400"
                          aria-label="Remove uploaded image"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Jersey Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Liverpool Away 24/25"
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Price (GH₵) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Category *
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewCategory(cat)}
                      className={`h-10 rounded-xl border text-xs font-bold ${
                        newCategory === cat
                          ? "border-amber-400 bg-amber-500 text-zinc-950"
                          : "border-zinc-700 bg-zinc-900 text-zinc-300"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Player version / fan version details, fabric notes..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Stock Per Size */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Opening Stock Per Size
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {SIZES.map((size) => (
                    <div
                      key={size}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-center"
                    >
                      <span className="block text-xs font-extrabold text-amber-400">
                        {size}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={newStock[size]}
                        onChange={(e) =>
                          setNewStock((prev) => ({
                            ...prev,
                            [size]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="mt-1.5 h-9 w-full rounded-lg border border-zinc-700 bg-zinc-950 text-center text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingJersey || uploadingNewImgs}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-base font-extrabold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
              >
                {creatingJersey ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Plus className="h-5 w-5" />
                )}
                <span>Publish Jersey to Shop</span>
              </button>
            </form>
          </section>
        )}

        {/* ==================== TAB 3: ORDERS DASHBOARD ==================== */}
        {activeTab === "orders" && (
          <section className="space-y-4">
            {/* KPI Summary Row */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3.5">
                <p className="text-[11px] font-bold uppercase text-zinc-400">
                  Orders
                </p>
                <p className="mt-1 font-display text-3xl font-bold text-white">
                  {orders.length}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3.5">
                <p className="text-[11px] font-bold uppercase text-zinc-400">
                  New
                </p>
                <p className="mt-1 font-display text-3xl font-bold text-amber-400">
                  {newOrdersCount}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3.5">
                <p className="text-[11px] font-bold uppercase text-zinc-400">
                  Revenue
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-400 sm:text-3xl">
                  {formatCedis(totalRevenue)}
                </p>
              </div>
            </div>

            {/* Filter + Export CSV */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3">
              <div className="flex flex-wrap gap-1.5">
                {(["All", ...ORDER_STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      orderStatusFilter === st
                        ? "bg-amber-500 text-zinc-950"
                        : "bg-zinc-900 text-zinc-300 hover:text-white"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={orders.length === 0}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3.5 text-xs font-bold text-emerald-300 hover:bg-emerald-600 hover:text-white disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-10 text-center text-sm text-zinc-400">
                No orders yet in this view. Orders placed on the storefront will
                appear here immediately.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4 backdrop-blur-md"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-2xl font-bold text-amber-400">
                            {order.order_number}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                              STATUS_BADGE_MAP[order.status]
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">
                          {new Date(order.created_at).toLocaleString("en-GH")} •{" "}
                          <span className="text-zinc-200">
                            {order.payment_method}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-lg font-extrabold text-white">
                          {formatCedis(order.total)}
                        </span>
                        <select
                          aria-label={`Change status for order ${order.order_number}`}
                          value={order.status}
                          onChange={(e) =>
                            void handleOrderStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="h-9 rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1 text-xs text-zinc-300">
                        <p className="text-sm font-bold text-white">
                          {order.customer_name}
                        </p>
                        <p>
                          Phone:{" "}
                          <a
                            href={`tel:${order.phone}`}
                            className="font-bold text-amber-400 underline"
                          >
                            {order.phone}
                          </a>
                          {order.alt_phone && ` (Alt: ${order.alt_phone})`}
                        </p>
                        <p>
                          Address: {order.town_area}, {order.region} —{" "}
                          {order.landmark}
                        </p>
                        {order.notes && (
                          <p className="text-amber-200">
                            Rider Notes: {order.notes}
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
                        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                          Items
                        </p>
                        <ul className="space-y-1 text-xs">
                          {order.items.map((item, idx) => (
                            <li
                              key={`${item.jerseyId}-${item.size}-${idx}`}
                              className="flex justify-between gap-2 text-zinc-200"
                            >
                              <span>
                                {item.jerseyName} ({item.size}) ×{" "}
                                {item.quantity}
                              </span>
                              <span className="font-bold text-amber-300">
                                {formatCedis(item.lineTotal)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ==================== EDIT JERSEY MODAL ==================== */}
      {editingJersey && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Jersey"
        >
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-zinc-800 bg-zinc-950 sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <h3 className="font-display text-2xl font-bold text-white">
                Edit Jersey
              </h3>
              <button
                type="button"
                onClick={() => setEditingJersey(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="flex-1 space-y-4 overflow-y-auto p-5"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-zinc-300">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-zinc-300">
                    Price (GH₵)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-zinc-300">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as Category)}
                  className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-zinc-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-sm text-white"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-zinc-300">
                    Photos
                  </label>
                  <label className="cursor-pointer text-xs font-bold text-amber-400 hover:underline">
                    {uploadingEditImgs ? "Uploading..." : "+ Add Photos"}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleEditPhotosChange}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {editImages.map((src, i) => (
                    <div
                      key={`${src}-${i}`}
                      className="relative h-16 w-16 overflow-hidden rounded-lg border border-zinc-700"
                    >
                      <img
                        src={src}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditImages((prev) =>
                            prev.filter((_, idx) => idx !== i)
                          )
                        }
                        className="absolute right-0.5 top-0.5 rounded-full bg-black/80 p-0.5 text-red-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-zinc-300">
                  Stock Per Size
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {SIZES.map((s) => (
                    <div key={s} className="text-center">
                      <span className="text-xs font-bold text-amber-400">
                        {s}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={editStock[s]}
                        onChange={(e) =>
                          setEditStock((prev) => ({
                            ...prev,
                            [s]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-zinc-700 bg-zinc-900 text-center text-sm font-bold text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingEdit || uploadingEditImgs}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-extrabold text-zinc-950 hover:bg-amber-400"
              >
                {savingEdit ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                <span>Save Jersey Changes</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
