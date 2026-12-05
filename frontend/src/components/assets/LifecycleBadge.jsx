const STATUS_STYLES = {
  Available: { label: "Available", bg: "#e6f4ea", color: "#1e7e34" },
  Assigned: { label: "Assigned", bg: "#e3f0fd", color: "#1565c0" },
  AwaitingMaintenance: { label: "Awaiting Maintenance", bg: "#fff4d6", color: "#8a6100" },
  UnderMaintenance: { label: "Under Maintenance", bg: "#ffe7d1", color: "#b34700" },
  Disposed: { label: "Disposed", bg: "#e9e9ec", color: "#555" },
  Retired: { label: "Retired", bg: "#e9e9ec", color: "#555" },
};

const pill = {
  display: "inline-block",
  padding: "3px 10px",
  borderRadius: "999px",
  fontSize: "0.78rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
};

export function StatusPill({ status }) {
  const s = STATUS_STYLES[status] || { label: status, bg: "#eee", color: "#333" };
  return <span style={{ ...pill, background: s.bg, color: s.color }}>{s.label}</span>;
}

export function ConditionPill({ isNew }) {
  if (isNew === undefined || isNew === null) return <span>—</span>;
  return isNew ? (
    <span style={{ ...pill, background: "#e6f4ea", color: "#1e7e34" }}>New</span>
  ) : (
    <span style={{ ...pill, background: "#eef0f3", color: "#555" }}>Not new</span>
  );
}

export const STATUS_OPTIONS = [
  { value: "Available", label: "Available" },
  { value: "Assigned", label: "Assigned" },
  { value: "AwaitingMaintenance", label: "Awaiting Maintenance" },
  { value: "UnderMaintenance", label: "Under Maintenance" },
  { value: "Disposed", label: "Disposed (records kept)" },
];
