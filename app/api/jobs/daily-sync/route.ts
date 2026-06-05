import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { refreshTicker } from "@/lib/refresh";
import { store } from "@/lib/storage";

export async function POST(request: Request) {
  if (config.cronSecret) {
    const authorization = request.headers.get("authorization");
    if (authorization !== `Bearer ${config.cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
  }

  const items = await store.listWatchlist();
  const results = [];

  for (const item of items) {
    try {
      await refreshTicker(item.ticker);
      results.push({ ticker: item.ticker, status: "success" });
    } catch (error) {
      results.push({
        ticker: item.ticker,
        status: "error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  }

  return NextResponse.json({ results });
}
