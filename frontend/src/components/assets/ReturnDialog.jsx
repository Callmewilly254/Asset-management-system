import { useState } from "react";
import { returnWithLifecycle } from "../../services/lifecycleApi";
import "../../styles/crud-modal.css";

const WORKING_REASONS = ["Resignation", "Contract ended", "No longer needed"];
const FAULTY_REASONS = ["Faulty asset", "Damaged"];

// Return an asset: working or has an issue, with an optional replacement
export default function ReturnDialog({ assignment, availableAssets, onClose, onDone }) {
  const [working, setWorking] = useState(true);
  const [reason, setReason] = useState(WORKING_REASONS[0]);
  const [issue, setIssue] = useState("");
  const [replacementId, setReplacementId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const reasons = working ? WORKING_REASONS : FAULTY_REASONS;
  const replacements = availableAssets.filter((a) => a.id !== assignment.assetId);

  function chooseCondition(isWorking) {
    setWorking(isWorking);
    setReason(isWorking ? WORKING_REASONS[0] : FAULTY_REASONS[0]);
    if (isWorking) setReplacementId("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!working && !issue.trim()) {
      setError("Please describe the issue.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await returnWithLifecycle(assignment.id, {
        reason,
        working,
        issueDescription: working ? null : issue.trim(),
        replacementAssetId: replacementId ? Number(replacementId) : null,
      });
      onDone();
    } catch (err) {
      setError(err.message || "Could not return this asset.");
      setSaving(false);
    }
  }

  return (
    <div className="crud-form-overlay">
      <form className="crud-form" onSubmit={handleSubmit}>
        <h2>Return Asset</h2>
        <p>
          <strong>{assignment.assetName}</strong> from <strong>{assignment.userName}</strong>
        </p>
        {error && <p className="crud-error">{error}</p>}

        <label>
          Condition on return
          <div>
            <label style={{ display: "inline-flex", gap: 6, marginRight: 16 }}>
              <input type="radio" checked={working} onChange={() => chooseCondition(true)} />
              Working, no issue
            </label>
            <label style={{ display: "inline-flex", gap: 6 }}>
              <input type="radio" checked={!working} onChange={() => chooseCondition(false)} />
              Has an issue
            </label>
          </div>
        </label>

        <label>
          Reason for return
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            {reasons.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        {!working && (
          <>
            <label>
              What is the issue?
              <textarea rows={3} value={issue} onChange={(e) => setIssue(e.target.value)} />
            </label>
            <p style={{ fontSize: "0.85rem" }}>
              The asset will be set aside as "Awaiting Maintenance" until it is sent to the technician.
            </p>

            <label>
              Give {assignment.userName} a replacement (optional)
              <select value={replacementId} onChange={(e) => setReplacementId(e.target.value)}>
                <option value="">No replacement</option>
                {replacements.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.serialNumber}) - {a.isNew ? "New" : "Not new"}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        <div className="crud-form-actions">
          <button type="button" className="table-btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? "Saving..." : "Confirm Return"}
          </button>
        </div>
      </form>
    </div>
  );
}
