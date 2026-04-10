import { useEffect, useMemo, useState } from "react";

import type { BuffettIndicatorResponse, MarketSignalsResponse } from "@investing/shared";

import { apiClient } from "../api/client";
import { KpiCard } from "../components/KpiCard";
import { SignalPill } from "../components/SignalPill";

export function DashboardPage() {
  const [signals, setSignals] = useState<MarketSignalsResponse | null>(null);
  const [buffett, setBuffett] = useState<BuffettIndicatorResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);

    Promise.all([apiClient.getSp500Signals(), apiClient.getBuffettIndicator()])
      .then(([signalsResponse, buffettResponse]) => {
        if (!active) {
          return;
        }

        setSignals(signalsResponse);
        setBuffett(buffettResponse);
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
  }, []);

  const summary = useMemo(() => {
    if (!signals) {
      return { overbought: 0, oversold: 0 };
    }

    return {
      overbought: signals.overboughtSignals,
      oversold: signals.oversoldSignals
    };
  }, [signals]);

  return (
    <>
      <section className="grid grid-3">
        <KpiCard
          label="S&P 500 Market Heat"
          value={signals ? signals.state.toUpperCase() : "Loading..."}
          subtitle={signals ? `As of ${signals.asOf}` : "Fetching latest indicators"}
          badge={signals ? <SignalPill state={signals.state} /> : undefined}
        />

        <KpiCard
          label="Buffett Indicator"
          value={buffett ? `${buffett.ratio.toFixed(2)}%` : "Loading..."}
          subtitle={
            buffett
              ? `${buffett.band.toUpperCase()} | As of ${buffett.asOf}`
              : "Market cap to GDP ratio"
          }
        />

        <KpiCard
          label="Signal Balance"
          value={`${summary.overbought} / ${summary.oversold}`}
          subtitle="Overbought / Oversold triggered metrics"
        />
      </section>

      <section className="card">
        <div className="section-title">
          <h2>Current S&P 500 Signal Breakdown</h2>
        </div>

        {error ? <p className="error">{error}</p> : null}

        {signals ? (
          <div>
            {Object.values(signals.metrics).map((metric) => (
              <div key={metric.name} className="metric-row">
                <div>
                  <div>{metric.name}</div>
                  <div className="muted">{metric.threshold}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div>{metric.value.toFixed(2)}</div>
                  <SignalPill state={metric.signal} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">Loading signal panel...</p>
        )}
      </section>
    </>
  );
}
