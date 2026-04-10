import { describe, expect, it } from "vitest";

import {
  computeBuffettRulesFromCompanyFacts,
  extractBalanceSheetPoints,
  selectAnnualSeries,
  type SecCompanyFacts
} from "../src/domain/secFacts";

const companyFacts: SecCompanyFacts = {
  facts: {
    "us-gaap": {
      SalesRevenueNet: {
        units: {
          USD: [
            { end: "2019-12-31", val: 1000, fp: "FY", form: "10-K", fy: 2019 },
            { end: "2020-12-31", val: 1200, fp: "FY", form: "10-K", fy: 2020 },
            { end: "2021-12-31", val: 1450, fp: "FY", form: "10-K", fy: 2021 },
            { end: "2022-12-31", val: 1700, fp: "FY", form: "10-K", fy: 2022 },
            { end: "2023-12-31", val: 1900, fp: "FY", form: "10-K", fy: 2023 },
            { end: "2024-12-31", val: 2200, fp: "FY", form: "10-K", fy: 2024 }
          ]
        }
      },
      NetIncomeLoss: {
        units: {
          USD: [{ end: "2024-12-31", val: 460, fp: "FY", form: "10-K", fy: 2024 }]
        }
      },
      StockholdersEquity: {
        units: {
          USD: [
            { end: "2023-12-31", val: 1300, fp: "FY", form: "10-K", fy: 2023 },
            { end: "2024-12-31", val: 1500, fp: "FY", form: "10-K", fy: 2024 }
          ]
        }
      },
      OperatingIncomeLoss: {
        units: {
          USD: [{ end: "2024-12-31", val: 530, fp: "FY", form: "10-K", fy: 2024 }]
        }
      },
      NetCashProvidedByUsedInOperatingActivities: {
        units: {
          USD: [
            { end: "2019-12-31", val: 260, fp: "FY", form: "10-K", fy: 2019 },
            { end: "2020-12-31", val: 300, fp: "FY", form: "10-K", fy: 2020 },
            { end: "2021-12-31", val: 350, fp: "FY", form: "10-K", fy: 2021 },
            { end: "2022-12-31", val: 390, fp: "FY", form: "10-K", fy: 2022 },
            { end: "2023-12-31", val: 430, fp: "FY", form: "10-K", fy: 2023 },
            { end: "2024-12-31", val: 500, fp: "FY", form: "10-K", fy: 2024 }
          ]
        }
      },
      PaymentsToAcquirePropertyPlantAndEquipment: {
        units: {
          USD: [
            { end: "2019-12-31", val: 70, fp: "FY", form: "10-K", fy: 2019 },
            { end: "2020-12-31", val: 78, fp: "FY", form: "10-K", fy: 2020 },
            { end: "2021-12-31", val: 90, fp: "FY", form: "10-K", fy: 2021 },
            { end: "2022-12-31", val: 100, fp: "FY", form: "10-K", fy: 2022 },
            { end: "2023-12-31", val: 110, fp: "FY", form: "10-K", fy: 2023 },
            { end: "2024-12-31", val: 120, fp: "FY", form: "10-K", fy: 2024 }
          ]
        }
      },
      InterestExpense: {
        units: {
          USD: [{ end: "2024-12-31", val: 40, fp: "FY", form: "10-K", fy: 2024 }]
        }
      },
      Assets: {
        units: {
          USD: [{ end: "2024-12-31", val: 3800, fp: "FY", form: "10-K", fy: 2024 }]
        }
      },
      Liabilities: {
        units: {
          USD: [{ end: "2024-12-31", val: 2100, fp: "FY", form: "10-K", fy: 2024 }]
        }
      },
      CashAndCashEquivalentsAtCarryingValue: {
        units: {
          USD: [{ end: "2024-12-31", val: 900, fp: "FY", form: "10-K", fy: 2024 }]
        }
      },
      LongTermDebt: {
        units: {
          USD: [{ end: "2024-12-31", val: 400, fp: "FY", form: "10-K", fy: 2024 }]
        }
      },
      ShortTermBorrowings: {
        units: {
          USD: [{ end: "2024-12-31", val: 90, fp: "FY", form: "10-K", fy: 2024 }]
        }
      }
    }
  }
};

describe("SEC tag fallback and mapping", () => {
  it("chooses fallback revenue tag when primary is missing", () => {
    const revenue = selectAnnualSeries(companyFacts, [
      "Revenues",
      "SalesRevenueNet",
      "RevenueFromContractWithCustomerExcludingAssessedTax"
    ]);

    expect(revenue).not.toBeNull();
    expect(revenue?.tag).toBe("SalesRevenueNet");
    expect(revenue?.entries.length).toBe(6);
  });

  it("builds balance sheet points with debt fallback", () => {
    const points = extractBalanceSheetPoints(companyFacts, 3);

    expect(points.length).toBeGreaterThan(0);
    expect(points[points.length - 1].totalDebt).toBe(490);
  });

  it("computes rule outcomes", () => {
    const rules = computeBuffettRulesFromCompanyFacts(companyFacts);

    expect(rules).toHaveLength(7);
    expect(rules.find((rule) => rule.metric === "ROE")?.status).toBe("pass");
  });
});
