import { listJerseys } from "@/lib/db";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const jerseys = await listJerseys();
  return <StorefrontClient initialJerseys={jerseys} />;
}
