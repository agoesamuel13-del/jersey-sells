import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteJersey, updateJersey } from "@/lib/db";
import { CATEGORIES, type Category, type StockMap } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<{
      name: string;
      price: number;
      category: Category;
      description: string;
      images: string[];
      stock: StockMap;
      is_sold_out: boolean;
    }>;

    if (body.name !== undefined && !body.name.trim()) {
      return NextResponse.json(
        { error: "Jersey name cannot be empty." },
        { status: 400 }
      );
    }

    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json(
          { error: "Price must be greater than 0 GH₵." },
          { status: 400 }
        );
      }
    }

    if (body.category !== undefined && !CATEGORIES.includes(body.category)) {
      return NextResponse.json(
        { error: "Invalid category." },
        { status: 400 }
      );
    }

    const updated = await updateJersey(id, body);
    if (!updated) {
      return NextResponse.json({ error: "Jersey not found." }, { status: 404 });
    }

    return NextResponse.json({ jersey: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to update jersey.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const removed = await deleteJersey(id);
    if (!removed) {
      return NextResponse.json({ error: "Jersey not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to delete jersey.",
      },
      { status: 500 }
    );
  }
}
