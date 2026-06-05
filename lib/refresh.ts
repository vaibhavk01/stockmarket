import { providers } from "@/lib/providers";
import { store } from "@/lib/storage";
import type { TickerSearchResult, WatchlistItem } from "@/lib/types";
import { isOlderThan, normalizeTicker, nowIso } from "@/lib/utils";

export async function addTickerToWatchlist(result: TickerSearchResult) {
  const ticker = normalizeTicker(result.ticker);
  const existing = await store.getWatchlistItem(ticker);
  const item: WatchlistItem = {
    ticker,
    companyName: result.companyName,
    exchange: result.exchange,
    cik: existing?.cik || null,
    addedAt: existing?.addedAt || nowIso()
  };
  return store.upsertWatchlistItem(item);
}

async function recordRun(ticker: string, provider: string, status: "success" | "error" | "skipped", startedAt: string, error?: unknown) {
  await store.addSyncRun({
    ticker,
    provider,
    status,
    startedAt,
    finishedAt: nowIso(),
    errorSummary: error instanceof Error ? error.message.slice(0, 500) : error ? String(error).slice(0, 500) : null
  });
}

export async function refreshTicker(tickerInput: string) {
  const ticker = normalizeTicker(tickerInput);
  const watchlistItem = await store.getWatchlistItem(ticker);
  const startedAt = nowIso();

  try {
    const snapshot = await providers.alphaVantage.getQuote(ticker);
    if (snapshot) await store.upsertSnapshot(snapshot);
    await recordRun(ticker, "alpha-vantage:quote", snapshot ? "success" : "skipped", startedAt);
  } catch (error) {
    await recordRun(ticker, "alpha-vantage:quote", "error", startedAt, error);
  }

  try {
    const news = await providers.alphaVantage.getNews(ticker);
    await store.upsertNews(news);
    await recordRun(ticker, "alpha-vantage:news", "success", startedAt);
  } catch (error) {
    await recordRun(ticker, "alpha-vantage:news", "error", startedAt, error);
  }

  try {
    const socialSentiment = await providers.adanos.getRedditSentiment(ticker);
    await store.upsertSocialSentiment(socialSentiment);
    await recordRun(ticker, "adanos:reddit-sentiment", socialSentiment.found ? "success" : "skipped", startedAt);
  } catch (error) {
    await recordRun(ticker, "adanos:reddit-sentiment", "error", startedAt, error);
  }

  try {
    const xSentiment = await providers.adanos.getXSentiment(ticker);
    await store.upsertSocialSentiment(xSentiment);
    await recordRun(ticker, "adanos:x-sentiment", xSentiment.found ? "success" : "skipped", startedAt);
  } catch (error) {
    await recordRun(ticker, "adanos:x-sentiment", "error", startedAt, error);
  }

  try {
    const polymarketSentiment = await providers.adanos.getPolymarketSentiment(ticker);
    await store.upsertSocialSentiment(polymarketSentiment);
    await recordRun(ticker, "adanos:polymarket-sentiment", polymarketSentiment.found ? "success" : "skipped", startedAt);
  } catch (error) {
    await recordRun(ticker, "adanos:polymarket-sentiment", "error", startedAt, error);
  }

  try {
    const finnhubNews = await providers.finnhub.getCompanyNews(ticker);
    await store.upsertNews(finnhubNews);
    await recordRun(ticker, "finnhub:company-news", finnhubNews.length ? "success" : "skipped", startedAt);
  } catch (error) {
    await recordRun(ticker, "finnhub:company-news", "error", startedAt, error);
  }

  try {
    const newsSentiment = await providers.finnhub.getNewsSentiment(ticker);
    await store.upsertNews(newsSentiment);
    await recordRun(ticker, "finnhub:news-sentiment-premium", newsSentiment.length ? "success" : "skipped", startedAt);
  } catch (error) {
    await recordRun(ticker, "finnhub:news-sentiment-premium", "error", startedAt, error);
  }

  try {
    const socialItems = await providers.finnhub.getSocialSentiment(ticker);
    await store.upsertNews(socialItems);
    await recordRun(ticker, "finnhub:social-premium", socialItems.length ? "success" : "skipped", startedAt);
  } catch (error) {
    await recordRun(ticker, "finnhub:social-premium", "error", startedAt, error);
  }

  try {
    const filings = await providers.sec.getFilings(ticker, watchlistItem?.cik);
    await store.upsertFilings(filings);
    if (filings[0]?.cik && watchlistItem) {
      await store.upsertWatchlistItem({ ...watchlistItem, cik: filings[0].cik });
    }
    await recordRun(ticker, "sec:filings", "success", startedAt);
  } catch (error) {
    await recordRun(ticker, "sec:filings", "error", startedAt, error);
  }

  return getStockOverview(ticker);
}

export async function getStockOverview(tickerInput: string) {
  const ticker = normalizeTicker(tickerInput);
  const [watchlistItem, snapshot, news, filings, syncRuns] = await Promise.all([
    store.getWatchlistItem(ticker),
    store.getSnapshot(ticker),
    store.listNews(ticker),
    store.listFilings(ticker),
    store.listSyncRuns(ticker)
  ]);

  const socialSentiment = await store.getSocialSentiment(ticker);
  const socialSentiments = await store.listSocialSentiments(ticker);

  return {
    watchlistItem,
    snapshot,
    news,
    filings,
    socialSentiment,
    socialSentiments,
    syncRuns,
    stale: isOlderThan(snapshot?.fetchedAt, 60 * 12)
  };
}
