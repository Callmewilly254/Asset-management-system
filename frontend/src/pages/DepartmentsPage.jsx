import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import { useAuth } from "../context/AuthContext";
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from "../services/departmentsApi";
import "../styles/pages.css";
import "../styles/crud-modal.css";

function validateName(name) {
  if (!name.trim() || name.trim().length < 2) {
    return "Department name must be at least 2 characters.";
  }
  if (name.trim().length > 50) {
    return "Department name must be under 50 characters.";
  }
  return null;
}

export default function DepartmentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";

  const [departments, setDepartments] = useState([]);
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
      const data = await getDepartments();
      setDepartments(data);
    } catch (err) {
      setError(err.message || "Could not load departments.");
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

  function openEdit(dept) {
    setEditingId(dept.id);
    setName(dept.name);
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
        await updateDepartment(editingId, { name });
      } else {
        await createDepartment({ name });
      }
      closeForm();
      await load();
    } catch (err) {
      if (err.message.includes("duplicate key")) {
        setFormError("A department with this name already exists.");
      } else {
        setFormError(err.message || "Something went wrong.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(dept) {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return;
    try {
      await deleteDepartment(dept.id);
      await load();
    } catch (err) {
      alert(err.message || "Could not delete this department.");
    }
  }

  return (
    <Layout>
      <div className="page-container">
        <div className="page-header">
          <h1>Departments</h1>
          {isAdmin && (
            <button className="primary-btn" onClick={openAdd}>
              + Add Department
            </button>
          )}
        </div>

        {error && <p className="crud-error">{error}</p>}

        <div className="card">
          {loading ? (
            <p>Loading departments...</p>
          ) : departments.length === 0 ? (
            <p>No departments yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Department</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {departments.map((d) => (
                  <tr key={d.id}>
                    <td>{d.id}</td>
                    <td>{d.name}</td>
                    {isAdmin && (
                      <td>
                        <button className="table-btn edit" onClick={() => openEdit(d)}>
                          Edit
                        </button>
                        <button className="table-btn delete" onClick={() => handleDelete(d)}>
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
            <h2>{editingId ? "Edit Department" : "Add Department"}</h2>
            {formError && <p className="crud-error">{formError}</p>}
            <label>
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. ICT" />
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