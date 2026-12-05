import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import {
  getUsers,
  createUser,
  updateUser,
  deactivateUser,
  reactivateUser,
} from "../services/usersApi";
import { getDepartments } from "../services/departmentsApi";
import "../styles/pages.css";
import "../styles/crud-modal.css";

const EMPTY_FORM = { fullName: "", email: "", password: "", role: "Staff", departmentId: "" };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

function validateForm(form, editingId) {
  if (!form.fullName.trim() || form.fullName.trim().length < 2) {
    return "Full name must be at least 2 characters.";
  }

  if (!editingId) {
    if (!form.email.trim()) {
      return "Email is required.";
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      return "Please enter a valid email address.";
    }
    if (!form.password.trim()) {
      return "Password is required.";
    }
    if (form.password.length < 8) {
      return "Password must be at least 8 characters.";
    }
    if (!PASSWORD_PATTERN.test(form.password)) {
      return "Password must include at least one uppercase letter, one lowercase letter, and one number.";
    }
  }

  return null;
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [usersData, deptData] = await Promise.all([getUsers(), getDepartments()]);
      setUsers(usersData);
      setDepartments(deptData);
    } catch (err) {
      setError(err.message || "Could not load users. You may need Admin rights.");
    } finally {
      setLoading(false);
    }
  }

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  }

  function openEdit(user) {
    setEditingId(user.id);
    setForm({
      fullName: user.fullName,
      email: user.email,
      password: "",
      role: user.role,
      departmentId: user.departmentId ?? "",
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

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const validationError = validateForm(form, editingId);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      if (editingId) {
        await updateUser(editingId, {
          fullName: form.fullName,
          role: form.role,
          isActive: true,
          departmentId: form.departmentId ? Number(form.departmentId) : null,
        });
      } else {
        await createUser({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          role: form.role,
          departmentId: form.departmentId ? Number(form.departmentId) : null,
        });
      }
      closeForm();
      await load();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(user) {
    const action = user.isActive ? "deactivate" : "reactivate";
    if (!window.confirm(`${action === "deactivate" ? "Deactivate" : "Reactivate"} ${user.fullName}?`)) return;
    try {
      if (action === "deactivate") {
        await deactivateUser(user.id);
      } else {
        await reactivateUser(user.id);
      }
      await load();
    } catch (err) {
      alert(err.message || "Could not update this user.");
    }
  }

  return (
    <Layout>
      <div className="page-container">
        <div className="page-header">
          <h1>Users</h1>
          <button className="primary-btn" onClick={openAdd}>
            + Add User
          </button>
        </div>

        {error && <p className="crud-error">{error}</p>}

        <div className="card">
          {loading ? (
            <p>Loading users...</p>
          ) : users.length === 0 ? (
            <p>No users yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.fullName}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.departmentName || "—"}</td>
                    <td>{u.isActive ? "Active" : "Inactive"}</td>
                    <td>
                      <button className="table-btn edit" onClick={() => openEdit(u)}>
                        Edit
                      </button>
                      <button className="table-btn delete" onClick={() => handleToggleActive(u)}>
                        {u.isActive ? "Deactivate" : "Reactivate"}
                      </button>
                    </td>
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
            <h2>{editingId ? "Edit User" : "Add User"}</h2>
            {formError && <p className="crud-error">{formError}</p>}

            <label>
              Full Name
              <input name="fullName" value={form.fullName} onChange={handleChange} placeholder="e.g. Jane Staff" />
            </label>

            {!editingId && (
              <>
                <label>
                  Email
                  <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="jane@example.com" />
                </label>
                <label>
                  Password
                  <input name="password" type="password" value={form.password} onChange={handleChange} />
                  <small className="field-hint">
                    At least 8 characters, with uppercase, lowercase, and a number.
                  </small>
                </label>
              </>
            )}

            <label>
              Role
              <select name="role" value={form.role} onChange={handleChange}>
                <option value="Staff">Staff</option>
                <option value="Admin">Admin</option>
              </select>
            </label>

            <label>
              Department
              <select name="departmentId" value={form.departmentId} onChange={handleChange}>
                <option value="">No department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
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