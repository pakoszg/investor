import type { PriceBar, StockSearchItem } from "@investing/shared";

import { fetchJson } from "../utils/http.js";
import { ProviderRateLimiter } from "../utils/rateLimiter.js";
import { toIsoDate } from "../utils/range.js";

interface MassiveAggResponse {
  status: string;
  results?: Array<{
    t: number;
    o: number;
    h: number;
    l: number;
    c: number;
    v: number;
  }>;
}

interface MassiveTickerSearchResponse {
  status: string;
  results?: Array<{
    ticker: string;
    name: string;
    primary_exchange?: string;
  }>;
}

export class MassiveClient {
  constructor(
    private readonly apiKey: string | undefined,
    private readonly rateLimiter: ProviderRateLimiter
  ) {}

  private assertApiKey(): string {
    if (!this.apiKey) {
      throw new Error("Missing MASSIVE_API_KEY.");
    }

    return this.apiKey;
  }

  async getDailyBars(symbol: string, from: string, to: string): Promise<PriceBar[]> {
    const apiKey = this.assertApiKey();
    const encodedSymbol = encodeURIComponent(symbol.toUpperCase());
    const params = new URLSearchParams({
      adjusted: "true",
      sort: "asc",
      limit: "5000",
      apiKey
    });

    const url = `https://api.massive.com/v2/aggs/ticker/${encodedSymbol}/range/1/day/${from}/${to}?${params.toString()}`;

    const response = await this.rateLimiter.run("massive", () =>
      fetchJson<MassiveAggResponse>(url, undefined, 20_000)
    );

    const results = response.results ?? [];

    return results.map((bar) => ({
      date: toIsoDate(bar.t),
      open: bar.o,
      high: bar.h,
      low: bar.l,
      close: bar.c,
      volume: bar.v
    }));
  }

  async searchTickers(query: string, limit = 10): Promise<StockSearchItem[]> {
    const apiKey = this.assertApiKey();
    const params = new URLSearchParams({
      search: query,
      market: "stocks",
      active: "true",
      order: "asc",
      sort: "ticker",
      limit: String(limit),
      apiKey
    });

    const url = `https://api.massive.com/v3/reference/tickers?${params.toString()}`;

    const response = await this.rateLimiter.run("massive", () =>
      fetchJson<MassiveTickerSearchResponse>(url, undefined, 20_000)
    );

    return (response.results ?? []).map((item) => ({
      symbol: item.ticker,
      name: item.name,
      exchange: item.primary_exchange
    }));
  }
}
