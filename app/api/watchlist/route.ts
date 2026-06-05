import { NextResponse } from "next/server";
import { addTickerToWatchlist, refreshTicker } from "@/lib/refresh";
import { store } from "@/lib/storage";
import type { TickerSearchResult } from "@/lib/types";
import { normalizeTicker } from "@/lib/utils";

export async function GET() {
  return NextResponse.json({ items: await store.listWatchlist() });
}

export async function POST(request: Request) {
  const payload = (await request.json()) as Partial<TickerSearchResult>;
  const ticker = normalizeTicker(payload.ticker || "");

  if (!ticker) {
    return NextResponse.json({ error: "Ticker is required." }, { status: 400 });
  }

  const item = await addTickerToWatchlist({
    ticker,
    companyName: payload.companyName || ticker,
    exchange: payload.exchange || "US",
    source: payload.source || "manual"
  });

  refreshTicker(ticker).catch((error) => {
    console.error(`Initial refresh failed for ${ticker}`, error);
  });

  return NextResponse.json({ item }, { status: 201 });
}
