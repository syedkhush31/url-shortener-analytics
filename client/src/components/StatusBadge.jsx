const LABELS = {
  active: "Active",
  expired: "Expired",
  disabled: "Disabled",
};

function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      <span className="badge-dot" />
      {LABELS[status] || status}
    </span>
  );
}

export default StatusBadge;
