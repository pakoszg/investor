import type { BuffettRuleOutcome } from "@investing/shared";

export function BuffettRulesTable({ rules }: { rules: BuffettRuleOutcome[] }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Metric</th>
          <th>Value</th>
          <th>Threshold</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {rules.map((rule) => (
          <tr key={rule.metric}>
            <td>{rule.metric}</td>
            <td>{rule.formattedValue}</td>
            <td className="muted">{rule.threshold}</td>
            <td>
              <span className={`state-pill state-${rule.status === "pass" ? "oversold" : rule.status === "warn" ? "neutral" : "overbought"}`}>
                {rule.status}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
