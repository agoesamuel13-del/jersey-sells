"use client";

import { MessageCircle, Phone } from "lucide-react";
import {
  buildWhatsAppChatUrl,
  STORE_PHONE_DISPLAY,
  STORE_PHONE_TEL,
} from "@/lib/ghana";

/**
 * Floating "Call Us" and "WhatsApp" buttons visible on every page.
 */
export function FloatingContactButtons() {
  return (
    <div
      className="fixed bottom-4 right-4 z-40 flex flex-col gap-2.5 sm:bottom-6 sm:right-6"
      aria-label="Quick contact buttons"
    >
      <a
        href={STORE_PHONE_TEL}
        className="group flex items-center gap-2 rounded-full border border-amber-400/50 bg-zinc-950/90 px-4 py-3 text-sm font-semibold text-amber-300 shadow-lg shadow-black/60 backdrop-blur-md transition hover:scale-105 hover:border-amber-400 hover:bg-amber-500 hover:text-zinc-950 active:scale-95"
        aria-label={`Call BabaJerseys on ${STORE_PHONE_DISPLAY}`}
      >
        <Phone className="h-4 w-4 shrink-0" />
        <span>Call Us</span>
      </a>

      <a
        href={buildWhatsAppChatUrl()}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/70 transition hover:scale-105 hover:bg-emerald-500 active:scale-95"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="h-4 w-4 shrink-0 fill-current" />
        <span>WhatsApp</span>
      </a>
    </div>
  );
}
