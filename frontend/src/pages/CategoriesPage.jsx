import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import { useAuth } from "../context/AuthContext";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categoriesApi";
import "../styles/pages.css";
import "../styles/crud-modal.css";

function validateName(name) {
  if (!name.trim() || name.trim().length < 2) {
    return "Category name must be at least 2 characters.";
  }
  if (name.trim().length > 50) {
    return "Category name must be under 50 characters.";
  }
  return null;
}

export default function CategoriesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      setError(err.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }

  function openAdd() {
    setEditingId(null);
    setName("");
    setFormError("");
    setShowForm(true);
  }

  function openEdit(cat) {
    setEditingId(cat.id);
    setName(cat.name);
    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setName("");
    setFormError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const validationError = validateName(name);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      if (editingId) {
        await updateCategory(editingId, { name });
      } else {
        await createCategory({ name });
      }
      closeForm();
      await load();
    } catch (err) {
      if (err.message.includes("duplicate key")) {
        setFormError("A category with this name already exists.");
      } else {
        setFormError(err.message || "Something went wrong.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id);
      await load();
    } catch (err) {
      alert(err.message || "Could not delete this category. It may still have assets using it.");
    }
  }

  return (
    <Layout>
      <div className="page-container">
        <div className="page-header">
          <h1>Asset Categories</h1>
          {isAdmin && (
            <button className="primary-btn" onClick={openAdd}>
              + Add Category
            </button>
          )}
        </div>

        {error && <p className="crud-error">{error}</p>}

        <div className="card">
          {loading ? (
            <p>Loading categories...</p>
          ) : categories.length === 0 ? (
            <p>No categories yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td>{c.name}</td>
                    {isAdmin && (
                      <td>
                        <button className="table-btn edit" onClick={() => openEdit(c)}>
                          Edit
                        </button>
                        <button className="table-btn delete" onClick={() => handleDelete(c)}>
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showForm && (
        <div className="crud-form-overlay">
          <form className="crud-form" onSubmit={handleSubmit}>
            <h2>{editingId ? "Edit Category" : "Add Category"}</h2>
            {formError && <p className="crud-error">{formError}</p>}
            <label>
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Laptops" />
            </label>
            <div className="crud-form-actions">
              <button type="button" className="table-btn secondary" onClick={closeForm}>
                Cancel
              </button>
              <button type="submit" className="primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}