import type { MarketHeatState } from "@investing/shared";

export function SignalPill({ state }: { state: MarketHeatState }) {
  return (
    <span className={`state-pill state-${state}`} data-testid="signal-pill">
      {state}
    </span>
  );
}
