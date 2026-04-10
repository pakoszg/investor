import type { BalanceSheetPoint, PriceBar, TimePoint } from "@investing/shared";

export function toSingleLineSeries(points: TimePoint[]): Array<{ date: string; value: number }> {
  return points.map((point) => ({
    date: point.date,
    value: point.value
  }));
}

export function toPriceCloseSeries(points: PriceBar[]): Array<{ date: string; close: number }> {
  return points.map((point) => ({
    date: point.date,
    close: point.close
  }));
}

export function toBalanceSheetBars(points: BalanceSheetPoint[]):
  Array<{ year: string; assets: number | null; liabilities: number | null; equity: number | null }> {
  return points.map((point) => ({
    year: String(point.fiscalYear),
    assets: point.assets,
    liabilities: point.liabilities,
    equity: point.equity
  }));
}
