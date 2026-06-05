"use client";

import {
  Activity,
  FileText,
  MessageSquare,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Filing, NewsItem, SocialSentimentSnapshot, StockOverview, TickerSearchResult, WatchlistItem } from "@/lib/types";

type DashboardProps = {
  initialTicker?: string;
};

type LoadState = "idle" | "loading" | "error";

function formatDate(value?: string | null) {
  if (!value) return "No timestamp";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: value.includes("T") ? "numeric" : undefined,
    minute: value.includes("T") ? "2-digit" : undefined
  }).format(new Date(value));
}

function sentimentClass(score?: number | null) {
  if (score === null || score === undefined) return "muted";
  if (score > 0.1) return "positive";
  if (score < -0.1) return "negative";
  return "neutral";
}

function formatNumber(value?: number | null) {
  return value === null || value === undefined ? "Unavailable" : value.toLocaleString();
}

function formatScore(value?: number | null) {
  return value === null || value === undefined ? "Unavailable" : value.toFixed(2);
}

function divergenceSignal(social?: SocialSentimentSnapshot | null, priceChange?: number | null) {
  if (!social) return { label: "No social data", className: "neutral", detail: "Refresh this ticker to fetch Reddit sentiment." };

  const sentiment = social.sentimentScore ?? 0;
  const bullishGap = (social.bullishPct ?? 0) - (social.bearishPct ?? 0);
  const bearishGap = (social.bearishPct ?? 0) - (social.bullishPct ?? 0);
  const change = priceChange ?? 0;

  if ((sentiment > 0.15 || bullishGap >= 20) && change < 0) {
    return {
      label: "Bullish divergence",
      className: "positive",
      detail: "Reddit mood is constructive while the latest price move is negative."
    };
  }

  if ((sentiment < -0.15 || bearishGap >= 20) && change > 0) {
    return {
      label: "Bearish divergence",
      className: "negative",
      detail: "Reddit mood is cautious while the latest price move is positive."
    };
  }

  if ((social.buzzScore ?? 0) >= 70 && social.trend === "rising") {
    return {
      label: "Attention spike",
      className: "attention",
      detail: "Reddit buzz is elevated and rising versus the recent baseline."
    };
  }

  return {
    label: "No major divergence",
    className: "neutral",
    detail: "Reddit sentiment and the latest price move are not strongly dislocated."
  };
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty-state">
      <p>{title}</p>
      <span>{body}</span>
    </div>
  );
}

function NewsList({ items }: { items: NewsItem[] }) {
  if (!items.length) {
    return <EmptyState title="No news cached yet" body="Add API keys or refresh after selecting a ticker." />;
  }

  return (
    <div className="feed-list">
      {items.map((item) => (
        <a className="feed-item" href={item.url} target="_blank" rel="noreferrer" key={item.id}>
          <div>
            <div className="feed-title">{item.title}</div>
            <div className="feed-meta">
              {item.source || item.provider} · {formatDate(item.publishedAt || item.fetchedAt)}
            </div>
            {item.summary ? <p>{item.summary}</p> : null}
          </div>
          <span className={`sentiment ${sentimentClass(item.sentimentScore)}`}>
            {item.sentimentLabel || "Unrated"}
          </span>
        </a>
      ))}
    </div>
  );
}

function FilingList({ items }: { items: Filing[] }) {
  if (!items.length) {
    return <EmptyState title="No filings cached yet" body="SEC data will appear here after a successful refresh." />;
  }

  return (
    <div className="filing-grid">
      {items.map((item) => (
        <a className="filing-item" href={item.secUrl} target="_blank" rel="noreferrer" key={item.id}>
          <strong>{item.formType}</strong>
          <span>{item.filingDate || "No filing date"}</span>
          <small>{item.accessionNumber}</small>
        </a>
      ))}
    </div>
  );
}

function SocialSentimentPanel({ social }: { social?: SocialSentimentSnapshot | null }) {
  if (!social) {
    return <EmptyState title="No social sentiment cached yet" body="Refresh this ticker to pull Adanos signals." />;
  }

  return (
    <div className="reddit-panel">
      <div className="reddit-metrics">
        <div>
          <span>Buzz</span>
          <strong>{formatScore(social.buzzScore)}</strong>
        </div>
        <div>
          <span>Trend</span>
          <strong>{social.trend || "Unavailable"}</strong>
        </div>
        <div>
          <span>{social.source === "Polymarket" ? "Trades" : "Mentions"}</span>
          <strong>{formatNumber(social.source === "Polymarket" ? social.tradeCount : social.mentions)}</strong>
        </div>
        <div>
          <span>{social.source === "Polymarket" ? "Markets" : social.source === "X" ? "Posts" : "Subreddits"}</span>
          <strong>
            {formatNumber(
              social.source === "Polymarket"
                ? social.marketCount
                : social.source === "X"
                  ? social.uniqueTweets
                  : social.subredditCount
            )}
          </strong>
        </div>
      </div>

      <div className="sentiment-bars" aria-label="Bullish bearish sentiment ratio">
        <div>
          <span>Bullish {social.bullishPct ?? 0}%</span>
          <span>Bearish {social.bearishPct ?? 0}%</span>
        </div>
        <div className="bar-track">
          <span className="bar-positive" style={{ width: `${Math.max(0, Math.min(100, social.bullishPct || 0))}%` }} />
          <span className="bar-negative" style={{ width: `${Math.max(0, Math.min(100, social.bearishPct || 0))}%` }} />
        </div>
      </div>

      {social.explanation ? <p className="explanation">{social.explanation}</p> : null}

      <div className="reddit-columns">
        <div>
          <h3>{social.source === "X" ? "Top Authors" : social.source === "Polymarket" ? "Market Stats" : "Top Subreddits"}</h3>
          <div className="mini-list">
            {social.source === "Polymarket" ? (
              <>
                <div className="mini-row">
                  <span>Unique traders</span>
                  <strong>{formatNumber(social.uniqueTraders)}</strong>
                  <small>accounts</small>
                </div>
                <div className="mini-row">
                  <span>Current markets</span>
                  <strong>{formatNumber(social.currentMarketCount)}</strong>
                  <small>active</small>
                </div>
                <div className="mini-row">
                  <span>Total liquidity</span>
                  <strong>{social.totalLiquidity ? `$${Math.round(social.totalLiquidity).toLocaleString()}` : "Unavailable"}</strong>
                  <small>USD</small>
                </div>
              </>
            ) : social.topSubreddits.length ? (
              social.topSubreddits.slice(0, 5).map((item) => (
                <div className="mini-row" key={item.subreddit}>
                  <span>{item.subreddit}</span>
                  <strong>{formatNumber(item.mentions)}</strong>
                  <small>{formatScore(item.sentimentScore)}</small>
                </div>
              ))
            ) : (
              <span className="hint">No subreddit breakdown returned.</span>
            )}
          </div>
        </div>

        <div>
          <h3>{social.source === "Polymarket" ? "Top Markets" : "Top Mentions"}</h3>
          <div className="mention-list">
            {social.topMentions.length ? (
              social.topMentions.slice(0, 3).map((item, index) => (
                <div className="mention-item" key={`${item.subreddit}-${item.createdAt}-${index}`}>
                  <p>{item.textSnippet}</p>
                  <small>
                    {item.subreddit || social.source} · {item.sentimentLabel || "unrated"} · {formatNumber(item.upvotes)}{" "}
                    {social.source === "Polymarket" ? "trades" : social.source === "X" ? "likes" : "upvotes"}
                  </small>
                </div>
              ))
            ) : (
              <span className="hint">No mention snippets returned.</span>
            )}
          </div>
        </div>
      </div>

      <small className="source-note">
        Source: Adanos {social.source} sentiment · fetched {formatDate(social.fetchedAt)}
      </small>
    </div>
  );
}

export function Dashboard({ initialTicker }: DashboardProps) {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [activeTicker, setActiveTicker] = useState(initialTicker || "");
  const [overview, setOverview] = useState<StockOverview | null>(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TickerSearchResult[]>([]);
  const [watchlistState, setWatchlistState] = useState<LoadState>("loading");
  const [overviewState, setOverviewState] = useState<LoadState>("idle");
  const [searchState, setSearchState] = useState<LoadState>("idle");
  const [message, setMessage] = useState<string | null>(null);

  const activeItem = useMemo(
    () => watchlist.find((item) => item.ticker === activeTicker) || overview?.watchlistItem,
    [activeTicker, overview?.watchlistItem, watchlist]
  );

  async function loadWatchlist() {
    setWatchlistState("loading");
    try {
      const response = await fetch("/api/watchlist");
      const payload = await response.json();
      setWatchlist(payload.items || []);
      if (!activeTicker && payload.items?.[0]?.ticker) setActiveTicker(payload.items[0].ticker);
      setWatchlistState("idle");
    } catch {
      setWatchlistState("error");
    }
  }

  async function loadOverview(ticker: string) {
    if (!ticker) return;
    setOverviewState("loading");
    try {
      const response = await fetch(`/api/stocks/${ticker}/overview`);
      setOverview(await response.json());
      setOverviewState("idle");
    } catch {
      setOverviewState("error");
    }
  }

  async function refreshActiveTicker() {
    if (!activeTicker) return;
    setMessage(`Refreshing ${activeTicker}...`);
    try {
      const response = await fetch(`/api/stocks/${activeTicker}/refresh`, { method: "POST" });
      setOverview(await response.json());
      setMessage(`Refresh complete for ${activeTicker}.`);
      await loadWatchlist();
    } catch {
      setMessage(`Refresh failed for ${activeTicker}. Check provider keys, quota, or network access.`);
    }
  }

  async function addTicker(result: TickerSearchResult) {
    setMessage(`Adding ${result.ticker}...`);
    const response = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result)
    });

    if (!response.ok) {
      setMessage("Could not add ticker.");
      return;
    }

    await loadWatchlist();
    setActiveTicker(result.ticker);
    setQuery("");
    setSearchResults([]);
    setMessage(`${result.ticker} added. Initial data refresh is running.`);
  }

  async function removeTicker(ticker: string) {
    await fetch(`/api/watchlist/${ticker}`, { method: "DELETE" });
    const nextWatchlist = watchlist.filter((item) => item.ticker !== ticker);
    setWatchlist(nextWatchlist);
    if (activeTicker === ticker) {
      setActiveTicker(nextWatchlist[0]?.ticker || "");
      setOverview(null);
    }
  }

  useEffect(() => {
    loadWatchlist();
  }, []);

  useEffect(() => {
    if (activeTicker) loadOverview(activeTicker);
  }, [activeTicker]);

  useEffect(() => {
    const handle = window.setTimeout(async () => {
      if (query.trim().length < 1) {
        setSearchResults([]);
        return;
      }
      setSearchState("loading");
      try {
        const response = await fetch(`/api/tickers/search?q=${encodeURIComponent(query)}`);
        const payload = await response.json();
        setSearchResults(payload.results || []);
        setSearchState("idle");
      } catch {
        setSearchState("error");
      }
    }, 250);

    return () => window.clearTimeout(handle);
  }, [query]);

  const snapshot = overview?.snapshot;
  const change = snapshot?.change || 0;
  const isPositive = change >= 0;
  const divergence = divergenceSignal(overview?.socialSentiment, snapshot?.change);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <span>Stock Platform</span>
          <strong>Research Watchlist</strong>
        </div>

        <label className="search-box">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tickers"
            aria-label="Search tickers"
          />
        </label>

        {query ? (
          <div className="search-results">
            {searchState === "loading" ? <span className="hint">Searching...</span> : null}
            {searchState === "error" ? <span className="hint">Search unavailable.</span> : null}
            {searchResults.map((result) => (
              <button type="button" onClick={() => addTicker(result)} key={`${result.source}-${result.ticker}`}>
                <span>
                  <strong>{result.ticker}</strong>
                  <small>{result.companyName}</small>
                </span>
                <Plus size={16} />
              </button>
            ))}
          </div>
        ) : null}

        <div className="watchlist-header">
          <span>Watchlist</span>
          <small>{watchlist.length} tickers</small>
        </div>

        <div className="watchlist">
          {watchlistState === "loading" ? <span className="hint">Loading watchlist...</span> : null}
          {watchlistState === "error" ? <span className="hint">Watchlist unavailable.</span> : null}
          {watchlist.length === 0 && watchlistState === "idle" ? (
            <EmptyState title="No tickers yet" body="Search for AAPL, MSFT, TSLA, or another US symbol." />
          ) : null}
          {watchlist.map((item) => (
            <button
              type="button"
              className={item.ticker === activeTicker ? "watchlist-item active" : "watchlist-item"}
              onClick={() => setActiveTicker(item.ticker)}
              key={item.ticker}
            >
              <span>
                <strong>{item.ticker}</strong>
                <small>{item.companyName || "US equity"}</small>
              </span>
              <Trash2
                size={16}
                onClick={(event) => {
                  event.stopPropagation();
                  removeTicker(item.ticker);
                }}
              />
            </button>
          ))}
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <span className="eyebrow">US equities intelligence</span>
            <h1>{activeTicker || "Select a ticker"}</h1>
            <p>{activeItem?.companyName || "Build a watchlist to monitor news, filings, and sentiment."}</p>
          </div>
          <button type="button" className="primary-button" onClick={refreshActiveTicker} disabled={!activeTicker}>
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        {message ? <div className="status-banner">{message}</div> : null}

        {!activeTicker ? (
          <div className="welcome-panel">
            <Activity size={30} />
            <h2>Start with a ticker search</h2>
            <p>Add stocks to your watchlist to cache research data and source-linked updates.</p>
          </div>
        ) : (
          <>
            <section className="metrics-grid">
              <div className="metric-card">
                <span>Latest price</span>
                <strong>{snapshot?.price ? `$${snapshot.price.toFixed(2)}` : "Unavailable"}</strong>
                <small>{snapshot?.provider || "No quote provider response yet"}</small>
              </div>
              <div className="metric-card">
                <span>Change</span>
                <strong className={isPositive ? "positive-text" : "negative-text"}>
                  {snapshot?.change !== undefined && snapshot?.change !== null ? (
                    <>
                      {isPositive ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
                      {snapshot.change.toFixed(2)} {snapshot.changePercent}
                    </>
                  ) : (
                    "Unavailable"
                  )}
                </strong>
                <small>{snapshot?.marketTime ? `Market time ${formatDate(snapshot.marketTime)}` : "Delayed/free-tier data"}</small>
              </div>
              <div className="metric-card">
                <span>Volume</span>
                <strong>{snapshot?.volume ? snapshot.volume.toLocaleString() : "Unavailable"}</strong>
                <small>Fetched {formatDate(snapshot?.fetchedAt)}</small>
              </div>
              <div className={`metric-card divergence-card ${divergence.className}`}>
                <span>Sentiment Divergence</span>
                <strong>{divergence.label}</strong>
                <small>{divergence.detail}</small>
              </div>
            </section>

            {overviewState === "loading" ? <div className="status-banner">Loading cached data...</div> : null}
            {overviewState === "error" ? <div className="status-banner error">Could not load this ticker.</div> : null}

            <section className="content-grid">
              <div className="panel large-panel">
                <div className="panel-heading">
                  <Newspaper size={19} />
                  <h2>News & Sentiment</h2>
                </div>
                <NewsList items={overview?.news || []} />
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <FileText size={19} />
                  <h2>SEC Filings</h2>
                </div>
                <FilingList items={overview?.filings || []} />
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <MessageSquare size={19} />
                <h2>Social Sentiment</h2>
              </div>
              <div className="social-source-grid">
                {(overview?.socialSentiments?.length ? overview.socialSentiments : [overview?.socialSentiment || null]).map(
                  (social, index) => (
                    <div className="social-source-panel" key={social ? `${social.source}-${social.fetchedAt}` : index}>
                      {social ? <h3>{social.source}</h3> : null}
                      <SocialSentimentPanel social={social} />
                    </div>
                  )
                )}
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <Activity size={19} />
                <h2>Sync Status</h2>
              </div>
              <div className="sync-list">
                {(overview?.syncRuns || []).length === 0 ? (
                  <EmptyState title="No sync runs yet" body="Refresh this ticker to record provider status." />
                ) : (
                  overview?.syncRuns.map((run, index) => (
                    <div className="sync-row" key={`${run.provider}-${run.startedAt}-${index}`}>
                      <span>{run.provider}</span>
                      <strong className={run.status}>{run.status}</strong>
                      <small>{formatDate(run.finishedAt || run.startedAt)}</small>
                      {run.errorSummary ? <em>{run.errorSummary}</em> : null}
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        <footer>
          Informational dashboard only. This is not financial advice. Confirm market data, filings, and sentiment with source
          links before making decisions.
        </footer>
      </section>
    </main>
  );
}
