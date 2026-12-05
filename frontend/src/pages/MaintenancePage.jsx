import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import {
  getMaintenance,
  sendToTechnician,
  completeMaintenance,
} from "../services/maintenanceApi";
import "../styles/pages.css";
import "../styles/crud-modal.css";

const fmt = (d) => (d ? new Date(d).toLocaleString() : "—");

const TABS = [
  { key: "awaiting", label: "Awaiting technician" },
  { key: "with", label: "With technician" },
  { key: "done", label: "Completed" },
];

export default function MaintenancePage() {
  const [tab, setTab] = useState("awaiting");
  const [awaiting, setAwaiting] = useState([]);
  const [withTech, setWithTech] = useState([]);
  const [done, setDone] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sending, setSending] = useState(null);
  const [completing, setCompleting] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [a, w, r, c] = await Promise.all([
        getMaintenance("AwaitingTechnician"),
        getMaintenance("WithTechnician"),
        getMaintenance("Repaired"),
        getMaintenance("CannotBeRepaired"),
      ]);
      setAwaiting(a);
      setWithTech(w);
      const finished = [
        ...r.map((x) => ({ ...x, outcome: "Repaired" })),
        ...c.map((x) => ({ ...x, outcome: "Could not be repaired (disposed)" })),
      ].sort((x, y) => new Date(y.completedAt || 0) - new Date(x.completedAt || 0));
      setDone(finished);
    } catch (err) {
      setError(err.message || "Could not load maintenance records.");
    } finally {
      setLoading(false);
    }
  }

  const counts = { awaiting: awaiting.length, with: withTech.length, done: done.length };

  return (
    <Layout>
      <div className="page-container">
        <div className="page-header">
          <h1>Maintenance</h1>
        </div>

        {error && <p className="crud-error">{error}</p>}

        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {TABS.map((t) => (
            <button
              key={t.key}
              className="primary-btn" style={{ opacity: tab === t.key ? 1 : 0.55 }}
              onClick={() => setTab(t.key)}
            >
              {t.label} ({counts[t.key]})
            </button>
          ))}
        </div>

        <div className="card">
          {loading ? (
            <p>Loading...</p>
          ) : tab === "awaiting" ? (
            awaiting.length === 0 ? (
              <p>Nothing is waiting for the technician.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Serial</th>
                    <th>Issue</th>
                    <th>Reported</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {awaiting.map((m) => (
                    <tr key={m.id}>
                      <td>{m.assetName}</td>
                      <td>{m.serialNumber}</td>
                      <td>{m.issueDescription}</td>
                      <td>{fmt(m.reportedAt)}</td>
                      <td>
                        <button className="table-btn edit" onClick={() => setSending(m)}>
                          Send to technician
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : tab === "with" ? (
            withTech.length === 0 ? (
              <p>No assets are currently with a technician.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Issue</th>
                    <th>Sent</th>
                    <th>Carrier</th>
                    <th>Went to</th>
                    <th>Expected back</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {withTech.map((m) => (
                    <tr key={m.id}>
                      <td>
                        {m.assetName}
                        <div style={{ fontSize: "0.75rem", color: "#666" }}>{m.serialNumber}</div>
                      </td>
                      <td>{m.issueDescription}</td>
                      <td>{fmt(m.sentAt)}</td>
                      <td>{m.carrierName}</td>
                      <td>{m.destination}</td>
                      <td>{m.expectedBackAt ? new Date(m.expectedBackAt).toLocaleDateString() : "—"}</td>
                      <td>
                        <button className="table-btn edit" onClick={() => setCompleting(m)}>
                          Back from technician
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : done.length === 0 ? (
            <p>No completed maintenance yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Issue</th>
                  <th>Carrier</th>
                  <th>Went to</th>
                  <th>Completed</th>
                  <th>Outcome</th>
                </tr>
              </thead>
              <tbody>
                {done.map((m) => (
                  <tr key={m.id}>
                    <td>
                      {m.assetName}
                      <div style={{ fontSize: "0.75rem", color: "#666" }}>{m.serialNumber}</div>
                    </td>
                    <td>{m.issueDescription}</td>
                    <td>{m.carrierName || "—"}</td>
                    <td>{m.destination || "—"}</td>
                    <td>{fmt(m.completedAt)}</td>
                    <td>
                      {m.outcome}
                      {m.outcomeNotes ? `: ${m.outcomeNotes}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {sending && (
        <SendDialog
          record={sending}
          onClose={() => setSending(null)}
          onDone={async () => {
            setSending(null);
            await load();
            setTab("with");
          }}
        />
      )}

      {completing && (
        <CompleteDialog
          record={completing}
          onClose={() => setCompleting(null)}
          onDone={async () => {
            setCompleting(null);
            await load();
            setTab("done");
          }}
        />
      )}
    </Layout>
  );
}

function SendDialog({ record, onClose, onDone }) {
  const [carrierName, setCarrierName] = useState("");
  const [destination, setDestination] = useState("");
  const [expectedBackAt, setExpectedBackAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!carrierName.trim() || !destination.trim()) {
      setError("Carrier and destination are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await sendToTechnician(record.id, {
        carrierName: carrierName.trim(),
        destination: destination.trim(),
        expectedBackAt: expectedBackAt ? new Date(expectedBackAt).toISOString() : null,
      });
      onDone();
    } catch (err) {
      setError(err.message || "Could not save.");
      setSaving(false);
    }
  }

  return (
    <div className="crud-form-overlay">
      <form className="crud-form" onSubmit={handleSubmit}>
        <h2>Send to technician</h2>
        <p>
          <strong>{record.assetName}</strong>: {record.issueDescription}
        </p>
        {error && <p className="crud-error">{error}</p>}

        <label>
          Who is carrying it (carrier)
          <input value={carrierName} onChange={(e) => setCarrierName(e.target.value)} />
        </label>
        <label>
          Where it is going (technician / repair shop)
          <input value={destination} onChange={(e) => setDestination(e.target.value)} />
        </label>
        <label>
          Expected back (optional)
          <input type="date" value={expectedBackAt} onChange={(e) => setExpectedBackAt(e.target.value)} />
        </label>

        <div className="crud-form-actions">
          <button type="button" className="table-btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? "Saving..." : "Mark as sent"}
          </button>
        </div>
      </form>
    </div>
  );
}

function CompleteDialog({ record, onClose, onDone }) {
  const [repaired, setRepaired] = useState(true);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!repaired && !notes.trim()) {
      setError("Please say why it cannot be repaired.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await completeMaintenance(record.id, repaired, notes.trim());
      onDone();
    } catch (err) {
      setError(err.message || "Could not save.");
      setSaving(false);
    }
  }

  return (
    <div className="crud-form-overlay">
      <form className="crud-form" onSubmit={handleSubmit}>
        <h2>Back from technician</h2>
        <p>
          <strong>{record.assetName}</strong> (sent via {record.carrierName} to {record.destination})
        </p>
        {error && <p className="crud-error">{error}</p>}

        <label>
          Outcome
          <div>
            <label style={{ display: "inline-flex", gap: 6, marginRight: 16 }}>
              <input type="radio" checked={repaired} onChange={() => setRepaired(true)} />
              Repaired (back in stock)
            </label>
            <label style={{ display: "inline-flex", gap: 6 }}>
              <input type="radio" checked={!repaired} onChange={() => setRepaired(false)} />
              Cannot be repaired (dispose)
            </label>
          </div>
        </label>

        <label>
          Notes {repaired ? "(optional)" : ""}
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        {!repaired && (
          <p style={{ fontSize: "0.85rem" }}>
            The asset will be marked Disposed. Its history stays on record.
          </p>
        )}

        <div className="crud-form-actions">
          <button type="button" className="table-btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? "Saving..." : "Confirm"}
          </button>
        </div>
      </form>
    </div>
  );
}

