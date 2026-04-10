export type RangeOption = "1M" | "3M" | "1Y" | "5Y";

export interface TimePoint {
  date: string;
  value: number;
}

export interface PriceBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type MarketHeatState = "overbought" | "oversold" | "neutral";
export type BuffettBand = "undervalued" | "fair" | "elevated" | "overvalued";
export type RuleStatus = "pass" | "warn" | "fail";

export interface ApiErrorPayload {
  error: string;
  detail?: string;
}

export interface MarketSeriesResponse {
  symbol: "SP500";
  range: RangeOption;
  points: TimePoint[];
}

export interface MarketSignalMetric {
  name: string;
  value: number;
  threshold: string;
  signal: "overbought" | "oversold" | "neutral";
  note: string;
}

export interface MarketSignalsResponse {
  symbol: "SP500";
  asOf: string;
  state: MarketHeatState;
  overboughtSignals: number;
  oversoldSignals: number;
  metrics: {
    rsi14: MarketSignalMetric;
    macdHistogram: MarketSignalMetric;
    bollinger: MarketSignalMetric;
    smaTrend: MarketSignalMetric;
    vix: MarketSignalMetric;
  };
}

export interface BuffettIndicatorResponse {
  asOf: string;
  marketCapMillions: number;
  gdpBillions: number;
  ratio: number;
  band: BuffettBand;
}

export interface IndexComparisonPoint {
  date: string;
  indexClose: number;
  etfClose: number;
  indexNormalized: number;
  etfNormalized: number;
}

export interface MarketCompareResponse {
  index: "SP500";
  etf: string;
  range: RangeOption;
  points: IndexComparisonPoint[];
}

export interface StockSearchItem {
  symbol: string;
  name: string;
  exchange?: string;
}

export interface StockSearchResponse {
  query: string;
  results: StockSearchItem[];
}

export interface StockPriceResponse {
  symbol: string;
  range: RangeOption;
  points: PriceBar[];
}

export interface BalanceSheetPoint {
  fiscalYear: number;
  endDate: string;
  assets: number | null;
  liabilities: number | null;
  equity: number | null;
  cashAndEquivalents: number | null;
  totalDebt: number | null;
}

export interface BalanceSheetResponse {
  symbol: string;
  period: "annual";
  points: BalanceSheetPoint[];
}

export interface BuffettRuleOutcome {
  metric: string;
  value: number | null;
  formattedValue: string;
  threshold: string;
  status: RuleStatus;
  note: string;
}

export interface StockBuffettAnalysisResponse {
  symbol: string;
  asOf: string;
  rules: BuffettRuleOutcome[];
}
