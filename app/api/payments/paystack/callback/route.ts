import { NextResponse } from "next/server";
import { verifyAndFinalizeOrderPayment } from "@/lib/server/payment-verification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function buildStatusRedirectUrl(
  requestUrl: string,
  status: "paid" | "pending" | "failed" | "error",
  publicOrderId?: string
): URL {
  const target = new URL("/checkout/status", requestUrl);
  target.searchParams.set("status", status);
  if (publicOrderId) {
    target.searchParams.set("order", publicOrderId);
  }
  return target;
}

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const reference =
    url.searchParams.get("reference") ?? url.searchParams.get("trxref");

  try {
    // Never mark an order paid from redirect query parameters alone — verify server-side.
    const result = await verifyAndFinalizeOrderPayment(reference);
    const mappedStatus =
      result.status === "paid" || result.status === "already_paid"
        ? "paid"
        : result.status;

    return NextResponse.redirect(
      buildStatusRedirectUrl(request.url, mappedStatus, result.publicOrderId),
      { status: 303 }
    );
  } catch {
    return NextResponse.redirect(
      buildStatusRedirectUrl(request.url, "error"),
      { status: 303 }
    );
  }
}
