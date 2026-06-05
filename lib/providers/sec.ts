import { config } from "@/lib/config";
import type { Filing, TickerSearchResult } from "@/lib/types";
import { nowIso, stableId } from "@/lib/utils";

type SecTickerRow = {
  cik_str: number;
  ticker: string;
  title: string;
};

type SecSubmissions = {
  cik: string;
  name: string;
  filings: {
    recent: {
      accessionNumber: string[];
      form: string[];
      filingDate: string[];
      reportDate: string[];
      primaryDocument: string[];
    };
  };
};

const filingForms = new Set(["10-K", "10-Q", "8-K", "S-1", "S-3", "DEF 14A", "4", "3", "5"]);

function secHeaders() {
  return {
    "User-Agent": config.secUserAgent,
    Accept: "application/json"
  };
}

export function cikToPadded(cik: string | number) {
  return String(cik).padStart(10, "0");
}

export function parseSecTickerRows(query: string, rows: SecTickerRow[]): TickerSearchResult[] {
  const normalized = query.toUpperCase();
  return rows
    .filter((row) => row.ticker.includes(normalized) || row.title.toUpperCase().includes(normalized))
    .slice(0, 10)
    .map((row) => ({
      ticker: row.ticker,
      companyName: row.title,
      exchange: "US",
      source: "sec"
    }));
}

export function parseSecFilings(ticker: string, payload: SecSubmissions): Filing[] {
  const recent = payload.filings.recent;
  return recent.accessionNumber
    .map((accessionNumber, index) => ({
      accessionNumber,
      formType: recent.form[index],
      filingDate: recent.filingDate[index],
      reportDate: recent.reportDate[index],
      primaryDocument: recent.primaryDocument[index]
    }))
    .filter((filing) => filingForms.has(filing.formType))
    .slice(0, 25)
    .map((filing) => {
      const cikNoLeadingZeros = String(Number(payload.cik));
      const accessionNoDashes = filing.accessionNumber.replace(/-/g, "");
      const secUrl = `https://www.sec.gov/Archives/edgar/data/${cikNoLeadingZeros}/${accessionNoDashes}/${filing.primaryDocument}`;
      return {
        id: stableId(ticker, filing.accessionNumber, filing.formType),
        ticker,
        cik: cikToPadded(payload.cik),
        accessionNumber: filing.accessionNumber,
        formType: filing.formType,
        filingDate: filing.filingDate || null,
        reportDate: filing.reportDate || null,
        secUrl,
        provider: "sec",
        fetchedAt: nowIso()
      };
    });
}

export async function getSecTickerMap() {
  const response = await fetch("https://www.sec.gov/files/company_tickers.json", { headers: secHeaders() });
  if (!response.ok) throw new Error(`SEC ticker map returned ${response.status}.`);
  return Object.values(await response.json()) as SecTickerRow[];
}

export async function searchSecTickers(query: string) {
  return parseSecTickerRows(query, await getSecTickerMap());
}

export async function findCikForTicker(ticker: string) {
  const rows = await getSecTickerMap();
  const row = rows.find((item) => item.ticker.toUpperCase() === ticker.toUpperCase());
  return row ? cikToPadded(row.cik_str) : null;
}

export async function getFilings(ticker: string, cik?: string | null) {
  const resolvedCik = cik || (await findCikForTicker(ticker));
  if (!resolvedCik) return [];

  const response = await fetch(`https://data.sec.gov/submissions/CIK${resolvedCik}.json`, { headers: secHeaders() });
  if (!response.ok) throw new Error(`SEC submissions returned ${response.status}.`);
  return parseSecFilings(ticker, await response.json());
}
