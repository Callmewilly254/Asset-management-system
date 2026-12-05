import { useEffect, useState } from "react";
import { getAssetHistory } from "../../services/lifecycleApi";
import { StatusPill, ConditionPill } from "./LifecycleBadge";
import "../../styles/crud-modal.css";

const fmt = (d) => (d ? new Date(d).toLocaleString() : "—");

function returnedInfo(a) {
  if (!a.returnedDate) return "Still with user";
  const parts = [a.returnReason || "Returned"];
  if (a.returnedWorking === true) parts.push("working");
  if (a.returnedWorking === false) parts.push(`issue: ${a.returnIssueDescription || "not described"}`);
  return parts.join(" - ");
}

// Full life of one asset, including disposed ones
export default function AssetHistoryDialog({ asset, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAssetHistory(asset.id)
      .then(setData)
      .catch((err) => setError(err.message || "Could not load history."));
  }, [asset.id]);

  return (
    <div className="crud-form-overlay">
      <div className="crud-form" style={{ maxWidth: 900, width: "92%", maxHeight: "88vh", overflow: "auto" }}>
        <h2>History: {asset.name}</h2>
        {error && <p className="crud-error">{error}</p>}
        {!data && !error && <p>Loading...</p>}

        {data && (
          <>
            <p>
              <StatusPill status={data.asset.status} /> <ConditionPill isNew={data.asset.isNew} />{" "}
              Serial {data.asset.serialNumber}
            </p>
            {data.asset.disposedAt && (
              <p>
                Disposed {fmt(data.asset.disposedAt)}: {data.asset.disposalReason}
              </p>
            )}

            <h3>Assignments</h3>
            {data.assignments.length === 0 ? (
              <p>Never assigned.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Person</th>
                    <th>Given</th>
                    <th>Condition when given</th>
                    <th>Returned</th>
                    <th>Return details</th>
                  </tr>
                </thead>
                <tbody>
                  {data.assignments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.userName}</td>
                      <td>{fmt(a.assignedDate)}</td>
                      <td>
                        <ConditionPill isNew={a.assetWasNewWhenIssued} />
                      </td>
                      <td>{fmt(a.returnedDate)}</td>
                      <td>{returnedInfo(a)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <h3>Maintenance</h3>
            {data.maintenance.length === 0 ? (
              <p>No maintenance records.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Issue</th>
                    <th>Reported</th>
                    <th>Sent</th>
                    <th>Carrier</th>
                    <th>Went to</th>
                    <th>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {data.maintenance.map((m) => (
                    <tr key={m.id}>
                      <td>{m.issueDescription}</td>
                      <td>{fmt(m.reportedAt)}</td>
                      <td>{fmt(m.sentAt)}</td>
                      <td>{m.carrierName || "—"}</td>
                      <td>{m.destination || "—"}</td>
                      <td>
                        {m.status}
                        {m.completedAt ? ` (${fmt(m.completedAt)})` : ""}
                        {m.outcomeNotes ? `: ${m.outcomeNotes}` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        <div className="crud-form-actions">
          <button type="button" className="primary-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
