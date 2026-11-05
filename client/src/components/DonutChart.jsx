import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { CHART } from "../config/chartColors";
import { formatNumber, pluralize } from "../utils/format";

const MAX_SLICES = CHART.series.length;

// Keep the top slices and fold the rest into "Other" so the palette
// stays at accent + grays.
const prepare = (items) => {
  if (items.length <= MAX_SLICES) return items;

  const head = items.slice(0, MAX_SLICES - 1);
  const otherClicks = items
    .slice(MAX_SLICES - 1)
    .reduce((sum, item) => sum + item.clicks, 0);

  return [...head, { name: "Other", clicks: otherClicks }];
};

const capitalizeFirst = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

function SliceTooltip({ active, payload, capitalize }) {
  if (!active || !payload?.length) return null;

  const { name, clicks } = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">
        {capitalize ? capitalizeFirst(name) : name}
      </div>
      <div>{pluralize(clicks, "click")}</div>
    </div>
  );
}

// `capitalize` is for lowercase labels such as "desktop"; names like
// "macOS" or "iOS" must keep their own casing.
function DonutChart({ title, items, capitalize = false }) {
  const label = (name) => (capitalize ? capitalizeFirst(name) : name);
  const data = prepare(items);
  const total = data.reduce((sum, item) => sum + item.clicks, 0);

  return (
    <section className="card">
      <div className="card-header">
        <h2>{title}</h2>
      </div>

      {total === 0 ? (
        <p className="muted chart-empty">No data yet</p>
      ) : (
        <div className="donut-layout">
          <PieChart width={132} height={132}>
            <Pie
              data={data}
              dataKey="clicks"
              nameKey="name"
              innerRadius={42}
              outerRadius={64}
              stroke="#ffffff"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((item, index) => (
                <Cell key={item.name} fill={CHART.series[index]} />
              ))}
            </Pie>
            <Tooltip content={<SliceTooltip capitalize={capitalize} />} />
          </PieChart>

          <ul className="legend">
            {data.map((item, index) => (
              <li key={item.name}>
                <span
                  className="legend-swatch"
                  style={{ background: CHART.series[index] }}
                />
                <span className="legend-name">{label(item.name)}</span>
                <span className="legend-value">
                  {Math.round((item.clicks / total) * 100)}%
                </span>
                <span className="sr-only">{formatNumber(item.clicks)} clicks</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default DonutChart;
