import type {
  BalanceSheetResponse,
  RangeOption,
  StockBuffettAnalysisResponse,
  StockPriceResponse,
  StockSearchResponse
} from "@investing/shared";

import {
  computeBuffettRulesFromCompanyFacts,
  extractBalanceSheetPoints,
  latestFiscalDate
} from "../domain/secFacts.js";
import { MassiveClient } from "../providers/massiveClient.js";
import { SecClient } from "../providers/secClient.js";
import { SwrCache } from "../utils/cache.js";
import { parseRange, rangeToStartDate } from "../utils/range.js";

export class StockService {
  constructor(
    private readonly massiveClient: MassiveClient,
    private readonly secClient: SecClient,
    private readonly cache: SwrCache,
    private readonly ttlMs: number,
    private readonly staleMs: number
  ) {}

  private cached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    return this.cache.getOrSet(key, {
      ttlMs: this.ttlMs,
      staleMs: this.staleMs,
      fetcher
    });
  }

  async search(query: string): Promise<StockSearchResponse> {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      return {
        query,
        results: []
      };
    }

    const results = await this.cached(`stock:search:${trimmed.toUpperCase()}`, () =>
      this.massiveClient.searchTickers(trimmed)
    );

    return {
      query,
      results
    };
  }

  async getPrice(symbol: string, range: RangeOption): Promise<StockPriceResponse> {
    const normalized = symbol.toUpperCase();
    const start = rangeToStartDate(parseRange(range));
    const end = new Date().toISOString().slice(0, 10);

    const points = await this.cached(`stock:price:${normalized}:${range}`, () =>
      this.massiveClient.getDailyBars(normalized, start, end)
    );

    return {
      symbol: normalized,
      range,
      points
    };
  }

  private async getCompanyFactsBySymbol(symbol: string) {
    const normalized = symbol.toUpperCase();
    const resolved = await this.secClient.resolveTicker(normalized);

    if (!resolved) {
      throw new Error(`Ticker ${normalized} not found in SEC ticker map.`);
    }

    return this.cached(`stock:companyfacts:${normalized}`, () => this.secClient.getCompanyFacts(resolved.cik));
  }

  async getBalanceSheet(symbol: string, limit = 8): Promise<BalanceSheetResponse> {
    const normalized = symbol.toUpperCase();
    const companyFacts = await this.getCompanyFactsBySymbol(normalized);
    const points = extractBalanceSheetPoints(companyFacts, limit);

    return {
      symbol: normalized,
      period: "annual",
      points
    };
  }

  async getBuffettAnalysis(symbol: string): Promise<StockBuffettAnalysisResponse> {
    const normalized = symbol.toUpperCase();
    const companyFacts = await this.getCompanyFactsBySymbol(normalized);

    return {
      symbol: normalized,
      asOf: latestFiscalDate(companyFacts),
      rules: computeBuffettRulesFromCompanyFacts(companyFacts)
    };
  }
}
