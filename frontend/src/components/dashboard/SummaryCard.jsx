function SummaryCard({ title, value, color }) {
  return (
    <div className="summary-card">
      <h4>{title}</h4>

      <h2 style={{ color }}>{value}</h2>
    </div>
  );
}

export default SummaryCard;