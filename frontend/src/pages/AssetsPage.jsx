import { useEffect, useMemo, useState } from "react";
import Layout from "../components/layout/Layout";
import PageHeader from "../components/common/PageHeader";
import Card from "../components/common/Card";
import AssetFilters from "../components/assets/AssetFilters";
import AssetTable from "../components/assets/AssetTable";
import ReasonDialog from "../components/assets/ReasonDialog";
import AssetHistoryDialog from "../components/assets/AssetHistoryDialog";
import { useAuth } from "../context/AuthContext";
import { getAssets, createAsset, updateAsset, deleteAsset } from "../services/assetsApi";
import { getCategories } from "../services/categoriesApi";
import { getAssetFlags, setAssetCondition } from "../services/lifecycleApi";
import { queueForMaintenance, disposeAsset } from "../services/maintenanceApi";
import "../styles/assets.css";

const EMPTY_FORM = { name: "", categoryId: "", serialNumber: "", isNew: "true" };

function validateForm(form) {
  if (!form.name.trim() || form.name.trim().length < 2) {
    return "Asset name must be at least 2 characters.";
  }
  if (form.name.trim().length > 100) {
    return "Asset name must be under 100 characters.";
  }
  if (!form.categoryId) {
    return "Please select a category.";
  }
  if (!form.serialNumber.trim() || form.serialNumber.trim().length < 2) {
    return "Serial number must be at least 2 characters.";
  }
  return null;
}

function AssetsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";

  const [assets, setAssets] = useState([]);
  const [categoryList, setCategoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingWasNew, setEditingWasNew] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // lifecycle dialogs
  const [historyAsset, setHistoryAsset] = useState(null);
  const [disposeTarget, setDisposeTarget] = useState(null);
  const [queueTarget, setQueueTarget] = useState(null);

  useEffect(() => {
    loadAssets();
    if (isAdmin) loadCategories();
  }, []);

  async function loadAssets() {
    setLoading(true);
    setError("");
    try {
      const data = await getAssets();
      let flags = [];
      try {
        flags = await getAssetFlags();
      } catch {
        // Non-fatal: the list still works without the New / Not new column
      }
      const byId = new Map(flags.map((f) => [f.id, f]));
      setAssets(
        data.map((a) => {
          const f = byId.get(a.id);
          return f
            ? { ...a, isNew: f.isNew, disposedAt: f.disposedAt, disposalReason: f.disposalReason }
            : a;
        })
      );
    } catch (err) {
      setError(err.message || "Could not load assets.");
    } finally {
      setLoading(false);
    }
  }

  async function loadCategories() {
    try {
      const data = await getCategories();
      setCategoryList(data);
    } catch (err) {
      // Non-fatal: the form's dropdown will just be empty if this fails
    }
  }

  const categories = useMemo(() => {
    const unique = new Set(assets.map((a) => a.categoryName).filter(Boolean));
    return Array.from(unique).sort();
  }, [assets]);

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesSearch =
        !search || asset.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || asset.categoryName === category;
      // Disposed assets are hidden from the active list but can be shown with the filter
      const matchesStatus = status
        ? asset.status === status
        : asset.status !== "Disposed" && asset.status !== "Retired";
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [assets, search, category, status]);

  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(asset) {
    setEditingId(asset.id);
    setEditingWasNew(asset.isNew !== false);
    setForm({
      name: asset.name,
      categoryId: asset.categoryId,
      serialNumber: asset.serialNumber,
      isNew: asset.isNew === false ? "false" : "true",
    });
    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  function handleFormChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleFormSubmit(e) {
    e.preventDefault();

    const validationError = validateForm(form);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError("");

    const payload = {
      name: form.name,
      categoryId: Number(form.categoryId),
      serialNumber: form.serialNumber,
    };
    const wantsNew = form.isNew === "true";

    try {
      if (editingId) {
        await updateAsset(editingId, payload);
        if (wantsNew !== editingWasNew) await setAssetCondition(editingId, wantsNew);
      } else {
        const created = await createAsset(payload);
        // New assets are registered as "new"; flip it when this one is not
        if (!wantsNew && created?.id) await setAssetCondition(created.id, false);
      }
      closeForm();
      await loadAssets();
    } catch (err) {
      if (err.message.includes("duplicate key")) {
        setFormError("An asset with this serial number already exists.");
      } else {
        setFormError(err.message || "Something went wrong saving this asset.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(asset) {
    const confirmed = window.confirm(
      `Delete "${asset.name}"? Only use this for assets added by mistake. This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      await deleteAsset(asset.id);
      await loadAssets();
    } catch (err) {
      alert(err.message || "Could not delete this asset. Please try again.");
    }
  }

  return (
    <Layout>
      <PageHeader title="Assets" subtitle="Manage organizational assets." />

      {error && <p className="assets-error">{error}</p>}

      <Card>
        <AssetFilters
          search={search}
          onSearchChange={setSearch}
          category={category}
          onCategoryChange={setCategory}
          categories={categories}
          status={status}
          onStatusChange={setStatus}
          onAddClick={isAdmin ? openAddForm : undefined}
          showAddButton={isAdmin}
        />
        <AssetTable
          assets={filteredAssets}
          loading={loading}
          onEdit={isAdmin ? openEditForm : undefined}
          onDelete={isAdmin ? handleDelete : undefined}
          onHistory={isAdmin ? setHistoryAsset : undefined}
          onQueue={isAdmin ? setQueueTarget : undefined}
          onDispose={isAdmin ? setDisposeTarget : undefined}
          showActions={isAdmin}
        />
      </Card>

      {isAdmin && showForm && (
        <div className="assets-form-overlay">
          <form className="assets-form" onSubmit={handleFormSubmit}>
            <h2>{editingId ? "Edit Asset" : "Add Asset"}</h2>

            {formError && <p className="assets-error">{formError}</p>}

            <label>
              Name
              <input
                name="name"
                value={form.name}
                onChange={handleFormChange}
                placeholder="e.g. Dell Laptop"
              />
            </label>

            <label>
              Category
              <select name="categoryId" value={form.categoryId} onChange={handleFormChange}>
                <option value="">Select a category</option>
                {categoryList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Serial Number
              <input
                name="serialNumber"
                value={form.serialNumber}
                onChange={handleFormChange}
                placeholder="e.g. SN-001"
              />
            </label>

            <label>
              Condition
              <select name="isNew" value={form.isNew} onChange={handleFormChange}>
                <option value="true">New</option>
                <option value="false">Not new</option>
              </select>
            </label>

            <div className="assets-form-actions">
              <button type="button" className="table-btn" onClick={closeForm}>
                Cancel
              </button>
              <button type="submit" className="primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {historyAsset && (
        <AssetHistoryDialog asset={historyAsset} onClose={() => setHistoryAsset(null)} />
      )}

      {queueTarget && (
        <ReasonDialog
          title="Set aside for the technician"
          intro={`"${queueTarget.name}" will be marked Awaiting Maintenance until it is sent out.`}
          label="What is the issue?"
          submitLabel="Set aside"
          onClose={() => setQueueTarget(null)}
          onSubmit={async (text) => {
            await queueForMaintenance(queueTarget.id, text);
            setQueueTarget(null);
            await loadAssets();
          }}
        />
      )}

      {disposeTarget && (
        <ReasonDialog
          title="Dispose of asset"
          intro={`"${disposeTarget.name}" will no longer be in use. Its history is kept.`}
          label="Reason for disposal"
          submitLabel="Dispose"
          onClose={() => setDisposeTarget(null)}
          onSubmit={async (text) => {
            await disposeAsset(disposeTarget.id, text);
            setDisposeTarget(null);
            await loadAssets();
          }}
        />
      )}
    </Layout>
  );
}
export default AssetsPage;
