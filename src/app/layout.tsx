import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Teko } from "next/font/google";
import { FloatingContactButtons } from "@/components/FloatingContactButtons";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const teko = Teko({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-teko",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BabaJerseys | Authentic Football Jerseys Delivered Across Ghana",
    template: "%s | BabaJerseys Ghana",
  },
  description:
    "Shop authentic club, national team, retro, and kids football jerseys in Ghana. Fast nationwide delivery, Pay on Delivery & Mobile Money. Call or WhatsApp 0538977753.",
  keywords: [
    "football jerseys Ghana",
    "BabaJerseys",
    "buy jerseys Accra",
    "Black Stars jersey",
    "retro football shirts Ghana",
    "Premier League jerseys Ghana",
  ],
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: siteUrl,
    siteName: "BabaJerseys",
    title: "BabaJerseys — Authentic Jerseys. Delivered to Your Door.",
    description:
      "Shop Clubs, National Teams, Retro & Kids jerseys in Ghana cedis (GH₵). Pay on Delivery or Mobile Money.",
  },
  twitter: {
    card: "summary_large_image",
    title: "BabaJerseys — Authentic Jerseys. Delivered to Your Door.",
    description:
      "Authentic football jerseys in Ghana. Order online or via WhatsApp 0538977753.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${teko.variable}`}>
      <body className="min-h-screen bg-[#09090b] text-zinc-100 antialiased selection:bg-amber-500 selection:text-black">
        {children}
        <FloatingContactButtons />
      </body>
    </html>
  );
}
