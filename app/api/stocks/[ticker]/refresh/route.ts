import { NextResponse } from "next/server";
import { refreshTicker } from "@/lib/refresh";
import { normalizeTicker } from "@/lib/utils";

type RouteContext = {
  params: Promise<{ ticker: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { ticker } = await context.params;
  const overview = await refreshTicker(normalizeTicker(ticker));
  return NextResponse.json(overview);
}
