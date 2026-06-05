import { config } from "@/lib/config";
import type { SocialSentimentSnapshot } from "@/lib/types";
import { normalizeTicker, nowIso, numberOrNull } from "@/lib/utils";

const BASE_URL = "https://api.adanos.org/reddit/stocks/v1";
const SOURCE_BASE_URLS = {
  Reddit: "https://api.adanos.org/reddit/stocks/v1",
  X: "https://api.adanos.org/x/stocks/v1",
  Polymarket: "https://api.adanos.org/polymarket/stocks/v1"
} as const;

type AdanosSource = keyof typeof SOURCE_BASE_URLS;

type AdanosTrendPoint = {
  date?: string;
  mentions?: number;
  sentiment_score?: number;
  buzz_score?: number;
};

type AdanosSubreddit = {
  subreddit?: string;
  author?: string;
  mentions?: number;
  sentiment_score?: number;
  buzz_score?: number;
  count?: number;
};

type AdanosMention = {
  text_snippet?: string;
  question?: string;
  sentiment_score?: number;
  sentiment_label?: string;
  upvotes?: number;
  likes?: number;
  retweets?: number;
  views?: number;
  trade_count?: number;
  liquidity?: number;
  yes_price?: number;
  no_price?: number;
  subreddit?: string;
  author?: string;
  created_utc?: string;
  created_at?: string;
  end_date?: string;
};

type AdanosStockPayload = {
  ticker?: string;
  company_name?: string | null;
  found?: boolean;
  buzz_score?: number;
  trend?: string;
  mentions?: number;
  sentiment_score?: number;
  bullish_pct?: number;
  bearish_pct?: number;
  positive_count?: number;
  negative_count?: number;
  neutral_count?: number;
  total_upvotes?: number;
  unique_posts?: number;
  unique_tweets?: number;
  trade_count?: number;
  market_count?: number;
  current_market_count?: number;
  unique_traders?: number;
  total_liquidity?: number;
  subreddit_count?: number;
  period_days?: number;
  daily_trend?: AdanosTrendPoint[];
  top_subreddits?: AdanosSubreddit[];
  top_authors?: AdanosSubreddit[];
  top_mentions?: AdanosMention[];
  top_tweets?: AdanosMention[];
};

type AdanosExplanationPayload = {
  ticker?: string;
  company_name?: string | null;
  explanation?: string;
  cached?: boolean;
  generated_at?: string;
  model?: string | null;
};

function headers() {
  if (!config.adanosApiKey) {
    throw new Error("Adanos API key is not configured.");
  }
  return { "X-API-Key": config.adanosApiKey };
}

async function requestAdanos(source: AdanosSource, path: string) {
  const response = await fetch(`${SOURCE_BASE_URLS[source]}${path}`, { headers: headers(), next: { revalidate: 0 } });
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Adanos returned ${response.status}.`);
  }
  return response.json();
}

export function parseAdanosStockSentiment(
  tickerInput: string,
  payload: AdanosStockPayload | null,
  explanation?: AdanosExplanationPayload | null,
  source: AdanosSource = "Reddit"
): SocialSentimentSnapshot {
  const ticker = normalizeTicker(payload?.ticker || tickerInput);
  const fetchedAt = nowIso();

  return {
    ticker,
    provider: "adanos",
    source,
    companyName: payload?.company_name || explanation?.company_name || null,
    found: payload?.found ?? Boolean(payload),
    buzzScore: numberOrNull(payload?.buzz_score),
    trend: payload?.trend || null,
    mentions: numberOrNull(payload?.mentions),
    sentimentScore: numberOrNull(payload?.sentiment_score),
    bullishPct: numberOrNull(payload?.bullish_pct),
    bearishPct: numberOrNull(payload?.bearish_pct),
    positiveCount: numberOrNull(payload?.positive_count),
    negativeCount: numberOrNull(payload?.negative_count),
    neutralCount: numberOrNull(payload?.neutral_count),
    totalUpvotes: numberOrNull(payload?.total_upvotes),
    uniquePosts: numberOrNull(payload?.unique_posts),
    uniqueTweets: numberOrNull(payload?.unique_tweets),
    tradeCount: numberOrNull(payload?.trade_count),
    marketCount: numberOrNull(payload?.market_count),
    currentMarketCount: numberOrNull(payload?.current_market_count),
    uniqueTraders: numberOrNull(payload?.unique_traders),
    totalLiquidity: numberOrNull(payload?.total_liquidity),
    subredditCount: numberOrNull(payload?.subreddit_count),
    periodDays: numberOrNull(payload?.period_days),
    dailyTrend: (payload?.daily_trend || []).map((point) => ({
      date: point.date || "",
      mentions: numberOrNull(point.mentions),
      sentimentScore: numberOrNull(point.sentiment_score),
      buzzScore: numberOrNull(point.buzz_score)
    })),
    topSubreddits: (payload?.top_subreddits || payload?.top_authors || [])
      .filter((item) => item.subreddit || item.author)
      .map((item) => ({
        subreddit: item.subreddit || (item.author ? `@${item.author}` : ""),
        mentions: numberOrNull(item.mentions ?? item.count),
        sentimentScore: numberOrNull(item.sentiment_score),
        buzzScore: numberOrNull(item.buzz_score)
      })),
    topMentions: (payload?.top_mentions || payload?.top_tweets || [])
      .filter((item) => item.text_snippet || item.question)
      .map((item) => ({
        textSnippet: item.text_snippet || item.question || "",
        sentimentScore: numberOrNull(item.sentiment_score),
        sentimentLabel: item.sentiment_label || null,
        upvotes: numberOrNull(item.upvotes ?? item.likes ?? item.trade_count),
        subreddit: item.subreddit || item.author || source,
        createdAt: item.created_utc || item.created_at || item.end_date || null
      })),
    explanation: explanation?.explanation || null,
    explanationGeneratedAt: explanation?.generated_at || null,
    fetchedAt
  };
}

export async function getRedditSentiment(tickerInput: string) {
  return getSourceSentiment(tickerInput, "Reddit");
}

export async function getXSentiment(tickerInput: string) {
  return getSourceSentiment(tickerInput, "X");
}

export async function getPolymarketSentiment(tickerInput: string) {
  return getSourceSentiment(tickerInput, "Polymarket");
}

async function getSourceSentiment(tickerInput: string, source: AdanosSource) {
  const ticker = normalizeTicker(tickerInput);
  if (!ticker) throw new Error("Ticker is required for Adanos sentiment.");

  const stockPayload = (await requestAdanos(source, `/stock/${encodeURIComponent(ticker)}`)) as AdanosStockPayload | null;
  let explanation: AdanosExplanationPayload | null = null;

  try {
    explanation = (await requestAdanos(source, `/stock/${encodeURIComponent(ticker)}/explain`)) as AdanosExplanationPayload | null;
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("503")) throw error;
  }

  return parseAdanosStockSentiment(ticker, stockPayload, explanation, source);
}
