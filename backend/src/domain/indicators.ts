export interface BollingerBandResult {
  sma: number;
  upper: number;
  lower: number;
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  const avg = mean(values);
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function calculateSMA(values: number[], period: number): number | null {
  if (values.length < period) {
    return null;
  }

  const slice = values.slice(values.length - period);
  return mean(slice);
}

export function calculateEMA(values: number[], period: number): Array<number | null> {
  if (values.length === 0) {
    return [];
  }

  const multiplier = 2 / (period + 1);
  const output: Array<number | null> = new Array(values.length).fill(null);

  if (values.length < period) {
    return output;
  }

  const firstSma = mean(values.slice(0, period));
  output[period - 1] = firstSma;

  for (let i = period; i < values.length; i += 1) {
    const previous = output[i - 1] ?? firstSma;
    const current = values[i];
    if (current === undefined) {
      continue;
    }
    output[i] = (current - previous) * multiplier + previous;
  }

  return output;
}

export function calculateRSI(values: number[], period = 14): number | null {
  if (values.length <= period) {
    return null;
  }

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i += 1) {
    const current = values[i];
    const previous = values[i - 1];
    if (current === undefined || previous === undefined) {
      continue;
    }
    const change = current - previous;
    if (change >= 0) {
      gains += change;
    } else {
      losses += Math.abs(change);
    }
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < values.length; i += 1) {
    const current = values[i];
    const previous = values[i - 1];
    if (current === undefined || previous === undefined) {
      continue;
    }
    const change = current - previous;
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) {
    return 100;
  }

  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export interface MacdResult {
  macd: number;
  signal: number;
  histogram: number;
}

export function calculateMACD(values: number[]): MacdResult | null {
  const ema12 = calculateEMA(values, 12);
  const ema26 = calculateEMA(values, 26);

  const macdLine: Array<number | null> = values.map((_, index) => {
    const short = ema12[index];
    const long = ema26[index];
    if (short === null || long === null || short === undefined || long === undefined) {
      return null;
    }
    return short - long;
  });

  const macdOnly = macdLine.filter((value): value is number => value !== null);
  if (macdOnly.length < 9) {
    return null;
  }

  const signalEma = calculateEMA(macdOnly, 9);
  const signal = signalEma[signalEma.length - 1];
  const macd = macdOnly[macdOnly.length - 1];

  if (signal === null || signal === undefined || macd === undefined) {
    return null;
  }

  return {
    macd,
    signal,
    histogram: macd - signal
  };
}

export function calculateBollingerBands(
  values: number[],
  period = 20,
  multiplier = 2
): BollingerBandResult | null {
  if (values.length < period) {
    return null;
  }

  const recent = values.slice(values.length - period);
  const sma = mean(recent);
  const deviation = standardDeviation(recent);

  return {
    sma,
    upper: sma + deviation * multiplier,
    lower: sma - deviation * multiplier
  };
}
