import { NextResponse } from "next/server";
import { getStockOverview, refreshTicker } from "@/lib/refresh";
import { normalizeTicker } from "@/lib/utils";

type RouteContext = {
  params: Promise<{ ticker: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { ticker } = await context.params;
  const normalizedTicker = normalizeTicker(ticker);
  const overview = await getStockOverview(normalizedTicker);

  if (overview.stale) {
    refreshTicker(normalizedTicker).catch((error) => {
      console.error(`Background refresh failed for ${normalizedTicker}`, error);
    });
  }

  return NextResponse.json(overview);
}
