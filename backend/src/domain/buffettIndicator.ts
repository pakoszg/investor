import type { BuffettBand } from "@investing/shared";

export function calculateBuffettIndicatorRatio(
  marketCapMillions: number,
  gdpBillions: number
): number {
  return (marketCapMillions / (gdpBillions * 1_000)) * 100;
}

export function resolveBuffettBand(ratio: number): BuffettBand {
  if (ratio < 75) {
    return "undervalued";
  }

  if (ratio < 100) {
    return "fair";
  }

  if (ratio <= 130) {
    return "elevated";
  }

  return "overvalued";
}
