import { formatNumber } from "../utils/format";

// Ranked list with a thin bar per row (top referrers, top countries)
function BarList({ title, items, emptyText, formatName = (name) => name }) {
  const max = items.reduce((m, item) => Math.max(m, item.clicks), 0);

  return (
    <section className="card">
      <div className="card-header">
        <h2>{title}</h2>
      </div>

      {items.length === 0 ? (
        <p className="muted chart-empty">{emptyText}</p>
      ) : (
        <ul className="bar-list">
          {items.map((item) => (
            <li key={item.name}>
              <div className="bar-row">
                <span className="bar-name">{formatName(item.name)}</span>
                <span className="bar-count">{formatNumber(item.clicks)}</span>
              </div>

              <div className="bar-track">
                <div
                  className="bar-fill"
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

export default BarList;
