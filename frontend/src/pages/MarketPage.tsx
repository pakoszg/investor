import { useEffect, useMemo, useState } from "react";

import type { MarketCompareResponse, MarketSeriesResponse, MarketSignalsResponse, RangeOption } from "@investing/shared";

import { apiClient } from "../api/client";
import { ComparisonChart, SingleSeriesChart } from "../components/Charts";
import { SignalPill } from "../components/SignalPill";
import { toSingleLineSeries } from "../utils/chartTransforms";

export function MarketPage() {
  const [range, setRange] = useState<RangeOption>("1Y");
  const [sp500, setSp500] = useState<MarketSeriesResponse | null>(null);
  const [comparison, setComparison] = useState<MarketCompareResponse | null>(null);
  const [signals, setSignals] = useState<MarketSignalsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);

    Promise.all([
      apiClient.getSp500(range),
      apiClient.compareSp500VsEtf(range, "SPY"),
      apiClient.getSp500Signals()
    ])
      .then(([seriesResponse, compareResponse, signalResponse]) => {
        if (!active) {
          return;
        }

        setSp500(seriesResponse);
        setComparison(compareResponse);
        setSignals(signalResponse);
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
  }, [range]);

  const sp500Chart = useMemo(() => (sp500 ? toSingleLineSeries(sp500.points) : []), [sp500]);

  return (
    <>
      <section className="card">
        <div className="section-title">
          <h2>S&P 500 Trend</h2>
          <div className="controls">
            <label htmlFor="range">Range</label>
            <select
              id="range"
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

        {error ? <p className="error">{error}</p> : null}

        {sp500 ? (
          <SingleSeriesChart data={sp500Chart} dataKey="value" color="#35c3a7" />
        ) : (
          <p className="muted">Loading SP500 chart...</p>
        )}
      </section>

      <section className="card">
        <div className="section-title">
          <h2>SP500 vs SPY (Normalized)</h2>
          {signals ? <SignalPill state={signals.state} /> : null}
        </div>

        {comparison ? (
          <ComparisonChart data={comparison.points} etfSymbol={comparison.etf} />
        ) : (
          <p className="muted">Loading comparison chart...</p>
        )}
      </section>

      <section className="card">
        <div className="section-title">
          <h2>Overbought/Oversold Panel</h2>
          {signals ? (
            <p className="muted">
              {signals.overboughtSignals} overbought, {signals.oversoldSignals} oversold
            </p>
          ) : null}
        </div>

        {signals ? (
          Object.values(signals.metrics).map((metric) => (
            <div className="metric-row" key={metric.name}>
              <div>
                <div>{metric.name}</div>
                <div className="muted">{metric.note}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div>{metric.value.toFixed(2)}</div>
                <SignalPill state={metric.signal} />
              </div>
            </div>
          ))
        ) : (
          <p className="muted">Loading signal details...</p>
        )}
      </section>
    </>
  );
}
