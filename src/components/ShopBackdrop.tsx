"use client";

/**
 * Renders the BabaJerseys boutique interior shop wall backdrop:
 * hanging jerseys on racks, wooden shelves, warm shop spotlights,
 * and a dark translucent overlay so text and cards stay crisp and readable.
 */
export function ShopBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b0806]"
      aria-hidden="true"
    >
      <img
        src="/images/shop-backdrop.svg"
        alt=""
        className="h-full w-full object-cover object-top opacity-75 sm:opacity-85"
      />
      {/* Warm golden shop spotlight vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 45% at 50% 12%, rgba(245, 158, 11, 0.18) 0%, rgba(11, 8, 6, 0.55) 60%, rgba(9, 9, 11, 0.92) 100%)",
        }}
      />
      {/* Readability overlay for lower catalog sections */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-[#09090b]/70 to-[#09090b]/95" />
    </div>
  );
}
