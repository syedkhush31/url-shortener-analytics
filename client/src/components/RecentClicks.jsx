import { useEffect, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import EmptyState from "./EmptyState";
import Skeleton from "./Skeleton";
import { getClicks } from "../services/api";
import { formatClickTime, formatDevice, formatLocation } from "../utils/format";

const PAGE_SIZE = 10;

// Last 50 clicks for a link, 10 per page
// The parent passes key={urlId}, so the page resets when the link changes.
function RecentClicks({ urlId }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setLoading(true);

      try {
        const result = await getClicks(urlId, page, PAGE_SIZE);

        if (!cancelled) {
          setData(result);
          setFailed(false);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [urlId, page]);

  const rows = data?.clicks || [];
  const totalPages = data?.total_pages || 1;

  return (
    <section className="card recent-card">
      <div className="card-header">
        <h2>Recent clicks</h2>
        {data && data.total > 0 && (
          <span className="muted">Latest {data.total}</span>
        )}
      </div>

      {failed ? (
        <p className="muted chart-empty">Could not load recent clicks.</p>
      ) : loading && !data ? (
        <div>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={16} style={{ marginBottom: 18 }} />
          ))}
        </div>
      ) : rows.length === 0 && data?.total === 0 ? (
        <EmptyState title="No clicks yet">
          Each click on this link will be listed here.
        </EmptyState>
      ) : (
        <>
          <div className="table-scroll">
            <table className="clicks-table" aria-busy={loading}>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Location</th>
                  <th>Device</th>
                  <th>Browser</th>
                  <th>OS</th>
                  <th>Referrer</th>
                </tr>
              </thead>

              <tbody className={loading ? "is-loading" : ""}>
                {rows.map((click) => (
                  <tr key={click.id}>
                    <td className="nowrap">{formatClickTime(click.clicked_at)}</td>
                    <td>{formatLocation(click)}</td>
                    <td>{formatDevice(click)}</td>
                    <td>{click.browser || "Unknown"}</td>
                    <td>{click.os || "Unknown"}</td>
                    <td className="muted">{click.referrer || "Direct"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <span className="muted">
                Page {page} of {totalPages}
              </span>

              <div className="pagination-buttons">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page <= 1 || loading}
                >
                  <FiChevronLeft size={16} />
                  Previous
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= totalPages || loading}
                >
                  Next
                  <FiChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default RecentClicks;
