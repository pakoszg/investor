import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/api/createApp";

const mockMarketService = {
  async getSp500() {
    return { symbol: "SP500", range: "1Y", points: [{ date: "2026-01-01", value: 5000 }] };
  },
  async getSignalsForSp500() {
    return {
      symbol: "SP500",
      asOf: "2026-01-02",
      state: "neutral",
      overboughtSignals: 1,
      oversoldSignals: 0,
      metrics: {
        rsi14: { name: "RSI(14)", value: 51, threshold: "", signal: "neutral", note: "" },
        macdHistogram: { name: "MACD", value: 2, threshold: "", signal: "neutral", note: "" },
        bollinger: { name: "Bollinger", value: 0.5, threshold: "", signal: "neutral", note: "" },
        smaTrend: { name: "SMA", value: 1.4, threshold: "", signal: "neutral", note: "" },
        vix: { name: "VIX", value: 18, threshold: "", signal: "neutral", note: "" }
      }
    };
  },
  async getBuffettIndicator() {
    return {
      asOf: "2026-01-01",
      marketCapMillions: 1,
      gdpBillions: 1,
      ratio: 100,
      band: "elevated"
    };
  },
  async compareIndexToEtf() {
    return {
      index: "SP500",
      etf: "SPY",
      range: "1Y",
      points: [
        {
          date: "2026-01-01",
          indexClose: 5000,
          etfClose: 500,
          indexNormalized: 100,
          etfNormalized: 100
        }
      ]
    };
  }
};

const mockStockService = {
  async search() {
    return {
      query: "GO",
      results: [{ symbol: "GOOG", name: "Alphabet Inc." }]
    };
  },
  async getPrice() {
    return {
      symbol: "GOOG",
      range: "1Y",
      points: [
        { date: "2026-01-01", open: 1, high: 1, low: 1, close: 1, volume: 1 }
      ]
    };
  },
  async getBalanceSheet() {
    return {
      symbol: "GOOG",
      period: "annual",
      points: [
        {
          fiscalYear: 2025,
          endDate: "2025-12-31",
          assets: 1,
          liabilities: 1,
          equity: 1,
          cashAndEquivalents: 1,
          totalDebt: 1
        }
      ]
    };
  },
  async getBuffettAnalysis() {
    return {
      symbol: "GOOG",
      asOf: "2025-12-31",
      rules: [
        {
          metric: "ROE",
          value: 0.1,
          formattedValue: "10%",
          threshold: "",
          status: "warn",
          note: ""
        }
      ]
    };
  }
};

describe("API contract routes", () => {
  const app = createApp({
    marketService: mockMarketService,
    stockService: mockStockService
  });

  it("serves health", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
  });

  it("serves market endpoints", async () => {
    await request(app).get("/api/market/sp500?range=1Y").expect(200);
    await request(app).get("/api/market/signals/sp500").expect(200);
    await request(app).get("/api/market/buffett-indicator").expect(200);
    await request(app).get("/api/market/compare?index=SP500&etf=SPY&range=1Y").expect(200);
  });

  it("serves stock endpoints", async () => {
    await request(app).get("/api/stocks/search?q=GOOG").expect(200);
    await request(app).get("/api/stocks/GOOG/price?range=1Y").expect(200);
    await request(app).get("/api/stocks/GOOG/balance-sheet?period=annual&limit=8").expect(200);
    await request(app).get("/api/stocks/GOOG/analysis/buffett").expect(200);
  });
});
