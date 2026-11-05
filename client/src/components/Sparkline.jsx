import { LineChart, Line } from "recharts";
import { CHART } from "../config/chartColors";

function Sparkline({ values = [], width = 84, height = 24 }) {
  const data = values.map((clicks, index) => ({ index, clicks }));

  return (
    <LineChart
      width={width}
      height={height}
      data={data}
      margin={{ top: 3, right: 2, bottom: 3, left: 2 }}
      aria-hidden="true"
    >
      <Line
        type="monotone"
        dataKey="clicks"
        stroke={CHART.sparkline}
        strokeWidth={1.5}
        dot={false}
        isAnimationActive={false}
      />
    </LineChart>
  );
}

export default Sparkline;
