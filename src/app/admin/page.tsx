import type { Metadata } from "next";
import { AdminClient } from "@/components/AdminClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Admin Panel",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  const storageMode = isSupabaseConfigured() ? "supabase" : "local-json";

  return (
    <AdminClient
      initialAuthenticated={authenticated}
      storageMode={storageMode}
    />
  );
}
