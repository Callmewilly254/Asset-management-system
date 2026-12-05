import { useState } from "react";
import "../../styles/crud-modal.css";

// Small dialog that asks for one piece of text (disposal reason, issue description...)
export default function ReasonDialog({ title, intro, label, submitLabel, onSubmit, onClose }) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) {
      setError("This field is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSubmit(text.trim());
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setSaving(false);
    }
  }

  return (
    <div className="crud-form-overlay">
      <form className="crud-form" onSubmit={handleSubmit}>
        <h2>{title}</h2>
        {intro && <p>{intro}</p>}
        {error && <p className="crud-error">{error}</p>}
        <label>
          {label}
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="crud-form-actions">
          <button type="button" className="table-btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
