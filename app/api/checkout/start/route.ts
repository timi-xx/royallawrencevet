import { NextResponse } from "next/server";
import { CheckoutError } from "@/lib/server/checkout-config";
import { startCheckout } from "@/lib/server/checkout-service";
import { resolveCookieSessionCustomerId } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Request body must be valid JSON.",
        code: "INVALID_JSON",
      },
      { status: 400 }
    );
  }

  try {
    const result = await startCheckout(payload, undefined, {
      authorizationHeader: request.headers.get("authorization"),
      resolveCookieCustomerId: resolveCookieSessionCustomerId,
    });
    return NextResponse.json(
      {
        authorizationUrl: result.authorizationUrl,
        reference: result.reference,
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
        error: "Unable to start checkout right now.",
        code: "CHECKOUT_START_FAILED",
      },
      { status: 500 }
    );
  }
}
