import Skeleton from "./Skeleton";
import { formatNumber, pluralize } from "../utils/format";

function StatCard({ label, value, hint, loading }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>

      {loading ? (
        <>
          <Skeleton width={80} height={28} style={{ marginTop: 10 }} />
          <Skeleton width={110} height={12} style={{ marginTop: 10 }} />
        </>
      ) : (
        <>
          <div className="stat-value">{value}</div>
          <div className="stat-hint">{hint}</div>
        </>
      )}
    </div>
  );
}

function DashboardStats({ stats, loading }) {
  const top = stats?.top_link;

  return (
    <div className="stats-grid">
      <StatCard
        label="Total links"
        loading={loading}
        value={formatNumber(stats?.total_links)}
        hint={`${formatNumber(stats?.active_links)} active`}
      />

      <StatCard
        label="Total clicks"
        loading={loading}
        value={formatNumber(stats?.total_clicks)}
        hint="All time"
      />

      <StatCard
        label="Clicks today"
        loading={loading}
        value={formatNumber(stats?.clicks_today)}
        hint="Since midnight"
      />

      <StatCard
        label="Top link"
        loading={loading}
        value={
          top ? (
            <span className="stat-value-text" title={top.title || top.short_code}>
              {top.title || top.short_code}
            </span>
          ) : (
            "—"
          )
        }
        hint={top ? pluralize(top.clicks, "click") : "No clicks yet"}
      />
    </div>
  );
}

export default DashboardStats;
