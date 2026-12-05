import SearchBar from "../common/SearchBar";
import Button from "../common/Button";
import { STATUS_OPTIONS } from "./LifecycleBadge";

function AssetFilters({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categories,
  status,
  onStatusChange,
  onAddClick,
  showAddButton = true,
}) {
  return (
    <div className="asset-toolbar">
      <SearchBar value={search} onChange={onSearchChange} />

      <select value={category} onChange={(e) => onCategoryChange(e.target.value)}>
        <option value="">All Categories</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <select value={status} onChange={(e) => onStatusChange(e.target.value)}>
        <option value="">All Status (active)</option>
        {STATUS_OPTIONS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      {showAddButton && <Button onClick={onAddClick}>+ Add Asset</Button>}
    </div>
  );
}
export default AssetFilters;
