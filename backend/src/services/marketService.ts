import type {
  BuffettIndicatorResponse,
  IndexComparisonPoint,
  MarketCompareResponse,
  MarketSeriesResponse,
  MarketSignalMetric,
  MarketSignalsResponse,
  RangeOption,
  TimePoint
} from "@investing/shared";

import { calculateBuffettIndicatorRatio, resolveBuffettBand } from "../domain/buffettIndicator.js";
import {
  calculateBollingerBands,
  calculateMACD,
  calculateRSI,
  calculateSMA
} from "../domain/indicators.js";
import { FredClient } from "../providers/fredClient.js";
import { MassiveClient } from "../providers/massiveClient.js";
import { SwrCache } from "../utils/cache.js";
import { clampTwoDecimals, rangeToStartDate } from "../utils/range.js";

const FRED_SERIES = {
  sp500: "SP500",
  gdp: "GDP",
  equities: "NCBEILQ027S",
  vix: "VIXCLS"
} as const;

function countSignals(metrics: MarketSignalMetric[]): { overbought: number; oversold: number } {
  return metrics.reduce(
    (acc, metric) => {
      if (metric.signal === "overbought") {
        acc.overbought += 1;
      }
      if (metric.signal === "oversold") {
        acc.oversold += 1;
      }
      return acc;
    },
    { overbought: 0, oversold: 0 }
  );
}

function getLatest<T>(items: T[]): T {
  const latest = items[items.length - 1];
  if (latest === undefined) {
    throw new Error("No data returned from upstream provider.");
  }
  return latest;
}

export class MarketService {
  constructor(
    private readonly fredClient: FredClient,
    private readonly massiveClient: MassiveClient,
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

  async getSp500(range: RangeOption): Promise<MarketSeriesResponse> {
    const start = rangeToStartDate(range);
    const points = await this.cached(`market:sp500:${range}`, () =>
      this.fredClient.getSeriesObservations(FRED_SERIES.sp500, start)
    );

    return {
      symbol: "SP500",
      range,
      points
    };
  }

  async getSignalsForSp500(): Promise<MarketSignalsResponse> {
    const [indexPoints, vixPoints] = await Promise.all([
      this.cached("market:sp500:signals:1Y", () =>
        this.fredClient.getSeriesObservations(FRED_SERIES.sp500, rangeToStartDate("1Y"))
      ),
      this.cached("market:vix:signals:1Y", () =>
        this.fredClient.getSeriesObservations(FRED_SERIES.vix, rangeToStartDate("1Y"))
      )
    ]);

    const closes = indexPoints.map((point) => point.value);
    const latestIndex = getLatest(indexPoints);
    const latestVix = getLatest(vixPoints).value;

    const rsi = calculateRSI(closes, 14) ?? 50;
    const macd = calculateMACD(closes);
    const bollinger = calculateBollingerBands(closes, 20, 2);
    const sma200 = calculateSMA(closes, 200);

    const rsiMetric: MarketSignalMetric = {
      name: "RSI(14)",
      value: clampTwoDecimals(rsi),
      threshold: ">70 overbought, <30 oversold",
      signal: rsi > 70 ? "overbought" : rsi < 30 ? "oversold" : "neutral",
      note: "Momentum oscillator based on recent gains/losses."
    };

    const macdHist = macd?.histogram ?? 0;
    const macdMetric: MarketSignalMetric = {
      name: "MACD Histogram",
      value: clampTwoDecimals(macdHist),
      threshold: ">5 overbought, <-5 oversold",
      signal: macdHist > 5 ? "overbought" : macdHist < -5 ? "oversold" : "neutral",
      note: "Measures momentum acceleration from MACD versus signal line."
    };

    const bollingerSignal =
      bollinger === null
        ? "neutral"
        : latestIndex.value > bollinger.upper
          ? "overbought"
          : latestIndex.value < bollinger.lower
            ? "oversold"
            : "neutral";

    const bollingerMetric: MarketSignalMetric = {
      name: "Bollinger Band",
      value:
        bollinger === null
          ? 0
          : clampTwoDecimals(((latestIndex.value - bollinger.sma) / bollinger.sma) * 100),
      threshold: "> upper band overbought, < lower band oversold",
      signal: bollingerSignal,
      note: "Price distance from 20-day mean in standard deviation bands."
    };

    const smaDiffPct = sma200 === null ? 0 : ((latestIndex.value - sma200) / sma200) * 100;
    const smaMetric: MarketSignalMetric = {
      name: "SMA200 Distance",
      value: clampTwoDecimals(smaDiffPct),
      threshold: ">8% overbought, <-8% oversold",
      signal: smaDiffPct > 8 ? "overbought" : smaDiffPct < -8 ? "oversold" : "neutral",
      note: "Long-term trend extension against 200-day average."
    };

    const vixMetric: MarketSignalMetric = {
      name: "VIX Context",
      value: clampTwoDecimals(latestVix),
      threshold: "<15 overbought, >25 oversold",
      signal: latestVix < 15 ? "overbought" : latestVix > 25 ? "oversold" : "neutral",
      note: "Implied volatility complacency versus fear regime."
    };

    const metrics = [rsiMetric, macdMetric, bollingerMetric, smaMetric, vixMetric];
    const counts = countSignals(metrics);

    const state =
      counts.overbought >= 2 ? "overbought" : counts.oversold >= 2 ? "oversold" : "neutral";

    return {
      symbol: "SP500",
      asOf: latestIndex.date,
      state,
      overboughtSignals: counts.overbought,
      oversoldSignals: counts.oversold,
      metrics: {
        rsi14: rsiMetric,
        macdHistogram: macdMetric,
        bollinger: bollingerMetric,
        smaTrend: smaMetric,
        vix: vixMetric
      }
    };
  }

  async getBuffettIndicator(): Promise<BuffettIndicatorResponse> {
    const [equities, gdp] = await Promise.all([
      this.cached("market:buffett:equities", () =>
        this.fredClient.getSeriesObservations(FRED_SERIES.equities)
      ),
      this.cached("market:buffett:gdp", () => this.fredClient.getSeriesObservations(FRED_SERIES.gdp))
    ]);

    const latestEquities = getLatest(equities);
    const latestGdp = getLatest(gdp);

    const ratio = calculateBuffettIndicatorRatio(latestEquities.value, latestGdp.value);

    return {
      asOf: latestEquities.date,
      marketCapMillions: latestEquities.value,
      gdpBillions: latestGdp.value,
      ratio: clampTwoDecimals(ratio),
      band: resolveBuffettBand(ratio)
    };
  }

  async compareIndexToEtf(range: RangeOption, etf = "SPY"): Promise<MarketCompareResponse> {
    const start = rangeToStartDate(range);
    const end = new Date().toISOString().slice(0, 10);

    const [indexPoints, etfBars] = await Promise.all([
      this.cached(`market:sp500:${range}`, () =>
        this.fredClient.getSeriesObservations(FRED_SERIES.sp500, start)
      ),
      this.cached(`market:compare:${etf}:${range}`, () =>
        this.massiveClient.getDailyBars(etf.toUpperCase(), start, end)
      )
    ]);

    const etfMap = new Map(etfBars.map((bar) => [bar.date, bar]));

    const merged: IndexComparisonPoint[] = indexPoints
      .map((indexPoint) => {
        const etfPoint = etfMap.get(indexPoint.date);
        if (!etfPoint) {
          return null;
        }

        return {
          date: indexPoint.date,
          indexClose: indexPoint.value,
          etfClose: etfPoint.close,
          indexNormalized: 0,
          etfNormalized: 0
        };
      })
      .filter((point): point is IndexComparisonPoint => point !== null);

    if (merged.length === 0) {
      throw new Error("No overlapping SP500 and ETF dates were returned.");
    }

    const base = merged[0];
    if (!base) {
      throw new Error("Unable to normalize comparison points.");
    }

    return {
      index: "SP500",
      etf: etf.toUpperCase(),
      range,
      points: merged.map((point) => ({
        ...point,
        indexNormalized: clampTwoDecimals((point.indexClose / base.indexClose) * 100),
        etfNormalized: clampTwoDecimals((point.etfClose / base.etfClose) * 100)
      }))
    };
  }
}
