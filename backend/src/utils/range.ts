import type { RangeOption } from "@investing/shared";

const DAY_MS = 1000 * 60 * 60 * 24;

export function parseRange(input: string | undefined): RangeOption {
  if (input === "1M" || input === "3M" || input === "1Y" || input === "5Y") {
    return input;
  }

  return "1Y";
}

export function rangeToStartDate(range: RangeOption, endDate = new Date()): string {
  const daysByRange: Record<RangeOption, number> = {
    "1M": 31,
    "3M": 93,
    "1Y": 366,
    "5Y": 366 * 5
  };

  const start = new Date(endDate.getTime() - daysByRange[range] * DAY_MS);
  return start.toISOString().slice(0, 10);
}

export function toIsoDate(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

export function clampTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}
