import { NextResponse } from "next/server";
import {
  CheckoutError,
  getSupabaseServerConfig,
} from "@/lib/server/checkout-config";
import { fetchActiveCatalogueVariants } from "@/lib/server/supabase-rest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const supabaseConfig = getSupabaseServerConfig();
    const variants = await fetchActiveCatalogueVariants(supabaseConfig);

    return NextResponse.json(
      { variants },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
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
        error: "Unable to load products right now.",
        code: "CATALOGUE_LOOKUP_FAILED",
      },
      { status: 500 }
    );
  }
}
