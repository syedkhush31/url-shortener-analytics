import { lazy, Suspense } from "react";
import Skeleton from "./Skeleton";

// recharts is large, so the chart components load on demand and the
// landing page never downloads it.
const ClicksChartLazy = lazy(() => import("./ClicksChart"));
const DonutChartLazy = lazy(() => import("./DonutChart"));
const SparklineLazy = lazy(() => import("./Sparkline"));

export function ClicksChart(props) {
  return (
    <Suspense fallback={<Skeleton height={props.height || 240} />}>
      <ClicksChartLazy {...props} />
    </Suspense>
  );
}

export function DonutChart(props) {
  return (
    <Suspense
      fallback={
        <section className="card">
          <Skeleton width={90} height={16} />
          <Skeleton height={132} style={{ marginTop: 16 }} />
        </section>
      }
    >
      <DonutChartLazy {...props} />
    </Suspense>
  );
}

export function Sparkline(props) {
  const { width = 84, height = 24 } = props;

  return (
    <Suspense fallback={<span style={{ display: "block", width, height }} />}>
      <SparklineLazy {...props} />
    </Suspense>
  );
}
