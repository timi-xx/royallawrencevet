import { NextResponse } from "next/server";
import { validateDeliveryStatusUpdate } from "@/lib/orders/admin-orders";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const { id } = await context.params;
  const orderId = id?.trim();
  if (!orderId || !UUID_PATTERN.test(orderId)) {
    return NextResponse.json(
      { error: "Invalid order ID.", code: "INVALID_ORDER_ID" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "Staff admin is not configured in this environment.",
        code: "AUTH_UNAVAILABLE",
      },
      { status: 503 }
    );
  }

  // Verify the signed-in user session against Supabase Auth (never service_role).
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user || authData.user.is_anonymous === true) {
    return NextResponse.json(
      {
        error: "Your session has expired or is invalid. Please sign in again.",
        code: "INVALID_AUTH_SESSION",
      },
      { status: 401 }
    );
  }

  // Verify staff_admin role using the existing boolean DB helper (never reads profiles).
  const { data: isStaff, error: roleError } = await supabase.rpc(
    "is_staff_admin"
  );
  if (roleError || isStaff !== true) {
    return NextResponse.json(
      {
        error: "You do not have permission to update order delivery statuses.",
        code: "FORBIDDEN",
      },
      { status: 403 }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON.", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const validation = validateDeliveryStatusUpdate(payload);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.message, code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  // Updates strictly `delivery_status` on already-paid orders under staff RLS.
  // Payment status and all order/contact/amount columns remain locked by DB grants & triggers.
  const { data: updated, error: updateError } = await supabase
    .from("orders")
    .update({ delivery_status: validation.deliveryStatus })
    .eq("id", orderId)
    .eq("payment_status", "paid")
    .select("id, public_order_id, payment_status, delivery_status")
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      {
        error: "Unable to update delivery status right now.",
        code: "ORDER_UPDATE_FAILED",
      },
      { status: 502 }
    );
  }

  if (!updated) {
    return NextResponse.json(
      {
        error: "Paid order not found.",
        code: "ORDER_NOT_FOUND",
      },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      id: updated.id,
      publicOrderId: updated.public_order_id,
      paymentStatus: updated.payment_status,
      deliveryStatus: updated.delivery_status,
    },
    { status: 200 }
  );
}
