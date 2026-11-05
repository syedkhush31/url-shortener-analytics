import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCopy,
  FiEdit2,
  FiExternalLink,
  FiPower,
  FiTrash2,
} from "react-icons/fi";
import StatusBadge from "../components/StatusBadge";
import { ClicksChart, DonutChart } from "../components/charts";
import BarList from "../components/BarList";
import RecentClicks from "../components/RecentClicks";
import QrCard from "../components/QrCard";
import SegmentedControl from "../components/SegmentedControl";
import ConfirmDialog from "../components/ConfirmDialog";
import EditLinkModal from "../components/EditLinkModal";
import EmptyState from "../components/EmptyState";
import Skeleton from "../components/Skeleton";
import { BRAND } from "../config/brand";
import {
  deleteUrl,
  getAnalytics,
  getErrorMessage,
  getUrl,
  updateUrl,
} from "../services/api";
import { copyText } from "../utils/clipboard";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  getCountryName,
  getHostname,
  pluralize,
  stripProtocol,
} from "../utils/format";

const RANGES = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "all", label: "All time" },
];

function StatBox({ label, value, hint, loading }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>

      {loading ? (
        <>
          <Skeleton width={70} height={28} style={{ marginTop: 10 }} />
          <Skeleton width={90} height={12} style={{ marginTop: 10 }} />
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

function LinkDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [link, setLink] = useState(null);
  const [linkError, setLinkError] = useState(null);
  const [loading, setLoading] = useState(true);

  const [range, setRange] = useState("7d");
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadLink = useCallback(async () => {
    try {
      setLink(await getUrl(id));
      setLinkError(null);
    } catch (err) {
      console.error(err);
      setLinkError({
        notFound: err?.response?.status === 404 || err?.response?.status === 400,
        message: getErrorMessage(err, "Could not load this link."),
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const run = async () => {
      await loadLink();
    };

    run();
  }, [loadLink]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setAnalyticsLoading(true);

      try {
        const data = await getAnalytics(id, range);
        if (!cancelled) setAnalytics(data);
      } catch (err) {
        console.error(err);
        if (!cancelled) setAnalytics(null);
      } finally {
        if (!cancelled) setAnalyticsLoading(false);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [id, range]);

  useEffect(() => {
    if (link) {
      document.title = `${link.title || getHostname(link.original_url)} · ${BRAND}`;
    }
  }, [link]);

  const toggleActive = async () => {
    setBusy(true);

    try {
      const updated = await updateUrl(link.id, { is_active: !link.is_active });
      setLink((current) => ({ ...current, ...updated }));
      toast.success(updated.is_active ? "Link enabled" : "Link disabled");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the link."));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);

    try {
      await deleteUrl(link.id);
      toast.success("Link deleted");
      navigate("/dashboard");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the link."));
      setBusy(false);
    }
  };

  if (!loading && linkError) {
    return (
      <main className="page">
        <Link to="/dashboard" className="back-link">
          <FiArrowLeft size={16} />
          Dashboard
        </Link>

        {linkError.notFound ? (
          <div className="card">
            <EmptyState
              icon={<FiAlertCircle size={22} />}
              title="Link not found"
              action={
                <Link to="/dashboard" className="btn btn-secondary btn-sm">
                  Back to dashboard
                </Link>
              }
            >
              It may have been deleted.
            </EmptyState>
          </div>
        ) : (
          <div className="error-card">
            <FiAlertCircle size={20} />
            <div>
              <strong>{linkError.message}</strong>
              <p>Check that the server is running, then try again.</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setLoading(true);
                loadLink();
              }}
            >
              Retry
            </button>
          </div>
        )}
      </main>
    );
  }

  const noClicks = analytics && analytics.totals.clicks === 0;

  return (
    <main className="page">
      <Link to="/dashboard" className="back-link">
        <FiArrowLeft size={16} />
        Dashboard
      </Link>

      {/* Header */}
      <header className="detail-header">
        {loading ? (
          <div style={{ flex: 1 }}>
            <Skeleton width="45%" height={28} />
            <Skeleton width="65%" height={14} style={{ marginTop: 12 }} />
          </div>
        ) : (
          <div className="detail-title">
            <div className="detail-title-row">
              <h1>{link.title || getHostname(link.original_url)}</h1>
              <StatusBadge status={link.status} />
            </div>

            <div className="detail-short">
              <a href={link.short_url} target="_blank" rel="noreferrer">
                {stripProtocol(link.short_url)}
              </a>

              <button
                type="button"
                className="icon-btn"
                aria-label="Copy short URL"
                title="Copy short URL"
                onClick={() => copyText(link.short_url, "Short link copied")}
              >
                <FiCopy size={16} />
              </button>
            </div>

            <a
              className="detail-dest"
              href={link.original_url}
              target="_blank"
              rel="noreferrer"
              title={link.original_url}
            >
              <span className="detail-dest-text">{link.original_url}</span>
              <FiExternalLink size={14} />
            </a>

            <div className="detail-meta">
              Created {formatDate(link.created_at)}
              {link.expires_at && (
                <>
                  {" · "}
                  {link.status === "expired" ? "Expired" : "Expires"}{" "}
                  {formatDateTime(link.expires_at)}
                </>
              )}
            </div>
          </div>
        )}

        {!loading && (
          <div className="detail-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setEditing(true)}
              disabled={busy}
            >
              <FiEdit2 size={16} />
              Edit
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={toggleActive}
              disabled={busy}
            >
              <FiPower size={16} />
              {link.is_active ? "Disable" : "Enable"}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm btn-danger-text"
              onClick={() => setConfirmingDelete(true)}
              disabled={busy}
            >
              <FiTrash2 size={16} />
              Delete
            </button>
          </div>
        )}
      </header>

      {/* Totals */}
      <div className="stats-grid">
        <StatBox
          label="Total clicks"
          loading={loading}
          value={formatNumber(link?.clicks)}
          hint="All time"
        />
        <StatBox
          label="Last 7 days"
          loading={loading}
          value={formatNumber(link?.clicks_7d)}
          hint={`${formatNumber(link?.clicks_30d)} in 30 days`}
        />
        <StatBox
          label="Unique visitors"
          loading={loading}
          value={formatNumber(link?.unique_visitors)}
          hint="Distinct devices"
        />
        <StatBox
          label="Last click"
          loading={loading}
          value={
            <span className="stat-value-text">
              {link?.last_clicked_at
                ? new Date(link.last_clicked_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
            </span>
          }
          hint={
            link?.last_clicked_at
              ? new Date(link.last_clicked_at).toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })
              : "No clicks yet"
          }
        />
      </div>

      {/* Clicks over time */}
      <section className="card chart-card">
        <div className="card-header card-header-controls">
          <div>
            <h2>Clicks over time</h2>
            {analytics && (
              <span className="muted">
                {pluralize(analytics.totals.clicks, "click")}
              </span>
            )}
          </div>

          <SegmentedControl
            label="Date range"
            options={RANGES}
            value={range}
            onChange={setRange}
          />
        </div>

        {analyticsLoading ? (
          <Skeleton height={240} />
        ) : !analytics ? (
          <p className="muted chart-empty">Could not load analytics.</p>
        ) : noClicks ? (
          <EmptyState title="No clicks yet">
            Clicks will show up here once someone opens this link.
          </EmptyState>
        ) : (
          <ClicksChart data={analytics.clicks_by_day} />
        )}
      </section>

      {/* Referrers, countries + QR */}
      <div className="detail-grid">
        {analyticsLoading ? (
          [0, 1].map((i) => (
            <section className="card" key={i}>
              <Skeleton width={120} height={16} />
              <Skeleton height={14} style={{ marginTop: 20 }} />
              <Skeleton height={14} style={{ marginTop: 20 }} />
              <Skeleton height={14} style={{ marginTop: 20 }} />
            </section>
          ))
        ) : (
          <>
            <BarList
              title="Top referrers"
              items={analytics?.top_referrers || []}
              emptyText="No clicks in this period"
            />

            <BarList
              title="Top countries"
              items={analytics?.top_countries || []}
              emptyText="No clicks in this period"
              formatName={getCountryName}
            />
          </>
        )}

        <section className="card qr-card">
          <div className="card-header">
            <h2>QR code</h2>
          </div>

          {loading ? (
            <Skeleton width={160} height={160} />
          ) : (
            <QrCard link={link} />
          )}
        </section>
      </div>

      {/* Breakdowns */}
      <div className="donut-grid">
        {analyticsLoading ? (
          [0, 1, 2].map((i) => (
            <section className="card" key={i}>
              <Skeleton width={90} height={16} />
              <Skeleton height={132} style={{ marginTop: 16 }} />
            </section>
          ))
        ) : (
          <>
            <DonutChart
              title="Devices"
              items={analytics?.devices || []}
              capitalize
            />
            <DonutChart title="Browsers" items={analytics?.browsers || []} />
            <DonutChart
              title="Operating systems"
              items={analytics?.operating_systems || []}
            />
          </>
        )}
      </div>

      {/* Latest clicks (not affected by the date range) */}
      <div className="recent-wrap">
        <RecentClicks key={id} urlId={id} />
      </div>

      {editing && link && (
        <EditLinkModal
          link={link}
          onClose={() => setEditing(false)}
          onSaved={(updated) => {
            setLink((current) => ({ ...current, ...updated }));
            setEditing(false);
          }}
        />
      )}

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this link?"
          message={`${link.short_url} will stop working and its ${link.clicks} recorded clicks will be removed. This can't be undone.`}
          busy={busy}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </main>
  );
}

export default LinkDetails;
