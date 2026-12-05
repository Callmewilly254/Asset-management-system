import { StatusPill, ConditionPill } from "./LifecycleBadge";

const CAN_DISPOSE = ["Available", "AwaitingMaintenance", "UnderMaintenance"];

function AssetRow({
  asset,
  onEdit,
  onDelete,
  onHistory,
  onQueue,
  onDispose,
  showActions = true,
}) {
  const disposed = asset.status === "Disposed";

  return (
    <tr style={disposed ? { opacity: 0.7 } : undefined}>
      <td>{asset.name}</td>
      <td>{asset.categoryName}</td>
      <td>{asset.serialNumber}</td>
      <td>
        <ConditionPill isNew={asset.isNew} />
      </td>
      <td>
        <StatusPill status={asset.status} />
        {disposed && (
          <div style={{ fontSize: "0.75rem", color: "#666", marginTop: 4 }}>
            {asset.disposedAt ? new Date(asset.disposedAt).toLocaleDateString() : ""}
            {asset.disposalReason ? ` - ${asset.disposalReason}` : ""}
          </div>
        )}
      </td>
      <td>{new Date(asset.dateAdded).toLocaleDateString()}</td>
      {showActions && (
        <td>
          {!disposed && (
            <button className="table-btn edit" onClick={() => onEdit(asset)}>
              Edit
            </button>
          )}
          <button className="table-btn" style={{ background: "#2f3b4c", color: "#fff" }} onClick={() => onHistory(asset)}>
            History
          </button>
          {asset.status === "Available" && (
            <button className="table-btn" style={{ background: "#2f3b4c", color: "#fff" }} onClick={() => onQueue(asset)}>
              Set aside
            </button>
          )}
          {CAN_DISPOSE.includes(asset.status) && (
            <button className="table-btn delete" onClick={() => onDispose(asset)}>
              Dispose
            </button>
          )}
          {asset.status === "Available" && (
            <button className="table-btn delete" onClick={() => onDelete(asset)}>
              Delete
            </button>
          )}
        </td>
      )}
    </tr>
  );
}
export default AssetRow;

