import type { BalanceSheetPoint, BuffettRuleOutcome, RuleStatus } from "@investing/shared";

export interface SecFactValue {
  end: string;
  val: number;
  fy?: number;
  fp?: string;
  form?: string;
  filed?: string;
}

export interface SecCompanyFacts {
  facts?: Record<string, Record<string, { units?: Record<string, SecFactValue[]> }>>;
}

const TAGS = {
  assets: ["Assets"],
  liabilities: ["Liabilities"],
  equity: [
    "StockholdersEquity",
    "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"
  ],
  cash: ["CashAndCashEquivalentsAtCarryingValue"],
  totalDebtDirect: ["Debt", "LongTermDebtAndFinanceLeaseObligations"],
  longTermDebt: [
    "LongTermDebtAndFinanceLeaseObligations",
    "LongTermDebt",
    "LongTermDebtNoncurrent"
  ],
  shortTermDebt: ["ShortTermBorrowings", "LongTermDebtCurrent"],
  revenue: ["Revenues", "SalesRevenueNet", "RevenueFromContractWithCustomerExcludingAssessedTax"],
  netIncome: ["NetIncomeLoss"],
  operatingIncome: ["OperatingIncomeLoss"],
  operatingCashFlow: ["NetCashProvidedByUsedInOperatingActivities"],
  capex: ["PaymentsToAcquirePropertyPlantAndEquipment"],
  interestExpense: ["InterestExpense"]
} as const;

export function getUsdFactEntries(companyFacts: SecCompanyFacts, tag: string): SecFactValue[] {
  const entries = companyFacts.facts?.["us-gaap"]?.[tag]?.units?.USD ?? [];

  return entries
    .filter((entry) => Number.isFinite(entry.val) && Boolean(entry.end))
    .sort((a, b) => a.end.localeCompare(b.end));
}

function dedupeByPeriod(entries: SecFactValue[]): SecFactValue[] {
  const map = new Map<string, SecFactValue>();

  for (const entry of entries) {
    const existing = map.get(entry.end);
    if (!existing) {
      map.set(entry.end, entry);
      continue;
    }

    const existingFiled = existing.filed ?? "";
    const currentFiled = entry.filed ?? "";
    if (currentFiled >= existingFiled) {
      map.set(entry.end, entry);
    }
  }

  return [...map.values()].sort((a, b) => a.end.localeCompare(b.end));
}

export function pickAnnualEntries(entries: SecFactValue[]): SecFactValue[] {
  const annual = entries.filter(
    (entry) => entry.fp === "FY" || entry.form?.startsWith("10-K") || entry.form?.startsWith("20-F")
  );

  return dedupeByPeriod(annual);
}

export function selectAnnualSeries(companyFacts: SecCompanyFacts, tags: readonly string[]): {
  tag: string;
  entries: SecFactValue[];
} | null {
  for (const tag of tags) {
    const annualEntries = pickAnnualEntries(getUsdFactEntries(companyFacts, tag));
    if (annualEntries.length > 0) {
      return { tag, entries: annualEntries };
    }
  }

  return null;
}

function mapByEnd(entries: SecFactValue[]): Map<string, SecFactValue> {
  return new Map(entries.map((entry) => [entry.end, entry]));
}

function readLatest(tagged: { entries: SecFactValue[] } | null): SecFactValue | null {
  if (!tagged || tagged.entries.length === 0) {
    return null;
  }

  return tagged.entries[tagged.entries.length - 1] ?? null;
}

function toFiscalYear(entry: SecFactValue | undefined, end: string): number {
  return entry?.fy ?? Number.parseInt(end.slice(0, 4), 10);
}

function safeDivide(numerator: number | null, denominator: number | null): number | null {
  if (numerator === null || denominator === null || denominator === 0) {
    return null;
  }

  return numerator / denominator;
}

function computeCagr(values: Array<number | null>, years = 5): number | null {
  const clean = values.filter((value): value is number => value !== null);
  if (clean.length < years + 1) {
    return null;
  }

  const start = clean[clean.length - 1 - years];
  const end = clean[clean.length - 1];

  if (start === undefined || end === undefined) {
    return null;
  }

  if (start <= 0 || end <= 0) {
    return null;
  }

  return (end / start) ** (1 / years) - 1;
}

function formatMetric(value: number | null, kind: "percent" | "ratio" | "times"): string {
  if (value === null) {
    return "N/A";
  }

  if (!Number.isFinite(value)) {
    return "N/A";
  }

  if (kind === "percent") {
    return `${(value * 100).toFixed(2)}%`;
  }

  if (kind === "ratio") {
    return value.toFixed(2);
  }

  return `${value.toFixed(2)}x`;
}

function evaluateMetric(
  metric: string,
  value: number | null,
  threshold: string,
  note: string,
  passWhen: (v: number) => boolean,
  warnWhen: (v: number) => boolean,
  kind: "percent" | "ratio" | "times"
): BuffettRuleOutcome {
  let status: RuleStatus = "fail";

  if (value !== null && Number.isFinite(value)) {
    if (passWhen(value)) {
      status = "pass";
    } else if (warnWhen(value)) {
      status = "warn";
    }
  }

  return {
    metric,
    value,
    formattedValue: formatMetric(value, kind),
    threshold,
    status,
    note
  };
}

export function extractBalanceSheetPoints(
  companyFacts: SecCompanyFacts,
  limit = 8
): BalanceSheetPoint[] {
  const assetsSeries = selectAnnualSeries(companyFacts, TAGS.assets);
  const liabilitiesSeries = selectAnnualSeries(companyFacts, TAGS.liabilities);
  const equitySeries = selectAnnualSeries(companyFacts, TAGS.equity);
  const cashSeries = selectAnnualSeries(companyFacts, TAGS.cash);
  const totalDebtSeries = selectAnnualSeries(companyFacts, TAGS.totalDebtDirect);
  const longTermDebtSeries = selectAnnualSeries(companyFacts, TAGS.longTermDebt);
  const shortTermDebtSeries = selectAnnualSeries(companyFacts, TAGS.shortTermDebt);

  const maps = {
    assets: mapByEnd(assetsSeries?.entries ?? []),
    liabilities: mapByEnd(liabilitiesSeries?.entries ?? []),
    equity: mapByEnd(equitySeries?.entries ?? []),
    cash: mapByEnd(cashSeries?.entries ?? []),
    totalDebt: mapByEnd(totalDebtSeries?.entries ?? []),
    longDebt: mapByEnd(longTermDebtSeries?.entries ?? []),
    shortDebt: mapByEnd(shortTermDebtSeries?.entries ?? [])
  };

  const allDates = new Set<string>();
  for (const map of Object.values(maps)) {
    for (const date of map.keys()) {
      allDates.add(date);
    }
  }

  return [...allDates]
    .sort((a, b) => b.localeCompare(a))
    .slice(0, limit)
    .map((endDate) => {
      const assets = maps.assets.get(endDate)?.val ?? null;
      const liabilities = maps.liabilities.get(endDate)?.val ?? null;
      const equity = maps.equity.get(endDate)?.val ?? null;
      const cashAndEquivalents = maps.cash.get(endDate)?.val ?? null;
      const totalDebtDirect = maps.totalDebt.get(endDate)?.val ?? null;
      const longDebt = maps.longDebt.get(endDate)?.val ?? null;
      const shortDebt = maps.shortDebt.get(endDate)?.val ?? null;
      const totalDebt =
        totalDebtDirect ??
        (longDebt !== null || shortDebt !== null ? (longDebt ?? 0) + (shortDebt ?? 0) : null);

      const fySource =
        maps.assets.get(endDate) ??
        maps.liabilities.get(endDate) ??
        maps.equity.get(endDate) ??
        maps.cash.get(endDate) ??
        maps.totalDebt.get(endDate);

      return {
        fiscalYear: toFiscalYear(fySource, endDate),
        endDate,
        assets,
        liabilities,
        equity,
        cashAndEquivalents,
        totalDebt
      } satisfies BalanceSheetPoint;
    })
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
}

export function computeBuffettRulesFromCompanyFacts(companyFacts: SecCompanyFacts): BuffettRuleOutcome[] {
  const revenueSeries = selectAnnualSeries(companyFacts, TAGS.revenue);
  const netIncomeSeries = selectAnnualSeries(companyFacts, TAGS.netIncome);
  const operatingIncomeSeries = selectAnnualSeries(companyFacts, TAGS.operatingIncome);
  const equitySeries = selectAnnualSeries(companyFacts, TAGS.equity);
  const cashFlowSeries = selectAnnualSeries(companyFacts, TAGS.operatingCashFlow);
  const capexSeries = selectAnnualSeries(companyFacts, TAGS.capex);
  const interestSeries = selectAnnualSeries(companyFacts, TAGS.interestExpense);
  const debtSeries = selectAnnualSeries(companyFacts, TAGS.totalDebtDirect);
  const longDebtSeries = selectAnnualSeries(companyFacts, TAGS.longTermDebt);
  const shortDebtSeries = selectAnnualSeries(companyFacts, TAGS.shortTermDebt);

  const revenueMap = mapByEnd(revenueSeries?.entries ?? []);
  const netIncomeMap = mapByEnd(netIncomeSeries?.entries ?? []);
  const operatingIncomeMap = mapByEnd(operatingIncomeSeries?.entries ?? []);
  const equityMap = mapByEnd(equitySeries?.entries ?? []);
  const cashFlowMap = mapByEnd(cashFlowSeries?.entries ?? []);
  const capexMap = mapByEnd(capexSeries?.entries ?? []);
  const interestMap = mapByEnd(interestSeries?.entries ?? []);
  const debtMap = mapByEnd(debtSeries?.entries ?? []);
  const longDebtMap = mapByEnd(longDebtSeries?.entries ?? []);
  const shortDebtMap = mapByEnd(shortDebtSeries?.entries ?? []);

  const orderedDates = [...revenueMap.keys()].sort((a, b) => a.localeCompare(b));
  const latestDate = orderedDates[orderedDates.length - 1];

  const latestRevenue = latestDate ? revenueMap.get(latestDate)?.val ?? null : null;
  const latestNetIncome = latestDate ? netIncomeMap.get(latestDate)?.val ?? null : null;
  const latestOperatingIncome = latestDate ? operatingIncomeMap.get(latestDate)?.val ?? null : null;
  const latestEquity = latestDate ? equityMap.get(latestDate)?.val ?? null : null;
  const latestCashFlow = latestDate ? cashFlowMap.get(latestDate)?.val ?? null : null;
  const latestCapex = latestDate ? capexMap.get(latestDate)?.val ?? null : null;
  const latestInterest = latestDate ? interestMap.get(latestDate)?.val ?? null : null;

  const latestDebt = latestDate
    ? debtMap.get(latestDate)?.val ??
      ((longDebtMap.get(latestDate)?.val ?? null) !== null ||
      (shortDebtMap.get(latestDate)?.val ?? null) !== null
        ? (longDebtMap.get(latestDate)?.val ?? 0) + (shortDebtMap.get(latestDate)?.val ?? 0)
        : null)
    : null;

  const latestFcf =
    latestCashFlow !== null && latestCapex !== null
      ? latestCashFlow - Math.abs(latestCapex)
      : null;

  const roe = safeDivide(latestNetIncome, latestEquity);
  const debtToEquity = safeDivide(latestDebt, latestEquity);
  const operatingMargin = safeDivide(latestOperatingIncome, latestRevenue);
  const fcfMargin = safeDivide(latestFcf, latestRevenue);

  const revenueValues = orderedDates.map((date) => revenueMap.get(date)?.val ?? null);
  const fcfValues = orderedDates.map((date) => {
    const opCash = cashFlowMap.get(date)?.val ?? null;
    const capex = capexMap.get(date)?.val ?? null;
    if (opCash === null || capex === null) {
      return null;
    }
    return opCash - Math.abs(capex);
  });

  const revenueCagr = computeCagr(revenueValues);
  const fcfCagr = computeCagr(fcfValues);
  const interestCoverage =
    latestOperatingIncome !== null && latestInterest !== null
      ? latestInterest === 0
        ? Number.POSITIVE_INFINITY
        : latestOperatingIncome / Math.abs(latestInterest)
      : null;

  return [
    evaluateMetric(
      "ROE",
      roe,
      ">= 15% pass, >= 10% warn",
      "Sustained high ROE indicates durable business economics.",
      (value) => value >= 0.15,
      (value) => value >= 0.1,
      "percent"
    ),
    evaluateMetric(
      "Debt / Equity",
      debtToEquity,
      "<= 0.5 pass, <= 1.0 warn",
      "Lower leverage supports downside resilience.",
      (value) => value <= 0.5,
      (value) => value <= 1,
      "ratio"
    ),
    evaluateMetric(
      "Operating Margin",
      operatingMargin,
      ">= 15% pass, >= 10% warn",
      "Healthy margins suggest pricing power and cost control.",
      (value) => value >= 0.15,
      (value) => value >= 0.1,
      "percent"
    ),
    evaluateMetric(
      "FCF Margin",
      fcfMargin,
      ">= 10% pass, >= 5% warn",
      "Strong free cash flow funds reinvestment and buybacks.",
      (value) => value >= 0.1,
      (value) => value >= 0.05,
      "percent"
    ),
    evaluateMetric(
      "Revenue CAGR (5Y)",
      revenueCagr,
      ">= 7% pass, >= 3% warn",
      "Revenue growth helps validate demand durability.",
      (value) => value >= 0.07,
      (value) => value >= 0.03,
      "percent"
    ),
    evaluateMetric(
      "FCF CAGR (5Y)",
      fcfCagr,
      ">= 7% pass, >= 3% warn",
      "Rising cash generation is a key Buffett-style signal.",
      (value) => value >= 0.07,
      (value) => value >= 0.03,
      "percent"
    ),
    evaluateMetric(
      "Interest Coverage",
      interestCoverage,
      ">= 8x pass, >= 4x warn",
      "High coverage means debt costs are comfortably serviceable.",
      (value) => value >= 8,
      (value) => value >= 4,
      "times"
    )
  ];
}

export function latestFiscalDate(companyFacts: SecCompanyFacts): string {
  const revenueSeries = selectAnnualSeries(companyFacts, TAGS.revenue);
  const latest = readLatest(revenueSeries);
  return latest?.end ?? new Date().toISOString().slice(0, 10);
}
