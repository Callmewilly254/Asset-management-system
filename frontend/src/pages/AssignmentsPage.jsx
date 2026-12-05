import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import ReturnDialog from "../components/assets/ReturnDialog";
import { useAuth } from "../context/AuthContext";
import {
  getAssignments,
  getMyAssignments,
  createAssignment,
} from "../services/assignmentsApi";
import { getAssets } from "../services/assetsApi";
import { getUsers } from "../services/usersApi";
import { getAssetFlags } from "../services/lifecycleApi";
import "../styles/pages.css";
import "../styles/crud-modal.css";

export default function AssignmentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";

  const [assignments, setAssignments] = useState([]);
  const [assets, setAssets] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [assetId, setAssetId] = useState("");
  const [userId, setUserId] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [returning, setReturning] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const assignmentsData = isAdmin
        ? await getAssignments()
        : await getMyAssignments();
      setAssignments(assignmentsData);

      if (isAdmin) {
        const assetsData = await getAssets();
        let flags = [];
        try {
          flags = await getAssetFlags();
        } catch {
          // Non-fatal: labels just won't say New / Not new
        }
        const byId = new Map(flags.map((f) => [f.id, f.isNew]));
        setAssets(assetsData.map((a) => ({ ...a, isNew: byId.get(a.id) })));

        try {
          const usersData = await getUsers();
          setUsers(usersData);
        } catch {
          setUsers([]);
        }
      }
    } catch (err) {
      setError(err.message || "Could not load assignments.");
    } finally {
      setLoading(false);
    }
  }

  function openAssignForm() {
    setAssetId("");
    setUserId("");
    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setFormError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!assetId || !userId) {
      setFormError("Choose both an asset and a person.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await createAssignment(Number(assetId), Number(userId));
      closeForm();
      await load();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  // Only assets that are in stock can be given out
  const availableAssets = assets.filter((a) => a.status === "Available");

  return (
    <Layout>
      <div className="page-container">
        <div className="page-header">
          <h1>{isAdmin ? "Assignments" : "My Assignments"}</h1>
          {isAdmin && (
            <button className="primary-btn" onClick={openAssignForm}>
              + Assign Asset
            </button>
          )}
        </div>

        {error && <p className="crud-error">{error}</p>}

        <div className="card">
          {loading ? (
            <p>Loading assignments...</p>
          ) : assignments.length === 0 ? (
            <p>No assignments yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Asset</th>
                  {isAdmin && <th>Assigned To</th>}
                  <th>Assigned Date</th>
                  <th>Returned Date</th>
                  <th>Status</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td>{a.assetName}</td>
                    {isAdmin && <td>{a.userName}</td>}
                    <td>{new Date(a.assignedDate).toLocaleString()}</td>
                    <td>{a.returnedDate ? new Date(a.returnedDate).toLocaleString() : "—"}</td>
                    <td>{a.isActive ? "With user" : "Returned"}</td>
                    {isAdmin && (
                      <td>
                        {a.isActive && (
                          <button className="table-btn edit" onClick={() => setReturning(a)}>
                            Return
                          </button>
                        )}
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
            <h2>Assign Asset</h2>
            {formError && <p className="crud-error">{formError}</p>}

            <label>
              Asset
              <select value={assetId} onChange={(e) => setAssetId(e.target.value)}>
                <option value="">Select an asset...</option>
                {availableAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.serialNumber})
                    {a.isNew === undefined ? "" : a.isNew ? " - New" : " - Not new"}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Assign To
              <select value={userId} onChange={(e) => setUserId(e.target.value)}>
                <option value="">Select a person...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>
            </label>

            <div className="crud-form-actions">
              <button type="button" className="table-btn secondary" onClick={closeForm}>
                Cancel
              </button>
              <button type="submit" className="primary-btn" disabled={saving}>
                {saving ? "Assigning..." : "Assign"}
              </button>
            </div>
          </form>
        </div>
      )}

      {returning && (
        <ReturnDialog
          assignment={returning}
          availableAssets={availableAssets}
          onClose={() => setReturning(null)}
          onDone={async () => {
            setReturning(null);
            await load();
          }}
        />
      )}
    </Layout>
  );
}
