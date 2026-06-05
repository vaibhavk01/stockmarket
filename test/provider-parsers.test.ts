import { describe, expect, it } from "vitest";
import { parseAdanosStockSentiment } from "@/lib/providers/adanos";
import { parseAlphaNews, parseAlphaQuote, parseAlphaTickerSearch } from "@/lib/providers/alpha-vantage";
import { parseFinnhubCompanyNews, parseFinnhubNewsSentiment, parseFinnhubSocialSentiment } from "@/lib/providers/finnhub";
import { parseSecFilings, parseSecTickerRows } from "@/lib/providers/sec";

describe("Alpha Vantage parsers", () => {
  it("filters US ticker search results", () => {
    const results = parseAlphaTickerSearch({
      bestMatches: [
        {
          "1. symbol": "AAPL",
          "2. name": "Apple Inc",
          "4. region": "United States",
          "8. currency": "USD",
          "9. matchScore": "1.0000"
        },
        {
          "1. symbol": "SHOP.TRT",
          "2. name": "Shopify",
          "4. region": "Toronto",
          "8. currency": "CAD",
          "9. matchScore": "0.7000"
        }
      ]
    });

    expect(results).toHaveLength(1);
    expect(results[0].ticker).toBe("AAPL");
  });

  it("parses quote payloads", () => {
    const quote = parseAlphaQuote("MSFT", {
      "Global Quote": {
        "05. price": "420.12",
        "06. volume": "12345",
        "07. latest trading day": "2026-06-02",
        "09. change": "-1.20",
        "10. change percent": "-0.2850%"
      }
    });

    expect(quote?.price).toBe(420.12);
    expect(quote?.change).toBe(-1.2);
  });

  it("uses ticker sentiment when present", () => {
    const news = parseAlphaNews("TSLA", {
      feed: [
        {
          title: "Tesla files update",
          url: "https://example.com/tesla",
          time_published: "20260602T120000",
          source: "Example",
          overall_sentiment_label: "Neutral",
          ticker_sentiment: [
            {
              ticker: "TSLA",
              relevance_score: "0.88",
              ticker_sentiment_score: "0.35",
              ticker_sentiment_label: "Bullish"
            }
          ]
        }
      ]
    });

    expect(news[0].sentimentLabel).toBe("Bullish");
    expect(news[0].relevanceScore).toBe(0.88);
  });
});

describe("SEC parsers", () => {
  it("searches ticker rows", () => {
    const results = parseSecTickerRows("apple", [{ cik_str: 320193, ticker: "AAPL", title: "Apple Inc." }]);
    expect(results[0].ticker).toBe("AAPL");
  });

  it("filters common filing forms and builds archive URLs", () => {
    const filings = parseSecFilings("AAPL", {
      cik: "0000320193",
      name: "Apple Inc.",
      filings: {
        recent: {
          accessionNumber: ["0000320193-26-000001", "0000320193-26-000002"],
          form: ["10-K", "UPLOAD"],
          filingDate: ["2026-01-31", "2026-02-01"],
          reportDate: ["2025-12-31", ""],
          primaryDocument: ["aapl-20251231.htm", "skip.htm"]
        }
      }
    });

    expect(filings).toHaveLength(1);
    expect(filings[0].secUrl).toContain("/320193/000032019326000001/aapl-20251231.htm");
  });
});

describe("Finnhub parser", () => {
  it("converts social sentiment to feed items", () => {
    const items = parseFinnhubSocialSentiment("NVDA", {
      reddit: [{ atTime: "2026-06-02T10:00:00Z", mention: 10, positiveScore: 0.7, negativeScore: 0.2, score: 0.5 }],
      twitter: [{ atTime: "2026-06-02T11:00:00Z", mention: 15, positiveScore: 0.3, negativeScore: 0.6, score: -0.3 }]
    });

    expect(items).toHaveLength(2);
    expect(items[0].sentimentLabel).toBe("Bullish");
    expect(items[1].sentimentLabel).toBe("Bearish");
  });

  it("converts company news to feed items", () => {
    const items = parseFinnhubCompanyNews("AAPL", [
      {
        id: 123,
        datetime: 1780488000,
        headline: "Apple supplier update",
        source: "Example",
        summary: "A brief company news item.",
        related: "AAPL,MSFT",
        url: "https://example.com/apple"
      }
    ]);

    expect(items).toHaveLength(1);
    expect(items[0].provider).toBe("finnhub");
    expect(items[0].relevanceScore).toBe(1);
  });

  it("converts news sentiment to a feed item", () => {
    const items = parseFinnhubNewsSentiment("V", {
      buzz: { articlesInLastWeek: 20, buzz: 0.88, weeklyAverage: 22.5 },
      companyNewsScore: 0.91,
      sectorAverageNewsScore: 0.52,
      sentiment: { bearishPercent: 0, bullishPercent: 1 },
      symbol: "V"
    });

    expect(items).toHaveLength(1);
    expect(items[0].title).toContain("V");
    expect(items[0].sentimentLabel).toBe("Bullish");
    expect(items[0].sentimentScore).toBe(0.91);
  });
});

describe("Adanos parser", () => {
  it("converts stock sentiment and explanation to a snapshot", () => {
    const snapshot = parseAdanosStockSentiment(
      "TSLA",
      {
        ticker: "TSLA",
        company_name: "Tesla, Inc.",
        found: true,
        buzz_score: 87.5,
        trend: "rising",
        mentions: 342,
        sentiment_score: 0.23,
        bullish_pct: 45,
        bearish_pct: 18,
        positive_count: 154,
        negative_count: 62,
        neutral_count: 126,
        total_upvotes: 15234,
        unique_posts: 45,
        subreddit_count: 8,
        period_days: 7,
        daily_trend: [{ date: "2026-06-02", mentions: 52, sentiment_score: 0.31, buzz_score: 87.5 }],
        top_subreddits: [{ subreddit: "wallstreetbets", mentions: 89, sentiment_score: 0.31, buzz_score: 68.4 }],
        top_mentions: [
          {
            text_snippet: "TSLA looking strong after deliveries",
            sentiment_score: 0.85,
            sentiment_label: "positive",
            upvotes: 1234,
            subreddit: "wallstreetbets",
            created_utc: "2026-06-02T10:30:00Z"
          }
        ]
      },
      {
        ticker: "TSLA",
        company_name: "Tesla, Inc.",
        explanation: "Tesla is trending due to delivery optimism.",
        generated_at: "2026-06-02T12:30:00Z"
      }
    );

    expect(snapshot.provider).toBe("adanos");
    expect(snapshot.source).toBe("Reddit");
    expect(snapshot.buzzScore).toBe(87.5);
    expect(snapshot.topSubreddits[0].subreddit).toBe("wallstreetbets");
    expect(snapshot.topMentions[0].textSnippet).toContain("deliveries");
    expect(snapshot.explanation).toContain("delivery optimism");
  });

  it("converts X sentiment to a social snapshot", () => {
    const snapshot = parseAdanosStockSentiment(
      "AAPL",
      {
        ticker: "AAPL",
        found: true,
        buzz_score: 83.5,
        mentions: 3138,
        unique_tweets: 3138,
        sentiment_score: 0.21,
        bullish_pct: 37,
        bearish_pct: 12,
        trend: "rising",
        top_authors: [{ author: "soapbull", mentions: 48, sentiment_score: 0.49, buzz_score: 48.8, count: 48 }],
        top_tweets: [
          {
            text_snippet: "Apple is worth $5.5 trillion.",
            sentiment_score: 0.424,
            sentiment_label: "positive",
            likes: 4432,
            author: "RaminNasibov",
            created_at: "2026-06-01T11:19:11Z"
          }
        ]
      },
      null,
      "X"
    );

    expect(snapshot.source).toBe("X");
    expect(snapshot.uniqueTweets).toBe(3138);
    expect(snapshot.topSubreddits[0].subreddit).toBe("@soapbull");
    expect(snapshot.topMentions[0].upvotes).toBe(4432);
  });

  it("converts Polymarket sentiment to a social snapshot", () => {
    const snapshot = parseAdanosStockSentiment(
      "AAPL",
      {
        ticker: "AAPL",
        found: true,
        buzz_score: 68.5,
        trend: "falling",
        trade_count: 1268,
        market_count: 157,
        current_market_count: 77,
        unique_traders: 669,
        total_liquidity: 9713020.43,
        sentiment_score: 0.12,
        bullish_pct: 52,
        bearish_pct: 30,
        top_mentions: [
          {
            question: "Apple (AAPL) Up or Down on May 28?",
            trade_count: 189,
            sentiment_score: 0.83,
            yes_price: 0.915,
            no_price: 0.085,
            liquidity: 2914.92,
            end_date: "2026-05-28"
          }
        ]
      },
      null,
      "Polymarket"
    );

    expect(snapshot.source).toBe("Polymarket");
    expect(snapshot.tradeCount).toBe(1268);
    expect(snapshot.marketCount).toBe(157);
    expect(snapshot.topMentions[0].textSnippet).toContain("Up or Down");
    expect(snapshot.topMentions[0].upvotes).toBe(189);
  });

  it("creates an empty snapshot for tickers with no mentions", () => {
    const snapshot = parseAdanosStockSentiment("ZZZZ", null, null);

    expect(snapshot.ticker).toBe("ZZZZ");
    expect(snapshot.found).toBe(false);
    expect(snapshot.dailyTrend).toHaveLength(0);
    expect(snapshot.topMentions).toHaveLength(0);
  });
});
