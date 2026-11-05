import { formatNumber } from "../utils/format";

function ReferrerList({ items }) {
  const max = items.reduce((m, item) => Math.max(m, item.clicks), 0);

  return (
    <section className="card">
      <div className="card-header">
        <h2>Top referrers</h2>
      </div>

      {items.length === 0 ? (
        <p className="muted chart-empty">No clicks in this period</p>
      ) : (
        <ul className="referrer-list">
          {items.map((item) => (
            <li key={item.name}>
              <div className="referrer-row">
                <span className="referrer-name">{item.name}</span>
                <span className="referrer-count">{formatNumber(item.clicks)}</span>
              </div>

              <div className="referrer-track">
                <div
                  className="referrer-bar"
                  style={{ width: `${(item.clicks / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ReferrerList;
