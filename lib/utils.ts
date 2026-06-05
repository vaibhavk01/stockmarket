import { createHash } from "crypto";

export function normalizeTicker(ticker: string) {
  return ticker.trim().toUpperCase().replace(/[^A-Z0-9.-]/g, "");
}

export function nowIso() {
  return new Date().toISOString();
}

export function stableId(...parts: Array<string | number | null | undefined>) {
  return createHash("sha256")
    .update(parts.filter(Boolean).join("|"))
    .digest("hex")
    .slice(0, 32);
}

export function isOlderThan(isoDate: string | null | undefined, minutes: number) {
  if (!isoDate) return true;
  return Date.now() - new Date(isoDate).getTime() > minutes * 60 * 1000;
}

export function numberOrNull(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(String(value).replace("%", ""));
  return Number.isFinite(number) ? number : null;
}
