import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createOrder, listOrders } from "@/lib/db";
import {
  PAYMENT_METHODS,
  type CreateOrderPayload,
  type PaymentMethod,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const orders = await listOrders();
    return NextResponse.json({ orders });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to fetch orders.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreateOrderPayload>;

    if (!body.customer_name || body.customer_name.trim().length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }
    if (!body.phone || !body.phone.trim()) {
      return NextResponse.json(
        { error: "Phone number is required." },
        { status: 400 }
      );
    }
    if (!body.region || !body.region.trim()) {
      return NextResponse.json(
        { error: "Please select your delivery region." },
        { status: 400 }
      );
    }
    if (!body.town_area || !body.town_area.trim()) {
      return NextResponse.json(
        { error: "Please enter your town or area." },
        { status: 400 }
      );
    }
    if (!body.landmark || !body.landmark.trim()) {
      return NextResponse.json(
        { error: "Please enter a street name or nearby landmark." },
        { status: 400 }
      );
    }
    if (
      !body.payment_method ||
      !PAYMENT_METHODS.includes(body.payment_method as PaymentMethod)
    ) {
      return NextResponse.json(
        { error: "Please choose a valid payment option." },
        { status: 400 }
      );
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const order = await createOrder({
      customer_name: body.customer_name,
      phone: body.phone,
      alt_phone: body.alt_phone,
      region: body.region,
      town_area: body.town_area,
      landmark: body.landmark,
      notes: body.notes,
      payment_method: body.payment_method as PaymentMethod,
      items: body.items,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not place order. Please review your details.",
      },
      { status: 400 }
    );
  }
}
