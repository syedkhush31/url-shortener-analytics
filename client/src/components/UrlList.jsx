import { Link } from "react-router-dom";
import { FiCopy, FiTrash2, FiExternalLink } from "react-icons/fi";
import StatusBadge from "./StatusBadge";
import { Sparkline } from "./charts";
import Skeleton from "./Skeleton";
import {
  formatDate,
  formatNumber,
  getExpiryText,
  getHostname,
  stripProtocol,
} from "../utils/format";

export function UrlListSkeleton({ rows = 5 }) {
  return (
    <div className="table-card">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="skeleton-row" key={i}>
          <div style={{ flex: 1 }}>
            <Skeleton width="40%" height={14} />
            <Skeleton width="65%" height={12} style={{ marginTop: 8 }} />
          </div>
          <Skeleton width={64} height={20} />
        </div>
      ))}
    </div>
  );
}

function UrlList({ urls, onCopy, onDelete }) {
  return (
    <div className="table-card">
      <table className="links-table">
        <thead>
          <tr>
            <th>Link</th>
            <th className="status-col">Status</th>
            <th className="num">Clicks</th>
            <th className="hide-md">Last 7 days</th>
            <th className="hide-sm">Created</th>
            <th className="actions-col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {urls.map((url) => {
            const expiry = getExpiryText(url);

            return (
              <tr key={url.id}>
                <td className="link-col">
                  <Link to={`/links/${url.id}`} className="link-title">
                    {url.title || getHostname(url.original_url)}
                  </Link>

                  <div className="link-meta">
                    <a
                      href={url.short_url}
                      target="_blank"
                      rel="noreferrer"
                      className="short-link"
                    >
                      {stripProtocol(url.short_url)}
                    </a>
                    <span className="link-arrow">→</span>
                    <span className="link-destination" title={url.original_url}>
                      {stripProtocol(url.original_url)}
                    </span>
                  </div>

                  <div className="mobile-status">
                    <StatusBadge status={url.status} />
                    {expiry && <span className="cell-note">{expiry}</span>}
                  </div>
                </td>

                <td className="status-col">
                  <StatusBadge status={url.status} />
                  {expiry && <div className="cell-note">{expiry}</div>}
                </td>

                <td className="num">{formatNumber(url.clicks)}</td>

                <td className="hide-md">
                  <Sparkline values={url.sparkline} />
                </td>

                <td className="hide-sm muted">{formatDate(url.created_at)}</td>

                <td className="actions-col">
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      title="Copy short URL"
                      aria-label="Copy short URL"
                      onClick={() => onCopy(url)}
                    >
                      <FiCopy size={16} />
                    </button>

                    <a
                      className="icon-btn hide-sm"
                      href={url.original_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open destination"
                      aria-label="Open destination"
                    >
                      <FiExternalLink size={16} />
                    </a>

                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      title="Delete link"
                      aria-label="Delete link"
                      onClick={() => onDelete(url)}
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default UrlList;
