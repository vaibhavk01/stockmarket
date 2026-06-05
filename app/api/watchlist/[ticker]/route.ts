import { NextResponse } from "next/server";
import { store } from "@/lib/storage";
import { normalizeTicker } from "@/lib/utils";

type RouteContext = {
  params: Promise<{ ticker: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const { ticker } = await context.params;
  const normalizedTicker = normalizeTicker(ticker);
  await store.deleteWatchlistItem(normalizedTicker);
  return NextResponse.json({ ok: true });
}
