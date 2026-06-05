# Stock Watchlist Research Platform

A personal US stock research dashboard built with Next.js and Supabase-ready storage. Users can manage a watchlist, refresh ticker data, and review quotes, news, SEC filings, and provider sentiment.

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env.local
```

3. Add any available API keys. Without Supabase credentials, the app uses `.data/local-db.json`.

4. Run the app:

```bash
npm run dev
```

## Supabase

Run `supabase/schema.sql` in your Supabase SQL editor, then set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## Data Sources

- Alpha Vantage: quotes, ticker search, news, and sentiment.
- SEC EDGAR: company filings.
- Finnhub: optional social sentiment fallback.

Market data may be delayed or unavailable depending on free-tier API limits. This app is informational only and is not financial advice.
