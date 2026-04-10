import { describe, expect, it } from "vitest";

import { calculateBuffettIndicatorRatio, resolveBuffettBand } from "../src/domain/buffettIndicator";
import { calculateBollingerBands, calculateMACD, calculateRSI, calculateSMA } from "../src/domain/indicators";

describe("indicator math", () => {
  it("calculates RSI within expected bounds", () => {
    const values = [44, 44.2, 44.5, 44.3, 44.1, 44.7, 45.2, 45.1, 45.4, 45.3, 45.7, 45.9, 46.2, 46.5, 46.4, 46.7, 46.8];
    const rsi = calculateRSI(values, 14);

    expect(rsi).not.toBeNull();
    expect(rsi!).toBeGreaterThanOrEqual(0);
    expect(rsi!).toBeLessThanOrEqual(100);
  });

  it("calculates SMA, MACD and Bollinger", () => {
    const values = Array.from({ length: 240 }, (_, i) => 100 + i * 0.7 + Math.sin(i / 7) * 2);

    const sma = calculateSMA(values, 200);
    const macd = calculateMACD(values);
    const bands = calculateBollingerBands(values, 20, 2);

    expect(sma).not.toBeNull();
    expect(macd).not.toBeNull();
    expect(bands).not.toBeNull();
    expect(bands!.upper).toBeGreaterThan(bands!.lower);
  });
});

describe("buffett indicator", () => {
  it("computes ratio and valuation band", () => {
    const ratio = calculateBuffettIndicatorRatio(50_000_000, 28_000);

    expect(ratio).toBeCloseTo(178.57, 2);
    expect(resolveBuffettBand(ratio)).toBe("overvalued");
    expect(resolveBuffettBand(95)).toBe("fair");
  });
});
