import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART } from "../config/chartColors";
import { formatDay, pluralize } from "../utils/format";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{formatDay(label)}</div>
      <div>{pluralize(payload[0].value, "click")}</div>
    </div>
  );
}

function ClicksChart({ data, height = 240 }) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />

          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            tick={{ fill: CHART.axis, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: CHART.grid }}
            minTickGap={32}
          />

          <YAxis
            allowDecimals={false}
            tick={{ fill: CHART.axis, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={44}
          />

          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: CHART.grid }}
          />

          <Line
            type="monotone"
            dataKey="clicks"
            stroke={CHART.accent}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: CHART.accent }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ClicksChart;
