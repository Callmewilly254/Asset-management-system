import AssetRow from "./AssetRow";

function AssetTable({
  assets,
  loading,
  onEdit,
  onDelete,
  onHistory,
  onQueue,
  onDispose,
  showActions = true,
}) {
  if (loading) {
    return <p>Loading assets...</p>;
  }

  if (assets.length === 0) {
    return <p>No assets match your filters.</p>;
  }

  return (
    <div className="table-wrapper">
      <table className="asset-table">
        <thead>
          <tr>
            <th>Asset Name</th>
            <th>Category</th>
            <th>Serial Number</th>
            <th>Condition</th>
            <th>Status</th>
            <th>Date Added</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {assets.map((asset) => (
            <AssetRow
              key={asset.id}
              asset={asset}
              onEdit={onEdit}
              onDelete={onDelete}
              onHistory={onHistory}
              onQueue={onQueue}
              onDispose={onDispose}
              showActions={showActions}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default AssetTable;
