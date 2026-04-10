import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const tooltipStyle = {
  borderRadius: "10px",
  border: "1px solid rgba(0, 0, 0, 0.14)",
  background: "rgba(248, 250, 252, 0.96)"
};

const tooltipLabelStyle = {
  color: "#0f172a",
  fontWeight: 700
};

const tooltipItemStyle = {
  color: "#0f172a"
};

export function SingleSeriesChart({
  data,
  dataKey,
  color,
  yLabel
}: {
  data: Array<Record<string, string | number>>;
  dataKey: string;
  color: string;
  yLabel?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
        <XAxis dataKey="date" tick={{ fill: "#b2bfd3", fontSize: 11 }} />
        <YAxis tick={{ fill: "#b2bfd3", fontSize: 11 }} width={70} label={yLabel} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={tooltipLabelStyle}
          itemStyle={tooltipItemStyle}
        />
        <Line type="monotone" dataKey={dataKey} stroke={color} dot={false} strokeWidth={2.5} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ComparisonChart({
  data,
  etfSymbol
}: {
  data: Array<{ date: string; indexNormalized: number; etfNormalized: number }>;
  etfSymbol: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
        <XAxis dataKey="date" tick={{ fill: "#b2bfd3", fontSize: 11 }} />
        <YAxis tick={{ fill: "#b2bfd3", fontSize: 11 }} width={62} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={tooltipLabelStyle}
          itemStyle={tooltipItemStyle}
        />
        <Legend />
        <Line
          type="monotone"
          name="SP500"
          dataKey="indexNormalized"
          stroke="#35c3a7"
          dot={false}
          strokeWidth={2.2}
        />
        <Line
          type="monotone"
          name={etfSymbol}
          dataKey="etfNormalized"
          stroke="#ff8f1f"
          dot={false}
          strokeWidth={2.2}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BalanceSheetChart({
  data
}: {
  data: Array<{ year: string; assets: number | null; liabilities: number | null; equity: number | null }>;
}) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
        <XAxis dataKey="year" tick={{ fill: "#b2bfd3", fontSize: 11 }} />
        <YAxis tick={{ fill: "#b2bfd3", fontSize: 11 }} width={70} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={tooltipLabelStyle}
          itemStyle={tooltipItemStyle}
        />
        <Legend />
        <Bar dataKey="assets" name="Assets" fill="#35c3a7" />
        <Bar dataKey="liabilities" name="Liabilities" fill="#ff8f1f" />
        <Bar dataKey="equity" name="Equity" fill="#60a5fa" />
      </BarChart>
    </ResponsiveContainer>
  );
}
