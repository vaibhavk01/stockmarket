create table if not exists watchlist_items (
  ticker text primary key,
  company_name text,
  exchange text,
  cik text,
  added_at timestamptz not null default now()
);

create table if not exists stock_snapshots (
  ticker text primary key references watchlist_items(ticker) on delete cascade,
  price numeric,
  change numeric,
  change_percent text,
  volume bigint,
  currency text,
  market_time timestamptz,
  provider text not null,
  fetched_at timestamptz not null default now()
);

create table if not exists news_items (
  id text primary key,
  ticker text not null references watchlist_items(ticker) on delete cascade,
  title text not null,
  source text,
  url text not null,
  summary text,
  published_at timestamptz,
  sentiment_label text,
  sentiment_score numeric,
  relevance_score numeric,
  provider text not null,
  fetched_at timestamptz not null default now()
);

create index if not exists news_items_ticker_published_idx on news_items(ticker, published_at desc);

create table if not exists filings (
  id text primary key,
  ticker text not null references watchlist_items(ticker) on delete cascade,
  cik text,
  accession_number text not null,
  form_type text not null,
  filing_date date,
  report_date date,
  sec_url text not null,
  provider text not null default 'sec',
  fetched_at timestamptz not null default now()
);

create index if not exists filings_ticker_date_idx on filings(ticker, filing_date desc);

create table if not exists social_sentiment_snapshots (
  ticker text references watchlist_items(ticker) on delete cascade,
  provider text not null,
  source text not null,
  company_name text,
  found boolean not null default false,
  buzz_score numeric,
  trend text,
  mentions integer,
  sentiment_score numeric,
  bullish_pct numeric,
  bearish_pct numeric,
  positive_count integer,
  negative_count integer,
  neutral_count integer,
  total_upvotes integer,
  unique_posts integer,
  unique_tweets integer,
  trade_count integer,
  market_count integer,
  current_market_count integer,
  unique_traders integer,
  total_liquidity numeric,
  subreddit_count integer,
  period_days integer,
  daily_trend jsonb not null default '[]'::jsonb,
  top_subreddits jsonb not null default '[]'::jsonb,
  top_mentions jsonb not null default '[]'::jsonb,
  explanation text,
  explanation_generated_at timestamptz,
  fetched_at timestamptz not null default now(),
  primary key (ticker, source)
);

create table if not exists sync_runs (
  id uuid primary key default gen_random_uuid(),
  ticker text,
  provider text not null,
  status text not null check (status in ('success', 'error', 'skipped')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  error_summary text
);
