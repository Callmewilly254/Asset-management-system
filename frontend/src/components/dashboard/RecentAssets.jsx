const assets = [
  {
    tag: "AST001",
    name: "Dell Latitude 7420",
    status: "Available",
  },
  {
    tag: "AST002",
    name: "HP EliteBook 840",
    status: "Assigned",
  },
  {
    tag: "AST003",
    name: "Canon Printer",
    status: "Maintenance",
  },
];

function RecentAssets() {
  return (
    <div className="dashboard-card">
      <h3>Recent Assets</h3>

      <table>
        <thead>
          <tr>
            <th>Asset Tag</th>
            <th>Name</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {assets.map((asset) => (
            <tr key={asset.tag}>
              <td>{asset.tag}</td>
              <td>{asset.name}</td>
              <td>{asset.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default RecentAssets;