import type { Order, SizeKey, StockMap } from "./types";
import { SIZES } from "./types";

export const STORE_NAME = "BabaJerseys";
export const STORE_PHONE_DISPLAY = "0538977753";
export const STORE_PHONE_TEL = "tel:0538977753";
// International WhatsApp format for Ghana (+233) without leading zero
export const STORE_WHATSAPP_INTL = "233538977753";

export const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Central",
  "Eastern",
  "Northern",
  "Volta",
  "Bono",
  "Bono East",
  "Ahafo",
  "Upper East",
  "Upper West",
  "Savannah",
  "North East",
  "Oti",
  "Western North",
] as const;

/**
 * Formats a numeric amount into Ghana Cedis (GH₵).
 */
export function formatCedis(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return `GH₵ ${value.toLocaleString("en-GH", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Validates and normalizes Ghana phone numbers.
 * Accepts: 0241234567, 053 897 7753, +233538977753, 233538977753, 020-123-4567
 */
export function validateGhanaPhone(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = raw.replace(/[\s\-().]/g, "");
  if (!cleaned) {
    return { valid: false, normalized: "", error: "Phone number is required." };
  }

  let local = cleaned;
  if (cleaned.startsWith("+233")) {
    local = "0" + cleaned.slice(4);
  } else if (cleaned.startsWith("233") && cleaned.length === 12) {
    local = "0" + cleaned.slice(3);
  }

  // Valid Ghana mobile/landline prefixes start with 02x, 03x, or 05x and are 10 digits
  if (!/^0[235]\d{8}$/.test(local)) {
    return {
      valid: false,
      normalized: cleaned,
      error:
        "Enter a valid 10-digit Ghana phone number (e.g. 053 897 7753 or +233 53 897 7753).",
    };
  }

  return { valid: true, normalized: local };
}

/**
 * Calculates total available stock across all sizes.
 */
export function getTotalStock(stock: StockMap): number {
  return SIZES.reduce((sum, size) => sum + Math.max(0, Number(stock[size]) || 0), 0);
}

/**
 * Returns true if the jersey has zero remaining stock or was marked Sold Out.
 */
export function isJerseySoldOut(jersey: {
  stock: StockMap;
  is_sold_out: boolean;
}): boolean {
  return jersey.is_sold_out || getTotalStock(jersey.stock) <= 0;
}

/**
 * Picks the first available size or defaults to "M".
 */
export function getFirstAvailableSize(stock: StockMap): SizeKey | null {
  for (const size of SIZES) {
    if ((stock[size] || 0) > 0) return size;
  }
  return null;
}

/**
 * Builds a pre-filled WhatsApp click-to-chat URL with complete order details.
 */
export function buildWhatsAppOrderUrl(order: Order): string {
  const itemLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.jerseyName} (Size: ${item.size}) x${item.quantity} - ${formatCedis(item.lineTotal)}`
    )
    .join("\n");

  const lines = [
    `*NEW ORDER - BabaJerseys*`,
    `Order ID: *${order.order_number}*`,
    ``,
    `*Items Ordered:*`,
    itemLines,
    ``,
    `*Total: ${formatCedis(order.total)}*`,
    `Payment: ${order.payment_method}`,
    ``,
    `*Customer Details:*`,
    `Name: ${order.customer_name}`,
    `Phone: ${order.phone}`,
    order.alt_phone ? `Alt Phone: ${order.alt_phone}` : null,
    `Location: ${order.town_area}, ${order.region}`,
    `Street / Landmark: ${order.landmark}`,
    order.notes ? `Rider Notes: ${order.notes}` : null,
  ].filter(Boolean);

  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${STORE_WHATSAPP_INTL}?text=${text}`;
}

/**
 * Builds a general WhatsApp inquiry link for the floating chat button.
 */
export function buildWhatsAppChatUrl(customMessage?: string): string {
  const msg =
    customMessage ||
    "Hello BabaJerseys! I would like to enquire about a football jersey.";
  return `https://wa.me/${STORE_WHATSAPP_INTL}?text=${encodeURIComponent(msg)}`;
}
