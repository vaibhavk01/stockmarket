import * as adanos from "@/lib/providers/adanos";
import * as alphaVantage from "@/lib/providers/alpha-vantage";
import * as finnhub from "@/lib/providers/finnhub";
import * as sec from "@/lib/providers/sec";
import type { TickerSearchResult } from "@/lib/types";

const fallbackTickers: TickerSearchResult[] = [
  { ticker: "AAPL", companyName: "Apple Inc.", exchange: "NASDAQ", source: "fallback" },
  { ticker: "MSFT", companyName: "Microsoft Corporation", exchange: "NASDAQ", source: "fallback" },
  { ticker: "NVDA", companyName: "NVIDIA Corporation", exchange: "NASDAQ", source: "fallback" },
  { ticker: "AMZN", companyName: "Amazon.com, Inc.", exchange: "NASDAQ", source: "fallback" },
  { ticker: "GOOGL", companyName: "Alphabet Inc.", exchange: "NASDAQ", source: "fallback" },
  { ticker: "META", companyName: "Meta Platforms, Inc.", exchange: "NASDAQ", source: "fallback" },
  { ticker: "TSLA", companyName: "Tesla, Inc.", exchange: "NASDAQ", source: "fallback" },
  { ticker: "BRK.B", companyName: "Berkshire Hathaway Inc.", exchange: "NYSE", source: "fallback" },
  { ticker: "JPM", companyName: "JPMorgan Chase & Co.", exchange: "NYSE", source: "fallback" },
  { ticker: "V", companyName: "Visa Inc.", exchange: "NYSE", source: "fallback" }
];

export async function searchTickers(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    return await alphaVantage.searchTickers(trimmed);
  } catch {
    try {
      return await sec.searchSecTickers(trimmed);
    } catch {
      const normalized = trimmed.toUpperCase();
      return fallbackTickers.filter(
        (item) => item.ticker.includes(normalized) || item.companyName.toUpperCase().includes(normalized)
      );
    }
  }
}

export const providers = {
  adanos,
  alphaVantage,
  finnhub,
  sec
};
