import type { ReactNode } from "react";

export function KpiCard({
  label,
  value,
  subtitle,
  badge
}: {
  label: string;
  value: string;
  subtitle?: string;
  badge?: ReactNode;
}) {
  return (
    <section className="card">
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">{value}</p>
      {subtitle ? <p className="kpi-sub">{subtitle}</p> : null}
      {badge ? <div style={{ marginTop: "0.65rem" }}>{badge}</div> : null}
    </section>
  );
}
