import { config } from "@/lib/config";
import type { NewsItem } from "@/lib/types";
import { nowIso, numberOrNull, stableId } from "@/lib/utils";

type FinnhubSentimentPayload = {
  reddit?: Array<{ atTime: string; mention: number; positiveScore: number; negativeScore: number; score: number }>;
  twitter?: Array<{ atTime: string; mention: number; positiveScore: number; negativeScore: number; score: number }>;
};

type FinnhubCompanyNewsItem = {
  category?: string;
  datetime?: number;
  headline?: string;
  id?: number;
  image?: string;
  related?: string;
  source?: string;
  summary?: string;
  url?: string;
};

type FinnhubNewsSentimentPayload = {
  buzz?: {
    articlesInLastWeek?: number;
    buzz?: number;
    weeklyAverage?: number;
  };
  companyNewsScore?: number;
  sectorAverageBullishPercent?: number;
  sectorAverageNewsScore?: number;
  sentiment?: {
    bearishPercent?: number;
    bullishPercent?: number;
  };
  symbol?: string;
};

function finnhubHeaders() {
  const headers: Record<string, string> = {};
  if (config.finnhubSecret) {
    headers["X-Finnhub-Secret"] = config.finnhubSecret;
  }
  return headers;
}

export function parseFinnhubSocialSentiment(ticker: string, payload: FinnhubSentimentPayload): NewsItem[] {
  const latestReddit = payload.reddit?.[0];
  const latestTwitter = payload.twitter?.[0];

  return [
    latestReddit && {
      id: stableId(ticker, "reddit", latestReddit.atTime),
      ticker,
      title: `Reddit sentiment mentions: ${latestReddit.mention}`,
      source: "Reddit",
      url: `https://finnhub.io/docs/api/social-sentiment`,
      summary: `Positive ${latestReddit.positiveScore}, negative ${latestReddit.negativeScore}.`,
      publishedAt: latestReddit.atTime,
      sentimentLabel: latestReddit.score >= 0 ? "Bullish" : "Bearish",
      sentimentScore: numberOrNull(latestReddit.score),
      relevanceScore: null,
      provider: "finnhub",
      fetchedAt: nowIso()
    },
    latestTwitter && {
      id: stableId(ticker, "twitter", latestTwitter.atTime),
      ticker,
      title: `Twitter/X sentiment mentions: ${latestTwitter.mention}`,
      source: "Twitter/X",
      url: `https://finnhub.io/docs/api/social-sentiment`,
      summary: `Positive ${latestTwitter.positiveScore}, negative ${latestTwitter.negativeScore}.`,
      publishedAt: latestTwitter.atTime,
      sentimentLabel: latestTwitter.score >= 0 ? "Bullish" : "Bearish",
      sentimentScore: numberOrNull(latestTwitter.score),
      relevanceScore: null,
      provider: "finnhub",
      fetchedAt: nowIso()
    }
  ].filter(Boolean) as NewsItem[];
}

export function parseFinnhubCompanyNews(ticker: string, payload: FinnhubCompanyNewsItem[]): NewsItem[] {
  return payload
    .filter((item) => item.headline && item.url)
    .slice(0, 30)
    .map((item) => ({
      id: stableId(ticker, "finnhub-company-news", item.id, item.url),
      ticker,
      title: item.headline || "Untitled Finnhub news",
      source: item.source || "Finnhub",
      url: item.url || "https://finnhub.io/docs/api/company-news",
      summary: item.summary || null,
      publishedAt: item.datetime ? new Date(item.datetime * 1000).toISOString() : null,
      sentimentLabel: null,
      sentimentScore: null,
      relevanceScore: item.related?.split(",").includes(ticker) ? 1 : null,
      provider: "finnhub",
      fetchedAt: nowIso()
    }));
}

export function parseFinnhubNewsSentiment(ticker: string, payload: FinnhubNewsSentimentPayload): NewsItem[] {
  const bullishPercent = payload.sentiment?.bullishPercent;
  const bearishPercent = payload.sentiment?.bearishPercent;
  const score = payload.companyNewsScore ?? null;

  if (score === null && bullishPercent === undefined && bearishPercent === undefined && !payload.buzz) {
    return [];
  }

  const bullishLabel =
    bullishPercent === undefined
      ? "Unrated"
      : bullishPercent >= 0.6
        ? "Bullish"
        : bearishPercent !== undefined && bearishPercent >= 0.6
          ? "Bearish"
          : "Neutral";

  const summaryParts = [
    payload.buzz?.articlesInLastWeek !== undefined
      ? `${payload.buzz.articlesInLastWeek} articles in the last week`
      : null,
    payload.buzz?.weeklyAverage !== undefined ? `weekly average ${payload.buzz.weeklyAverage}` : null,
    bullishPercent !== undefined ? `${Math.round(bullishPercent * 100)}% bullish` : null,
    bearishPercent !== undefined ? `${Math.round(bearishPercent * 100)}% bearish` : null,
    payload.sectorAverageNewsScore !== undefined ? `sector news score ${payload.sectorAverageNewsScore}` : null
  ].filter(Boolean);

  return [
    {
      id: stableId(ticker, "finnhub-news-sentiment", nowIso().slice(0, 10)),
      ticker,
      title: `Finnhub news sentiment for ${ticker}`,
      source: "Finnhub",
      url: "https://finnhub.io/docs/api/news-sentiment",
      summary: summaryParts.join(". ") || null,
      publishedAt: nowIso(),
      sentimentLabel: bullishLabel,
      sentimentScore: score,
      relevanceScore: payload.buzz?.buzz ?? null,
      provider: "finnhub",
      fetchedAt: nowIso()
    }
  ];
}

export async function getSocialSentiment(ticker: string) {
  if (!config.finnhubApiKey) return [];
  const url = new URL("https://finnhub.io/api/v1/stock/social-sentiment");
  url.searchParams.set("symbol", ticker);
  url.searchParams.set("token", config.finnhubApiKey);

  const response = await fetch(url, { headers: finnhubHeaders(), next: { revalidate: 0 } });
  if (!response.ok) throw new Error(`Finnhub returned ${response.status}.`);

  return parseFinnhubSocialSentiment(ticker, await response.json());
}

export async function getNewsSentiment(ticker: string) {
  if (!config.finnhubApiKey) return [];
  const url = new URL("https://finnhub.io/api/v1/news-sentiment");
  url.searchParams.set("symbol", ticker);
  url.searchParams.set("token", config.finnhubApiKey);

  const response = await fetch(url, { headers: finnhubHeaders(), next: { revalidate: 0 } });
  if (!response.ok) throw new Error(`Finnhub news sentiment returned ${response.status}.`);

  return parseFinnhubNewsSentiment(ticker, await response.json());
}

export async function getCompanyNews(ticker: string) {
  if (!config.finnhubApiKey) return [];
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000);
  const url = new URL("https://finnhub.io/api/v1/company-news");
  url.searchParams.set("symbol", ticker);
  url.searchParams.set("from", from.toISOString().slice(0, 10));
  url.searchParams.set("to", to.toISOString().slice(0, 10));
  url.searchParams.set("token", config.finnhubApiKey);

  const response = await fetch(url, { headers: finnhubHeaders(), next: { revalidate: 0 } });
  if (!response.ok) throw new Error(`Finnhub company news returned ${response.status}.`);

  return parseFinnhubCompanyNews(ticker, await response.json());
}
