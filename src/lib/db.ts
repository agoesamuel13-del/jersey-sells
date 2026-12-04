import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SAMPLE_JERSEYS } from "./sample-data";
import { getTotalStock, validateGhanaPhone } from "./ghana";
import type {
  Category,
  CreateOrderPayload,
  Jersey,
  Order,
  OrderItem,
  OrderStatus,
  SizeKey,
  StockMap,
} from "./types";
import { SIZES } from "./types";

interface LocalStore {
  jerseys: Jersey[];
  orders: Order[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

/**
 * Checks whether Supabase environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ============================================================================
// Local JSON Store Fallback (used automatically when Supabase env vars are unset)
// ============================================================================

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LocalStore;
    if (!Array.isArray(parsed.jerseys) || !Array.isArray(parsed.orders)) {
      throw new Error("Invalid store shape");
    }
    return parsed;
  } catch {
    const initial: LocalStore = {
      jerseys: SAMPLE_JERSEYS,
      orders: [],
    };
    await writeLocalStore(initial);
    return initial;
  }
}

async function writeLocalStore(store: LocalStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
}

function normalizeStock(input: Partial<StockMap> | undefined): StockMap {
  const result: StockMap = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
  for (const size of SIZES) {
    result[size] = Math.max(0, Math.floor(Number(input?.[size] ?? 0)));
  }
  return result;
}

// ============================================================================
// Jerseys CRUD
// ============================================================================

export async function listJerseys(): Promise<Jersey[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("jerseys")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    // Seed sample jerseys once if table is completely empty
    if (!data || data.length === 0) {
      const seeded: Jersey[] = [];
      for (const sample of SAMPLE_JERSEYS) {
        const { data: inserted } = await sb
          .from("jerseys")
          .insert({
            name: sample.name,
            price: sample.price,
            category: sample.category,
            description: sample.description,
            images: sample.images,
            stock: sample.stock,
            is_sold_out: sample.is_sold_out,
          })
          .select()
          .single();
        if (inserted) seeded.push(inserted as Jersey);
      }
      return seeded;
    }

    return data as Jersey[];
  }

  const store = await readLocalStore();
  return [...store.jerseys].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function createJersey(input: {
  name: string;
  price: number;
  category: Category;
  description: string;
  images: string[];
  stock: Partial<StockMap>;
  is_sold_out?: boolean;
}): Promise<Jersey> {
  const stock = normalizeStock(input.stock);
  const total = getTotalStock(stock);
  const isSoldOut = Boolean(input.is_sold_out) || total === 0;
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("jerseys")
      .insert({
        name: input.name.trim(),
        price: Number(input.price),
        category: input.category,
        description: input.description.trim(),
        images: input.images.length > 0 ? input.images : ["/images/jerseys/real-madrid-home.svg"],
        stock,
        is_sold_out: isSoldOut,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Jersey;
  }

  const store = await readLocalStore();
  const jersey: Jersey = {
    id: `bj-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    price: Number(input.price),
    category: input.category,
    description: input.description.trim(),
    images:
      input.images.length > 0
        ? input.images
        : ["/images/jerseys/real-madrid-home.svg"],
    stock,
    is_sold_out: isSoldOut,
    created_at: now,
    updated_at: now,
  };
  store.jerseys.unshift(jersey);
  await writeLocalStore(store);
  return jersey;
}

export async function updateJersey(
  id: string,
  patch: Partial<{
    name: string;
    price: number;
    category: Category;
    description: string;
    images: string[];
    stock: StockMap;
    is_sold_out: boolean;
  }>
): Promise<Jersey | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await sb
      .from("jerseys")
      .select("*")
      .eq("id", id)
      .single();
    if (fetchErr || !existing) return null;

    const nextStock = patch.stock
      ? normalizeStock(patch.stock)
      : (existing.stock as StockMap);

    // If owner explicitly sets is_sold_out=false while stock is 0, keep is_sold_out false
    // unless stock update itself caused 0 total.
    let nextSoldOut =
      typeof patch.is_sold_out === "boolean"
        ? patch.is_sold_out
        : (existing.is_sold_out as boolean);

    if (patch.stock && getTotalStock(nextStock) === 0) {
      nextSoldOut = true;
    } else if (
      patch.stock &&
      getTotalStock(nextStock) > 0 &&
      typeof patch.is_sold_out !== "boolean" &&
      existing.is_sold_out &&
      getTotalStock(existing.stock as StockMap) === 0
    ) {
      // Auto-reopen when restocking a previously empty jersey
      nextSoldOut = false;
    }

    const { data, error } = await sb
      .from("jerseys")
      .update({
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.price !== undefined ? { price: Number(patch.price) } : {}),
        ...(patch.category !== undefined ? { category: patch.category } : {}),
        ...(patch.description !== undefined
          ? { description: patch.description.trim() }
          : {}),
        ...(patch.images !== undefined ? { images: patch.images } : {}),
        stock: nextStock,
        is_sold_out: nextSoldOut,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Jersey;
  }

  const store = await readLocalStore();
  const idx = store.jerseys.findIndex((j) => j.id === id);
  if (idx === -1) return null;

  const existing = store.jerseys[idx];
  const nextStock = patch.stock ? normalizeStock(patch.stock) : existing.stock;

  let nextSoldOut =
    typeof patch.is_sold_out === "boolean"
      ? patch.is_sold_out
      : existing.is_sold_out;

  if (patch.stock && getTotalStock(nextStock) === 0) {
    nextSoldOut = true;
  } else if (
    patch.stock &&
    getTotalStock(nextStock) > 0 &&
    typeof patch.is_sold_out !== "boolean" &&
    existing.is_sold_out &&
    getTotalStock(existing.stock) === 0
  ) {
    nextSoldOut = false;
  }

  const updated: Jersey = {
    ...existing,
    ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
    ...(patch.price !== undefined ? { price: Number(patch.price) } : {}),
    ...(patch.category !== undefined ? { category: patch.category } : {}),
    ...(patch.description !== undefined
      ? { description: patch.description.trim() }
      : {}),
    ...(patch.images !== undefined ? { images: patch.images } : {}),
    stock: nextStock,
    is_sold_out: nextSoldOut,
    updated_at: new Date().toISOString(),
  };

  store.jerseys[idx] = updated;
  await writeLocalStore(store);
  return updated;
}

export async function deleteJersey(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from("jerseys").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return true;
  }

  const store = await readLocalStore();
  const before = store.jerseys.length;
  store.jerseys = store.jerseys.filter((j) => j.id !== id);
  if (store.jerseys.length === before) return false;
  await writeLocalStore(store);
  return true;
}

// ============================================================================
// Orders CRUD + Stock Deduction
// ============================================================================

export async function listOrders(): Promise<Order[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Order[];
  }

  const store = await readLocalStore();
  return [...store.orders].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const phoneCheck = validateGhanaPhone(payload.phone);
  if (!phoneCheck.valid) {
    throw new Error(phoneCheck.error || "Invalid Ghana phone number.");
  }

  let normalizedAlt: string | undefined;
  if (payload.alt_phone && payload.alt_phone.trim()) {
    const altCheck = validateGhanaPhone(payload.alt_phone);
    if (!altCheck.valid) {
      throw new Error("Alternative phone number must be a valid Ghana number.");
    }
    normalizedAlt = altCheck.normalized;
  }

  if (!payload.items || payload.items.length === 0) {
    throw new Error("Your cart is empty.");
  }

  const jerseys = await listJerseys();
  const jerseyMap = new Map(jerseys.map((j) => [j.id, j]));

  // Aggregate requested quantities per jersey+size to validate stock accurately
  const requestedPerKey = new Map<string, number>();
  for (const item of payload.items) {
    if (!SIZES.includes(item.size)) {
      throw new Error(`Invalid size "${item.size}".`);
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Quantity must be at least 1.");
    }
    const key = `${item.jerseyId}::${item.size}`;
    requestedPerKey.set(key, (requestedPerKey.get(key) || 0) + item.quantity);
  }

  const orderItems: OrderItem[] = [];
  const stockUpdates = new Map<string, StockMap>();

  for (const [key, qty] of requestedPerKey.entries()) {
    const [jerseyId, sizeStr] = key.split("::");
    const size = sizeStr as SizeKey;
    const jersey = jerseyMap.get(jerseyId);
    if (!jersey) {
      throw new Error("One of the selected jerseys is no longer available.");
    }
    if (jersey.is_sold_out) {
      throw new Error(`"${jersey.name}" is currently marked Sold Out.`);
    }

    const currentStock = stockUpdates.get(jerseyId) || { ...jersey.stock };
    const available = currentStock[size] || 0;
    if (available < qty) {
      throw new Error(
        available === 0
          ? `"${jersey.name}" in size ${size} is out of stock.`
          : `Only ${available} left for "${jersey.name}" in size ${size}.`
      );
    }

    currentStock[size] = available - qty;
    stockUpdates.set(jerseyId, currentStock);

    orderItems.push({
      jerseyId: jersey.id,
      jerseyName: jersey.name,
      size,
      quantity: qty,
      unitPrice: jersey.price,
      lineTotal: Number((jersey.price * qty).toFixed(2)),
      image: jersey.images[0] || "/images/jerseys/real-madrid-home.svg",
    });
  }

  const total = Number(
    orderItems.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2)
  );
  const orderNumber = `BJ-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();

    // Update stock for each purchased jersey
    for (const [jerseyId, nextStock] of stockUpdates.entries()) {
      const soldOut = getTotalStock(nextStock) === 0;
      await sb
        .from("jerseys")
        .update({ stock: nextStock, is_sold_out: soldOut })
        .eq("id", jerseyId);
    }

    const { data, error } = await sb
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: payload.customer_name.trim(),
        phone: phoneCheck.normalized,
        alt_phone: normalizedAlt || null,
        region: payload.region.trim(),
        town_area: payload.town_area.trim(),
        landmark: payload.landmark.trim(),
        notes: payload.notes?.trim() || null,
        payment_method: payload.payment_method,
        items: orderItems,
        total,
        status: "New",
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Order;
  }

  const store = await readLocalStore();
  for (const [jerseyId, nextStock] of stockUpdates.entries()) {
    const idx = store.jerseys.findIndex((j) => j.id === jerseyId);
    if (idx !== -1) {
      store.jerseys[idx] = {
        ...store.jerseys[idx],
        stock: nextStock,
        is_sold_out: getTotalStock(nextStock) === 0,
        updated_at: now,
      };
    }
  }

  const order: Order = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    order_number: orderNumber,
    customer_name: payload.customer_name.trim(),
    phone: phoneCheck.normalized,
    alt_phone: normalizedAlt,
    region: payload.region.trim(),
    town_area: payload.town_area.trim(),
    landmark: payload.landmark.trim(),
    notes: payload.notes?.trim() || undefined,
    payment_method: payload.payment_method,
    items: orderItems,
    total,
    status: "New",
    created_at: now,
  };

  store.orders.unshift(order);
  await writeLocalStore(store);
  return order;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<Order | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("orders")
      .update({ status })
      .eq("id", id)
      .select()
      .single();
    if (error) return null;
    return data as Order;
  }

  const store = await readLocalStore();
  const idx = store.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  store.orders[idx] = { ...store.orders[idx], status };
  await writeLocalStore(store);
  return store.orders[idx];
}

// ============================================================================
// Image Storage Helper (Supabase Storage or Local public/uploads/)
// ============================================================================

export async function saveUploadedImage(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const ext = (file.name.split(".").pop() || "webp")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const safeExt = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext)
    ? ext
    : "webp";
  const filename = `jersey-${Date.now()}-${crypto.randomUUID().slice(0, 6)}.${safeExt}`;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { error } = await sb.storage
      .from("jersey-images")
      .upload(filename, buffer, {
        contentType: file.type || "image/webp",
        upsert: false,
      });
    if (error) throw new Error(error.message);

    const { data } = sb.storage.from("jersey-images").getPublicUrl(filename);
    return data.publicUrl;
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const dest = path.join(UPLOAD_DIR, filename);
  await fs.writeFile(dest, buffer);
  return `/uploads/${filename}`;
}
