import { promises as fs } from "fs";
import path from "path";
import type { Filing, NewsItem, SocialSentimentSnapshot, StockSnapshot, SyncRun, WatchlistItem } from "@/lib/types";

type LocalDb = {
  watchlistItems: WatchlistItem[];
  stockSnapshots: StockSnapshot[];
  newsItems: NewsItem[];
  filings: Filing[];
  socialSentimentSnapshots: SocialSentimentSnapshot[];
  syncRuns: SyncRun[];
};

const dbPath = path.join(process.cwd(), ".data", "local-db.json");

function createEmptyDb(): LocalDb {
  return {
    watchlistItems: [],
    stockSnapshots: [],
    newsItems: [],
    filings: [],
    socialSentimentSnapshots: [],
    syncRuns: []
  };
}

async function readDb(): Promise<LocalDb> {
  try {
    const raw = await fs.readFile(dbPath, "utf8");
    return { ...createEmptyDb(), ...JSON.parse(raw) };
  } catch {
    return createEmptyDb();
  }
}

async function writeDb(db: LocalDb) {
  await fs.mkdir(path.dirname(dbPath), { recursive: true });
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2));
}

export const localStore = {
  async listWatchlist() {
    return (await readDb()).watchlistItems.sort((a, b) => a.ticker.localeCompare(b.ticker));
  },

  async getWatchlistItem(ticker: string) {
    return (await readDb()).watchlistItems.find((item) => item.ticker === ticker) || null;
  },

  async upsertWatchlistItem(item: WatchlistItem) {
    const db = await readDb();
    db.watchlistItems = [item, ...db.watchlistItems.filter((existing) => existing.ticker !== item.ticker)];
    await writeDb(db);
    return item;
  },

  async deleteWatchlistItem(ticker: string) {
    const db = await readDb();
    db.watchlistItems = db.watchlistItems.filter((item) => item.ticker !== ticker);
    db.stockSnapshots = db.stockSnapshots.filter((item) => item.ticker !== ticker);
    db.newsItems = db.newsItems.filter((item) => item.ticker !== ticker);
    db.filings = db.filings.filter((item) => item.ticker !== ticker);
    db.socialSentimentSnapshots = db.socialSentimentSnapshots.filter((item) => item.ticker !== ticker);
    await writeDb(db);
  },

  async getSnapshot(ticker: string) {
    return (await readDb()).stockSnapshots.find((item) => item.ticker === ticker) || null;
  },

  async upsertSnapshot(snapshot: StockSnapshot) {
    const db = await readDb();
    db.stockSnapshots = [snapshot, ...db.stockSnapshots.filter((item) => item.ticker !== snapshot.ticker)];
    await writeDb(db);
  },

  async listNews(ticker: string) {
    return (await readDb()).newsItems
      .filter((item) => item.ticker === ticker)
      .sort((a, b) => new Date(b.publishedAt || b.fetchedAt).getTime() - new Date(a.publishedAt || a.fetchedAt).getTime());
  },

  async upsertNews(items: NewsItem[]) {
    if (!items.length) return;
    const db = await readDb();
    const ids = new Set(items.map((item) => item.id));
    db.newsItems = [...items, ...db.newsItems.filter((item) => !ids.has(item.id))].slice(0, 500);
    await writeDb(db);
  },

  async listFilings(ticker: string) {
    return (await readDb()).filings
      .filter((item) => item.ticker === ticker)
      .sort((a, b) => new Date(b.filingDate || b.fetchedAt).getTime() - new Date(a.filingDate || a.fetchedAt).getTime());
  },

  async upsertFilings(items: Filing[]) {
    if (!items.length) return;
    const db = await readDb();
    const ids = new Set(items.map((item) => item.id));
    db.filings = [...items, ...db.filings.filter((item) => !ids.has(item.id))].slice(0, 500);
    await writeDb(db);
  },

  async getSocialSentiment(ticker: string) {
    return (
      (await readDb()).socialSentimentSnapshots.find((item) => item.ticker === ticker && item.source === "Reddit") ||
      (await readDb()).socialSentimentSnapshots.find((item) => item.ticker === ticker) ||
      null
    );
  },

  async listSocialSentiments(ticker: string) {
    return (await readDb()).socialSentimentSnapshots
      .filter((item) => item.ticker === ticker)
      .sort((a, b) => a.source.localeCompare(b.source));
  },

  async upsertSocialSentiment(snapshot: SocialSentimentSnapshot) {
    const db = await readDb();
    db.socialSentimentSnapshots = [
      snapshot,
      ...db.socialSentimentSnapshots.filter((item) => item.ticker !== snapshot.ticker || item.source !== snapshot.source)
    ];
    await writeDb(db);
  },

  async listSyncRuns(ticker?: string) {
    return (await readDb()).syncRuns
      .filter((item) => !ticker || item.ticker === ticker)
      .slice(-25)
      .reverse();
  },

  async addSyncRun(run: SyncRun) {
    const db = await readDb();
    db.syncRuns = [...db.syncRuns, run].slice(-200);
    await writeDb(db);
  }
};
