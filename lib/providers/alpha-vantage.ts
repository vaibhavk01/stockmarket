import { config } from "@/lib/config";
import type { NewsItem, StockSnapshot, TickerSearchResult } from "@/lib/types";
import { nowIso, numberOrNull, stableId } from "@/lib/utils";

const BASE_URL = "https://www.alphavantage.co/query";

type AlphaSearchMatch = {
  "1. symbol": string;
  "2. name": string;
  "4. region": string;
  "8. currency": string;
  "9. matchScore": string;
};

type AlphaNewsFeedItem = {
  title: string;
  url: string;
  time_published: string;
  authors?: string[];
  summary?: string;
  source?: string;
  overall_sentiment_score?: number;
  overall_sentiment_label?: string;
  ticker_sentiment?: Array<{
    ticker: string;
    relevance_score?: string;
    ticker_sentiment_score?: string;
    ticker_sentiment_label?: string;
  }>;
};

function alphaDateToIso(value?: string) {
  if (!value || value.length < 8) return null;
  const year = value.slice(0, 4);
  const month = value.slice(4, 6);
  const day = value.slice(6, 8);
  const hour = value.slice(9, 11) || "00";
  const minute = value.slice(11, 13) || "00";
  return new Date(`${year}-${month}-${day}T${hour}:${minute}:00Z`).toISOString();
}

async function requestAlpha(params: Record<string, string>) {
  if (!config.alphaVantageApiKey) {
    throw new Error("Alpha Vantage API key is not configured.");
  }

  const url = new URL(BASE_URL);
  Object.entries({ ...params, apikey: config.alphaVantageApiKey }).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetch(url, { next: { revalidate: 0 } });
  if (!response.ok) throw new Error(`Alpha Vantage returned ${response.status}.`);

  const payload = await response.json();
  if (payload.Note || payload.Information) {
    throw new Error(payload.Note || payload.Information);
  }
  return payload;
}

export function parseAlphaTickerSearch(payload: { bestMatches?: AlphaSearchMatch[] }): TickerSearchResult[] {
  return (payload.bestMatches || [])
    .filter((match) => match["4. region"] === "United States")
    .slice(0, 10)
    .map((match) => ({
      ticker: match["1. symbol"],
      companyName: match["2. name"],
      exchange: match["8. currency"] === "USD" ? "US" : match["8. currency"],
      source: "alpha-vantage"
    }));
}

export function parseAlphaQuote(ticker: string, payload: Record<string, Record<string, string>>): StockSnapshot | null {
  const quote = payload["Global Quote"];
  if (!quote || !quote["05. price"]) return null;

  return {
    ticker,
    price: numberOrNull(quote["05. price"]),
    change: numberOrNull(quote["09. change"]),
    changePercent: quote["10. change percent"] || null,
    volume: numberOrNull(quote["06. volume"]),
    currency: "USD",
    marketTime: quote["07. latest trading day"] ? new Date(`${quote["07. latest trading day"]}T21:00:00Z`).toISOString() : null,
    provider: "alpha-vantage",
    fetchedAt: nowIso()
  };
}

export function parseAlphaNews(ticker: string, payload: { feed?: AlphaNewsFeedItem[] }): NewsItem[] {
  return (payload.feed || []).slice(0, 30).map((item) => {
    const tickerSentiment = item.ticker_sentiment?.find((entry) => entry.ticker.toUpperCase() === ticker.toUpperCase());
    return {
      id: stableId(ticker, item.url, item.time_published),
      ticker,
      title: item.title,
      source: item.source || null,
      url: item.url,
      summary: item.summary || null,
      publishedAt: alphaDateToIso(item.time_published),
      sentimentLabel: tickerSentiment?.ticker_sentiment_label || item.overall_sentiment_label || null,
      sentimentScore: numberOrNull(tickerSentiment?.ticker_sentiment_score ?? item.overall_sentiment_score),
      relevanceScore: numberOrNull(tickerSentiment?.relevance_score),
      provider: "alpha-vantage",
      fetchedAt: nowIso()
    };
  });
}

export async function searchTickers(query: string) {
  const payload = await requestAlpha({ function: "SYMBOL_SEARCH", keywords: query });
  return parseAlphaTickerSearch(payload);
}

export async function getQuote(ticker: string) {
  const payload = await requestAlpha({ function: "GLOBAL_QUOTE", symbol: ticker });
  return parseAlphaQuote(ticker, payload);
}

export async function getNews(ticker: string) {
  const payload = await requestAlpha({ function: "NEWS_SENTIMENT", tickers: ticker, sort: "LATEST", limit: "30" });
  return parseAlphaNews(ticker, payload);
}
