import { NextResponse } from "next/server";
import { CheckoutError } from "@/lib/server/checkout-config";
import { processPaystackWebhook } from "@/lib/server/payment-verification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  // Always read the exact raw request bytes before JSON parsing so HMAC SHA-512 matches.
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-paystack-signature") ??
    request.headers.get("paystack-signature");

  try {
    const result = await processPaystackWebhook(rawBody, signature);
    return NextResponse.json(
      {
        received: true,
        status: result.status,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        {
          error: error.publicMessage,
          code: error.code,
        },
        { status: error.status }
      );
    }

    return NextResponse.json(
      {
        error: "Unable to process webhook right now.",
        code: "WEBHOOK_PROCESSING_FAILED",
      },
      { status: 500 }
    );
  }
}
