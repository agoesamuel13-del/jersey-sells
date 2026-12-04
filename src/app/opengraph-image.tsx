import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "BabaJerseys — Authentic Jerseys. Delivered to your door.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at top, #45270c 0%, #17120e 45%, #09090b 100%)",
          border: "8px solid #f59e0b",
          padding: "48px",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "10px",
            marginBottom: "24px",
          }}
        >
          <div style={{ width: 42, height: 10, background: "#dc2626", borderRadius: 4 }} />
          <div style={{ width: 42, height: 10, background: "#facc15", borderRadius: 4 }} />
          <div style={{ width: 42, height: 10, background: "#16a34a", borderRadius: 4 }} />
        </div>
        <div
          style={{
            fontSize: 96,
            fontWeight: 900,
            letterSpacing: "4px",
            color: "#fbbf24",
            marginBottom: "14px",
          }}
        >
          BabaJerseys
        </div>
        <div
          style={{
            fontSize: 34,
            color: "#f4f4f5",
            marginBottom: "30px",
          }}
        >
          Authentic jerseys. Delivered to your door.
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            background: "rgba(24,24,27,0.85)",
            border: "2px solid #22c55e",
            borderRadius: "999px",
            padding: "14px 32px",
            fontSize: 26,
            color: "#86efac",
          }}
        >
          Ghana Delivery • GH₵ Pricing • WhatsApp: 0538977753
        </div>
      </div>
    ),
    { ...size }
  );
}
