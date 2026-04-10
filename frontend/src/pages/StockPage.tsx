import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type {
  BalanceSheetResponse,
  RangeOption,
  StockBuffettAnalysisResponse,
  StockPriceResponse
} from "@investing/shared";

import { apiClient } from "../api/client";
import { BuffettRulesTable } from "../components/BuffettRulesTable";
import { BalanceSheetChart, SingleSeriesChart } from "../components/Charts";
import { KpiCard } from "../components/KpiCard";
import { StockPicker } from "../components/StockPicker";
import { toBalanceSheetBars, toPriceCloseSeries } from "../utils/chartTransforms";
import { formatCompactCurrency } from "../utils/format";

export function StockPage() {
  const navigate = useNavigate();
  const { symbol = "GOOG" } = useParams();
  const normalizedSymbol = symbol.toUpperCase();

  const [tickerInput, setTickerInput] = useState(normalizedSymbol);
  const [range, setRange] = useState<RangeOption>("1Y");
  const [price, setPrice] = useState<StockPriceResponse | null>(null);
  const [balanceSheet, setBalanceSheet] = useState<BalanceSheetResponse | null>(null);
  const [analysis, setAnalysis] = useState<StockBuffettAnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTickerInput(normalizedSymbol);
  }, [normalizedSymbol]);

  useEffect(() => {
    let active = true;
    setError(null);

    Promise.all([
      apiClient.getStockPrice(normalizedSymbol, range),
      apiClient.getBalanceSheet(normalizedSymbol, 8),
      apiClient.getBuffettAnalysis(normalizedSymbol)
    ])
      .then(([priceResponse, balanceSheetResponse, analysisResponse]) => {
        if (!active) {
          return;
        }

        setPrice(priceResponse);
        setBalanceSheet(balanceSheetResponse);
        setAnalysis(analysisResponse);
      })
      .catch((requestError) => {
        if (!active) {
          return;
        }

        setError((requestError as Error).message);
      });

    return () => {
      active = false;
    };
  }, [normalizedSymbol, range]);

  const priceSeries = useMemo(() => (price ? toPriceCloseSeries(price.points) : []), [price]);
  const bsSeries = useMemo(
    () => (balanceSheet ? toBalanceSheetBars(balanceSheet.points) : []),
    [balanceSheet]
  );

  const latestBalance = balanceSheet?.points[balanceSheet.points.length - 1] ?? null;

  return (
    <>
      <section className="card stock-header-card">
        <div className="section-title">
          <h2>Stock Analysis: {normalizedSymbol}</h2>
          <div className="controls">
            <label htmlFor="stock-range">Range</label>
            <select
              id="stock-range"
              value={range}
              onChange={(event) => setRange(event.target.value as RangeOption)}
            >
              <option value="1M">1M</option>
              <option value="3M">3M</option>
              <option value="1Y">1Y</option>
              <option value="5Y">5Y</option>
            </select>
          </div>
        </div>

        <StockPicker
          value={tickerInput}
          onChange={setTickerInput}
          onSelect={(selectedSymbol) => navigate(`/stock/${selectedSymbol}`)}
        />

        {error ? <p className="error" style={{ marginTop: "0.8rem" }}>{error}</p> : null}
      </section>

      <section className="grid grid-3">
        <KpiCard
          label="Latest Assets"
          value={formatCompactCurrency(latestBalance?.assets ?? null)}
          subtitle={latestBalance ? `FY ${latestBalance.fiscalYear}` : "No balance data"}
        />
        <KpiCard
          label="Latest Equity"
          value={formatCompactCurrency(latestBalance?.equity ?? null)}
          subtitle={latestBalance ? `FY ${latestBalance.fiscalYear}` : "No balance data"}
        />
        <KpiCard
          label="Latest Debt"
          value={formatCompactCurrency(latestBalance?.totalDebt ?? null)}
          subtitle={latestBalance ? `FY ${latestBalance.fiscalYear}` : "No balance data"}
        />
      </section>

      <section className="card">
        <div className="section-title">
          <h2>{normalizedSymbol} Price Trend</h2>
        </div>
        {price ? (
          <SingleSeriesChart data={priceSeries} dataKey="close" color="#ff8f1f" />
        ) : (
          <p className="muted">Loading price chart...</p>
        )}
      </section>

      <section className="card">
        <div className="section-title">
          <h2>Balance Sheet (Annual)</h2>
        </div>
        {balanceSheet ? (
          <BalanceSheetChart data={bsSeries} />
        ) : (
          <p className="muted">Loading balance sheet chart...</p>
        )}
      </section>

      <section className="card">
        <div className="section-title">
          <h2>Buffett-Style Rule Engine</h2>
          {analysis ? <p className="muted">As of {analysis.asOf}</p> : null}
        </div>

        {analysis ? (
          <BuffettRulesTable rules={analysis.rules} />
        ) : (
          <p className="muted">Loading rule analysis...</p>
        )}
      </section>
    </>
  );
}
