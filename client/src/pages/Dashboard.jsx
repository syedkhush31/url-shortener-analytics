import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { FiSearch, FiX, FiLink, FiAlertCircle } from "react-icons/fi";
import { Link } from "react-router-dom";
import DashboardStats from "../components/DashboardStats";
import ClicksChart from "../components/ClicksChart";
import UrlList, { UrlListSkeleton } from "../components/UrlList";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import Skeleton from "../components/Skeleton";
import { BRAND } from "../config/brand";
import {
  deleteUrl,
  getAllUrls,
  getErrorMessage,
  getStats,
} from "../services/api";
import { copyText } from "../utils/clipboard";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [urls, setUrls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    try {
      const [statsData, urlsData] = await Promise.all([
        getStats(),
        getAllUrls(),
      ]);

      setStats(statsData);
      setUrls(urlsData);
      setError("");
    } catch (err) {
      console.error(err);
      // Keep showing existing data if a background refresh fails
      if (!silent) setError(getErrorMessage(err, "Could not load your links."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = `Dashboard · ${BRAND}`;

    const initialLoad = async () => {
      await load();
    };

    initialLoad();

    // Refresh quietly when the user comes back to the tab
    const onVisible = () => {
      if (document.visibilityState === "visible") load({ silent: true });
    };

    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const visibleUrls = useMemo(() => {
    const query = search.toLowerCase().trim();

    const filtered = urls.filter((url) => {
      if (status !== "all" && url.status !== status) return false;
      if (!query) return true;

      return [url.title, url.original_url, url.short_code, url.custom_alias]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "oldest") return a.id - b.id;
      if (sortBy === "clicks") return b.clicks - a.clicks;
      return b.id - a.id;
    });
  }, [urls, search, status, sortBy]);

  const confirmDelete = async () => {
    setDeleting(true);

    try {
      await deleteUrl(toDelete.id);
      toast.success("Link deleted");
      setToDelete(null);
      await load({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the link."));
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = search.trim() !== "" || status !== "all";

  return (
    <main className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      {error ? (
        <div className="error-card">
          <FiAlertCircle size={20} />
          <div>
            <strong>{error}</strong>
            <p>Check that the server is running, then try again.</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setLoading(true);
              load();
            }}
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <DashboardStats stats={stats} loading={loading} />

          <section className="card chart-card">
            <div className="card-header">
              <h2>Clicks</h2>
              <span className="muted">Last 30 days</span>
            </div>

            {loading ? (
              <Skeleton height={240} />
            ) : (
              <ClicksChart data={stats?.clicks_by_day || []} />
            )}
          </section>

          <section className="links-section">
            <div className="section-header">
              <h2>Links</h2>
            </div>

            {(loading || urls.length > 0) && (
              <div className="toolbar">
                <div className="search-box">
                  <FiSearch size={16} className="search-icon" />

                  <input
                    type="text"
                    placeholder="Search links"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search links"
                  />

                  {search && (
                    <button
                      type="button"
                      className="search-clear"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                    >
                      <FiX size={14} />
                    </button>
                  )}
                </div>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  aria-label="Filter by status"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="disabled">Disabled</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort links"
                >
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="clicks">Most clicks</option>
                </select>
              </div>
            )}

            {loading ? (
              <UrlListSkeleton />
            ) : urls.length === 0 ? (
              <div className="table-card">
                <EmptyState
                  icon={<FiLink size={22} />}
                  title="No links yet"
                  action={
                    <Link to="/" className="btn btn-primary btn-sm">
                      Shorten a link
                    </Link>
                  }
                >
                  Create your first short link to start tracking clicks.
                </EmptyState>
              </div>
            ) : visibleUrls.length === 0 ? (
              <div className="table-card">
                <EmptyState
                  icon={<FiSearch size={22} />}
                  title="No matching links"
                  action={
                    filtersActive && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setSearch("");
                          setStatus("all");
                        }}
                      >
                        Clear filters
                      </button>
                    )
                  }
                >
                  Try a different search or status filter.
                </EmptyState>
              </div>
            ) : (
              <UrlList
                urls={visibleUrls}
                onCopy={(url) => copyText(url.short_url, "Short link copied")}
                onDelete={setToDelete}
              />
            )}
          </section>
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this link?"
          message={`${toDelete.short_url} will stop working and its ${toDelete.clicks} recorded clicks will be removed. This can't be undone.`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </main>
  );
}

export default Dashboard;
