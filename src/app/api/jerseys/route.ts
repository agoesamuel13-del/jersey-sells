import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createJersey, listJerseys } from "@/lib/db";
import { CATEGORIES, type Category, type StockMap } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const jerseys = await listJerseys();
    return NextResponse.json({ jerseys });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load jerseys.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      price?: number;
      category?: Category;
      description?: string;
      images?: string[];
      stock?: Partial<StockMap>;
      is_sold_out?: boolean;
    };

    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        { error: "Jersey name is required." },
        { status: 400 }
      );
    }

    const price = Number(body.price);
    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: "Price must be greater than 0 GH₵." },
        { status: 400 }
      );
    }

    if (!body.category || !CATEGORIES.includes(body.category)) {
      return NextResponse.json(
        { error: "Please choose a valid category." },
        { status: 400 }
      );
    }

    const jersey = await createJersey({
      name: body.name,
      price,
      category: body.category,
      description: body.description || "",
      images: Array.isArray(body.images) ? body.images : [],
      stock: body.stock || {},
      is_sold_out: body.is_sold_out,
    });

    return NextResponse.json({ jersey }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create jersey.",
      },
      { status: 400 }
    );
  }
}
