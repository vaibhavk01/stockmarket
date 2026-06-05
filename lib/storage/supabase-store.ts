import { createClient } from "@supabase/supabase-js";
import { config } from "@/lib/config";
import type { Filing, NewsItem, SocialSentimentSnapshot, StockSnapshot, SyncRun, WatchlistItem } from "@/lib/types";

function client() {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    throw new Error("Supabase is not configured.");
  }
  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false }
  });
}

const toWatchlistRow = (item: WatchlistItem) => ({
  ticker: item.ticker,
  company_name: item.companyName,
  exchange: item.exchange,
  cik: item.cik,
  added_at: item.addedAt
});

const fromWatchlistRow = (row: any): WatchlistItem => ({
  ticker: row.ticker,
  companyName: row.company_name,
  exchange: row.exchange,
  cik: row.cik,
  addedAt: row.added_at
});

const toSnapshotRow = (item: StockSnapshot) => ({
  ticker: item.ticker,
  price: item.price,
  change: item.change,
  change_percent: item.changePercent,
  volume: item.volume,
  currency: item.currency,
  market_time: item.marketTime,
  provider: item.provider,
  fetched_at: item.fetchedAt
});

const fromSnapshotRow = (row: any): StockSnapshot => ({
  ticker: row.ticker,
  price: row.price,
  change: row.change,
  changePercent: row.change_percent,
  volume: row.volume,
  currency: row.currency,
  marketTime: row.market_time,
  provider: row.provider,
  fetchedAt: row.fetched_at
});

const toNewsRow = (item: NewsItem) => ({
  id: item.id,
  ticker: item.ticker,
  title: item.title,
  source: item.source,
  url: item.url,
  summary: item.summary,
  published_at: item.publishedAt,
  sentiment_label: item.sentimentLabel,
  sentiment_score: item.sentimentScore,
  relevance_score: item.relevanceScore,
  provider: item.provider,
  fetched_at: item.fetchedAt
});

const fromNewsRow = (row: any): NewsItem => ({
  id: row.id,
  ticker: row.ticker,
  title: row.title,
  source: row.source,
  url: row.url,
  summary: row.summary,
  publishedAt: row.published_at,
  sentimentLabel: row.sentiment_label,
  sentimentScore: row.sentiment_score,
  relevanceScore: row.relevance_score,
  provider: row.provider,
  fetchedAt: row.fetched_at
});

const toFilingRow = (item: Filing) => ({
  id: item.id,
  ticker: item.ticker,
  cik: item.cik,
  accession_number: item.accessionNumber,
  form_type: item.formType,
  filing_date: item.filingDate,
  report_date: item.reportDate,
  sec_url: item.secUrl,
  provider: item.provider,
  fetched_at: item.fetchedAt
});

const fromFilingRow = (row: any): Filing => ({
  id: row.id,
  ticker: row.ticker,
  cik: row.cik,
  accessionNumber: row.accession_number,
  formType: row.form_type,
  filingDate: row.filing_date,
  reportDate: row.report_date,
  secUrl: row.sec_url,
  provider: row.provider,
  fetchedAt: row.fetched_at
});

const toSocialSentimentRow = (item: SocialSentimentSnapshot) => ({
  ticker: item.ticker,
  provider: item.provider,
  source: item.source,
  company_name: item.companyName,
  found: item.found,
  buzz_score: item.buzzScore,
  trend: item.trend,
  mentions: item.mentions,
  sentiment_score: item.sentimentScore,
  bullish_pct: item.bullishPct,
  bearish_pct: item.bearishPct,
  positive_count: item.positiveCount,
  negative_count: item.negativeCount,
  neutral_count: item.neutralCount,
  total_upvotes: item.totalUpvotes,
  unique_posts: item.uniquePosts,
  unique_tweets: item.uniqueTweets,
  trade_count: item.tradeCount,
  market_count: item.marketCount,
  current_market_count: item.currentMarketCount,
  unique_traders: item.uniqueTraders,
  total_liquidity: item.totalLiquidity,
  subreddit_count: item.subredditCount,
  period_days: item.periodDays,
  daily_trend: item.dailyTrend,
  top_subreddits: item.topSubreddits,
  top_mentions: item.topMentions,
  explanation: item.explanation,
  explanation_generated_at: item.explanationGeneratedAt,
  fetched_at: item.fetchedAt
});

const fromSocialSentimentRow = (row: any): SocialSentimentSnapshot => ({
  ticker: row.ticker,
  provider: row.provider,
  source: row.source,
  companyName: row.company_name,
  found: row.found,
  buzzScore: row.buzz_score,
  trend: row.trend,
  mentions: row.mentions,
  sentimentScore: row.sentiment_score,
  bullishPct: row.bullish_pct,
  bearishPct: row.bearish_pct,
  positiveCount: row.positive_count,
  negativeCount: row.negative_count,
  neutralCount: row.neutral_count,
  totalUpvotes: row.total_upvotes,
  uniquePosts: row.unique_posts,
  uniqueTweets: row.unique_tweets,
  tradeCount: row.trade_count,
  marketCount: row.market_count,
  currentMarketCount: row.current_market_count,
  uniqueTraders: row.unique_traders,
  totalLiquidity: row.total_liquidity,
  subredditCount: row.subreddit_count,
  periodDays: row.period_days,
  dailyTrend: row.daily_trend || [],
  topSubreddits: row.top_subreddits || [],
  topMentions: row.top_mentions || [],
  explanation: row.explanation,
  explanationGeneratedAt: row.explanation_generated_at,
  fetchedAt: row.fetched_at
});

export const supabaseStore = {
  async listWatchlist() {
    const { data, error } = await client().from("watchlist_items").select("*").order("ticker");
    if (error) throw error;
    return (data || []).map(fromWatchlistRow);
  },

  async getWatchlistItem(ticker: string) {
    const { data, error } = await client().from("watchlist_items").select("*").eq("ticker", ticker).maybeSingle();
    if (error) throw error;
    return data ? fromWatchlistRow(data) : null;
  },

  async upsertWatchlistItem(item: WatchlistItem) {
    const { data, error } = await client().from("watchlist_items").upsert(toWatchlistRow(item)).select().single();
    if (error) throw error;
    return fromWatchlistRow(data);
  },

  async deleteWatchlistItem(ticker: string) {
    const { error } = await client().from("watchlist_items").delete().eq("ticker", ticker);
    if (error) throw error;
  },

  async getSnapshot(ticker: string) {
    const { data, error } = await client().from("stock_snapshots").select("*").eq("ticker", ticker).maybeSingle();
    if (error) throw error;
    return data ? fromSnapshotRow(data) : null;
  },

  async upsertSnapshot(snapshot: StockSnapshot) {
    const { error } = await client().from("stock_snapshots").upsert(toSnapshotRow(snapshot));
    if (error) throw error;
  },

  async listNews(ticker: string) {
    const { data, error } = await client()
      .from("news_items")
      .select("*")
      .eq("ticker", ticker)
      .order("published_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data || []).map(fromNewsRow);
  },

  async upsertNews(items: NewsItem[]) {
    if (!items.length) return;
    const { error } = await client().from("news_items").upsert(items.map(toNewsRow));
    if (error) throw error;
  },

  async listFilings(ticker: string) {
    const { data, error } = await client()
      .from("filings")
      .select("*")
      .eq("ticker", ticker)
      .order("filing_date", { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data || []).map(fromFilingRow);
  },

  async upsertFilings(items: Filing[]) {
    if (!items.length) return;
    const { error } = await client().from("filings").upsert(items.map(toFilingRow));
    if (error) throw error;
  },

  async getSocialSentiment(ticker: string) {
    const { data, error } = await client()
      .from("social_sentiment_snapshots")
      .select("*")
      .eq("ticker", ticker)
      .eq("source", "Reddit")
      .maybeSingle();
    if (error) throw error;
    return data ? fromSocialSentimentRow(data) : null;
  },

  async listSocialSentiments(ticker: string) {
    const { data, error } = await client()
      .from("social_sentiment_snapshots")
      .select("*")
      .eq("ticker", ticker)
      .order("source");
    if (error) throw error;
    return (data || []).map(fromSocialSentimentRow);
  },

  async upsertSocialSentiment(snapshot: SocialSentimentSnapshot) {
    const { error } = await client()
      .from("social_sentiment_snapshots")
      .upsert(toSocialSentimentRow(snapshot), { onConflict: "ticker,source" });
    if (error) throw error;
  },

  async listSyncRuns(ticker?: string) {
    let query = client().from("sync_runs").select("*").order("started_at", { ascending: false }).limit(25);
    if (ticker) query = query.eq("ticker", ticker);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((row: any): SyncRun => ({
      ticker: row.ticker,
      provider: row.provider,
      status: row.status,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      errorSummary: row.error_summary
    }));
  },

  async addSyncRun(run: SyncRun) {
    const { error } = await client().from("sync_runs").insert({
      ticker: run.ticker,
      provider: run.provider,
      status: run.status,
      started_at: run.startedAt,
      finished_at: run.finishedAt,
      error_summary: run.errorSummary
    });
    if (error) throw error;
  }
};
