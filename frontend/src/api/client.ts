import type {
  BalanceSheetResponse,
  BuffettIndicatorResponse,
  MarketCompareResponse,
  MarketSeriesResponse,
  MarketSignalsResponse,
  RangeOption,
  StockBuffettAnalysisResponse,
  StockPriceResponse,
  StockSearchResponse
} from "@investing/shared";

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`/api${path}`);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `API request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}

export const apiClient = {
  getSp500(range: RangeOption) {
    return apiGet<MarketSeriesResponse>(`/market/sp500?range=${range}`);
  },
  getSp500Signals() {
    return apiGet<MarketSignalsResponse>("/market/signals/sp500");
  },
  getBuffettIndicator() {
    return apiGet<BuffettIndicatorResponse>("/market/buffett-indicator");
  },
  compareSp500VsEtf(range: RangeOption, etf = "SPY") {
    return apiGet<MarketCompareResponse>(`/market/compare?index=SP500&etf=${etf}&range=${range}`);
  },
  searchStocks(query: string) {
    return apiGet<StockSearchResponse>(`/stocks/search?q=${encodeURIComponent(query)}`);
  },
  getStockPrice(symbol: string, range: RangeOption) {
    return apiGet<StockPriceResponse>(`/stocks/${symbol}/price?range=${range}`);
  },
  getBalanceSheet(symbol: string, limit = 8) {
    return apiGet<BalanceSheetResponse>(`/stocks/${symbol}/balance-sheet?period=annual&limit=${limit}`);
  },
  getBuffettAnalysis(symbol: string) {
    return apiGet<StockBuffettAnalysisResponse>(`/stocks/${symbol}/analysis/buffett`);
  }
};
