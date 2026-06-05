export type WatchlistItem = {
  ticker: string;
  companyName?: string | null;
  exchange?: string | null;
  cik?: string | null;
  addedAt: string;
};

export type TickerSearchResult = {
  ticker: string;
  companyName: string;
  exchange?: string | null;
  source: string;
};

export type StockSnapshot = {
  ticker: string;
  price?: number | null;
  change?: number | null;
  changePercent?: string | null;
  volume?: number | null;
  currency?: string | null;
  marketTime?: string | null;
  provider: string;
  fetchedAt: string;
};

export type NewsItem = {
  id: string;
  ticker: string;
  title: string;
  source?: string | null;
  url: string;
  summary?: string | null;
  publishedAt?: string | null;
  sentimentLabel?: string | null;
  sentimentScore?: number | null;
  relevanceScore?: number | null;
  provider: string;
  fetchedAt: string;
};

export type Filing = {
  id: string;
  ticker: string;
  cik?: string | null;
  accessionNumber: string;
  formType: string;
  filingDate?: string | null;
  reportDate?: string | null;
  secUrl: string;
  provider: string;
  fetchedAt: string;
};

export type SocialSentimentTrendPoint = {
  date: string;
  mentions?: number | null;
  sentimentScore?: number | null;
  buzzScore?: number | null;
};

export type SocialSentimentSubreddit = {
  subreddit: string;
  mentions?: number | null;
  sentimentScore?: number | null;
  buzzScore?: number | null;
};

export type SocialSentimentMention = {
  textSnippet: string;
  sentimentScore?: number | null;
  sentimentLabel?: string | null;
  upvotes?: number | null;
  subreddit?: string | null;
  createdAt?: string | null;
};

export type SocialSentimentSnapshot = {
  ticker: string;
  provider: string;
  source: string;
  companyName?: string | null;
  found: boolean;
  buzzScore?: number | null;
  trend?: "rising" | "falling" | "stable" | string | null;
  mentions?: number | null;
  sentimentScore?: number | null;
  bullishPct?: number | null;
  bearishPct?: number | null;
  positiveCount?: number | null;
  negativeCount?: number | null;
  neutralCount?: number | null;
  totalUpvotes?: number | null;
  uniquePosts?: number | null;
  subredditCount?: number | null;
  uniqueTweets?: number | null;
  tradeCount?: number | null;
  marketCount?: number | null;
  currentMarketCount?: number | null;
  uniqueTraders?: number | null;
  totalLiquidity?: number | null;
  periodDays?: number | null;
  dailyTrend: SocialSentimentTrendPoint[];
  topSubreddits: SocialSentimentSubreddit[];
  topMentions: SocialSentimentMention[];
  explanation?: string | null;
  explanationGeneratedAt?: string | null;
  fetchedAt: string;
};

export type SyncRun = {
  ticker?: string | null;
  provider: string;
  status: "success" | "error" | "skipped";
  startedAt: string;
  finishedAt?: string | null;
  errorSummary?: string | null;
};

export type StockOverview = {
  watchlistItem?: WatchlistItem | null;
  snapshot?: StockSnapshot | null;
  news: NewsItem[];
  filings: Filing[];
  socialSentiment?: SocialSentimentSnapshot | null;
  socialSentiments?: SocialSentimentSnapshot[];
  syncRuns: SyncRun[];
  stale: boolean;
};
