import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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

// One rounded bar per day; the busiest day is picked out in the full accent.
function ClicksChart({ data, height = 240 }) {
  const peak = Math.max(...data.map((day) => day.clicks), 1);

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart barCategoryGap="22%" data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />

          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            tick={{ fill: CHART.axis, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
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
            cursor={{ fill: CHART.grid, fillOpacity: 0.5 }}
          />

          <Bar dataKey="clicks" radius={8} maxBarSize={26} minPointSize={3} isAnimationActive={false}>
            {data.map((day) => (
              <Cell key={day.date} fill={day.clicks === peak ? CHART.accent : CHART.bar} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ClicksChart;
