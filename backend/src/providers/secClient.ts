import type { SecCompanyFacts } from "../domain/secFacts.js";

import { fetchJson } from "../utils/http.js";
import { ProviderRateLimiter } from "../utils/rateLimiter.js";

interface TickerMapItem {
  cik_str: number;
  ticker: string;
  title: string;
}

type TickerMapResponse = Record<string, TickerMapItem>;

interface SecSubmissionsResponse {
  cik: string;
  name: string;
  tickers?: string[];
}

export interface ResolvedSecTicker {
  symbol: string;
  cik: string;
  name: string;
}

export class SecClient {
  private tickerMapCache?: Map<string, ResolvedSecTicker>;

  constructor(
    private readonly userAgent: string,
    private readonly rateLimiter: ProviderRateLimiter
  ) {}

  private headers(): HeadersInit {
    return {
      "User-Agent": this.userAgent,
      Accept: "application/json"
    };
  }

  private static padCik(cik: number | string): string {
    return String(cik).padStart(10, "0");
  }

  async getTickerMap(): Promise<Map<string, ResolvedSecTicker>> {
    if (this.tickerMapCache) {
      return this.tickerMapCache;
    }

    const data = await this.rateLimiter.run("sec", () =>
      fetchJson<TickerMapResponse>("https://www.sec.gov/files/company_tickers.json", {
        headers: this.headers()
      })
    );

    const map = new Map<string, ResolvedSecTicker>();

    for (const item of Object.values(data)) {
      map.set(item.ticker.toUpperCase(), {
        symbol: item.ticker.toUpperCase(),
        cik: SecClient.padCik(item.cik_str),
        name: item.title
      });
    }

    this.tickerMapCache = map;
    return map;
  }

  async resolveTicker(symbol: string): Promise<ResolvedSecTicker | null> {
    const normalized = symbol.toUpperCase();
    const map = await this.getTickerMap();
    return map.get(normalized) ?? null;
  }

  async getCompanyFacts(cik: string): Promise<SecCompanyFacts> {
    const url = `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`;
    return this.rateLimiter.run("sec", () =>
      fetchJson<SecCompanyFacts>(url, {
        headers: this.headers()
      })
    );
  }

  async getSubmissions(cik: string): Promise<SecSubmissionsResponse> {
    const url = `https://data.sec.gov/submissions/CIK${cik}.json`;
    return this.rateLimiter.run("sec", () =>
      fetchJson<SecSubmissionsResponse>(url, {
        headers: this.headers()
      })
    );
  }
}
