import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/db";

export async function GET() {
  return NextResponse.json({
    ok: true,
    storageMode: isSupabaseConfigured() ? "supabase" : "local-json",
  });
}
