import { describe, expect, it } from "vitest";

import { toBalanceSheetBars, toPriceCloseSeries, toSingleLineSeries } from "../utils/chartTransforms";

describe("chart transforms", () => {
  it("maps time points to line series", () => {
    const output = toSingleLineSeries([{ date: "2026-01-01", value: 5010 }]);

    expect(output).toEqual([{ date: "2026-01-01", value: 5010 }]);
  });

  it("maps price bars to close series", () => {
    const output = toPriceCloseSeries([
      { date: "2026-01-01", open: 1, high: 2, low: 1, close: 2, volume: 10 }
    ]);

    expect(output).toEqual([{ date: "2026-01-01", close: 2 }]);
  });

  it("maps balance sheet points for bar charts", () => {
    const output = toBalanceSheetBars([
      {
        fiscalYear: 2025,
        endDate: "2025-12-31",
        assets: 100,
        liabilities: 60,
        equity: 40,
        cashAndEquivalents: 20,
        totalDebt: 10
      }
    ]);

    expect(output).toEqual([{ year: "2025", assets: 100, liabilities: 60, equity: 40 }]);
  });
});
