"use client";

import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  buildWhatsAppOrderUrl,
  formatCedis,
  GHANA_REGIONS,
  STORE_PHONE_DISPLAY,
  validateGhanaPhone,
} from "@/lib/ghana";
import {
  PAYMENT_METHODS,
  type CartItem,
  type Order,
  type PaymentMethod,
} from "@/lib/types";

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
}

export function CheckoutModal({
  open,
  items,
  onClose,
  onOrderSuccess,
}: CheckoutModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [region, setRegion] = useState<string>("Greater Accra");
  const [townArea, setTownArea] = useState("");
  const [landmark, setLandmark] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("Pay on Delivery");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const grandTotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function validateForm(): boolean {
    const next: Record<string, string> = {};

    if (!customerName.trim() || customerName.trim().length < 2) {
      next.customerName = "Please enter your full name.";
    }

    const phoneCheck = validateGhanaPhone(phone);
    if (!phoneCheck.valid) {
      next.phone = phoneCheck.error || "Enter a valid Ghana phone number.";
    }

    if (altPhone.trim()) {
      const altCheck = validateGhanaPhone(altPhone);
      if (!altCheck.valid) {
        next.altPhone = "Alternative phone must be a valid Ghana number.";
      }
    }

    if (!townArea.trim()) {
      next.townArea = "Enter your town or area (e.g. East Legon, Adum).";
    }

    if (!landmark.trim()) {
      next.landmark = "Enter your street name or closest landmark.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError("");
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          phone: phone.trim(),
          alt_phone: altPhone.trim() || undefined,
          region,
          town_area: townArea.trim(),
          landmark: landmark.trim(),
          notes: notes.trim() || undefined,
          payment_method: paymentMethod,
          items: items.map((item) => ({
            jerseyId: item.jerseyId,
            size: item.size,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Unable to place your order.");
      }

      setConfirmedOrder(data.order);
      onOrderSuccess(data.order);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleCloseAll() {
    setConfirmedOrder(null);
    setSubmitError("");
    setErrors({});
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
    >
      <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-zinc-800 bg-zinc-950 shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              {confirmedOrder ? "Order Confirmed!" : "Delivery & Checkout"}
            </h2>
            <p className="text-xs text-zinc-400">
              {confirmedOrder
                ? `Order #${confirmedOrder.order_number} saved`
                : "Fast doorstep delivery across Ghana"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseAll}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-amber-400 hover:text-white"
            aria-label="Close checkout"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {confirmedOrder ? (
            /* ==================== CONFIRMATION PAGE ==================== */
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/35 p-4 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                <h3 className="mt-2 font-display text-3xl font-bold text-white">
                  Thank you, {confirmedOrder.customer_name}!
                </h3>
                <p className="mt-1 text-sm text-emerald-200">
                  Your order{" "}
                  <span className="font-bold text-amber-300">
                    {confirmedOrder.order_number}
                  </span>{" "}
                  has been saved in our system.
                </p>
              </div>

              {/* Order Summary */}
              <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Order Summary
                </h4>
                <div className="divide-y divide-zinc-800">
                  {confirmedOrder.items.map((item, idx) => (
                    <div
                      key={`${item.jerseyId}-${item.size}-${idx}`}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {item.jerseyName}
                        </p>
                        <p className="text-xs text-zinc-400">
                          Size {item.size} × {item.quantity}
                        </p>
                      </div>
                      <p className="font-bold text-amber-400">
                        {formatCedis(item.lineTotal)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t border-zinc-700 pt-3">
                  <span className="font-bold text-white">Total</span>
                  <span className="text-xl font-extrabold text-amber-400">
                    {formatCedis(confirmedOrder.total)}
                  </span>
                </div>
              </div>

              {/* Delivery Details */}
              <div className="space-y-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-300">
                <p>
                  <span className="text-zinc-400">Phone:</span>{" "}
                  {confirmedOrder.phone}
                  {confirmedOrder.alt_phone
                    ? ` / ${confirmedOrder.alt_phone}`
                    : ""}
                </p>
                <p>
                  <span className="text-zinc-400">Address:</span>{" "}
                  {confirmedOrder.town_area}, {confirmedOrder.region} (
                  {confirmedOrder.landmark})
                </p>
                <p>
                  <span className="text-zinc-400">Payment:</span>{" "}
                  <span className="font-semibold text-amber-300">
                    {confirmedOrder.payment_method}
                  </span>
                </p>
                {confirmedOrder.notes && (
                  <p>
                    <span className="text-zinc-400">Rider Notes:</span>{" "}
                    {confirmedOrder.notes}
                  </p>
                )}
              </div>

              {/* Send Order on WhatsApp CTA */}
              <a
                href={buildWhatsAppOrderUrl(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-600 px-5 text-base font-extrabold text-white shadow-lg shadow-emerald-950/60 transition hover:bg-emerald-500 active:scale-[0.99]"
              >
                <MessageCircle className="h-5 w-5 fill-current" />
                <span>Send order on WhatsApp ({STORE_PHONE_DISPLAY})</span>
              </a>

              <button
                type="button"
                onClick={handleCloseAll}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 text-sm font-bold text-zinc-200 hover:border-amber-400 hover:text-white"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            /* ==================== CHECKOUT FORM ==================== */
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Compact Cart Total Strip */}
              <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                <span className="text-sm font-medium text-amber-100">
                  {items.reduce((s, i) => s + i.quantity, 0)} item(s) in order
                </span>
                <span className="text-lg font-extrabold text-amber-400">
                  {formatCedis(grandTotal)}
                </span>
              </div>

              {submitError && (
                <div className="rounded-xl border border-red-500/50 bg-red-950/60 p-3 text-sm font-medium text-red-200">
                  {submitError}
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Kwame Mensah"
                  className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.customerName}
                  </p>
                )}
              </div>

              {/* Phone & Alt Phone */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-300">
                    <Phone className="h-3.5 w-3.5 text-amber-400" />
                    Phone Number <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="024 123 4567"
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-400">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Alternative Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={altPhone}
                    onChange={(e) => setAltPhone(e.target.value)}
                    placeholder="050 987 6543"
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                  {errors.altPhone && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.altPhone}
                    </p>
                  )}
                </div>
              </div>

              {/* Region & Town/Area */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-300">
                    <MapPin className="h-3.5 w-3.5 text-amber-400" />
                    Region <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {GHANA_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Town / Area <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={townArea}
                    onChange={(e) => setTownArea(e.target.value)}
                    placeholder="e.g. East Legon, Kumasi Adum"
                    className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                  {errors.townArea && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.townArea}
                    </p>
                  )}
                </div>
              </div>

              {/* Street / Landmark */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Street Name or Landmark <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Opposite Shell Filling Station, Spintex Rd"
                  className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
                {errors.landmark && (
                  <p className="mt-1 text-xs text-red-400">{errors.landmark}</p>
                )}
              </div>

              {/* Notes for Rider */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Notes for the Rider (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call when you get to the junction, deliver after 2pm..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Payment Option */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Payment Option <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`flex h-12 items-center justify-center rounded-xl border px-3 text-xs font-bold transition sm:text-sm ${
                          active
                            ? "border-amber-400 bg-amber-500/15 text-amber-300"
                            : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  Your order is saved immediately and can also be sent straight
                  to WhatsApp ({STORE_PHONE_DISPLAY}).
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-base font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Placing Order...</span>
                  </>
                ) : (
                  <span>Place Order • {formatCedis(grandTotal)}</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
