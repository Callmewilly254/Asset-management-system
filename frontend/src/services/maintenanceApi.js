import { request } from "./http";

// status: AwaitingTechnician | WithTechnician | Repaired | CannotBeRepaired
export const getMaintenance = (status) =>
  request(`/Maintenance${status ? `?status=${status}` : ""}`);

// Set an available asset aside for the technician
export const queueForMaintenance = (assetId, issueDescription) =>
  request("/Maintenance", { method: "POST", body: { assetId, issueDescription } });

// Sent out: carrier + where it went
export const sendToTechnician = (id, { carrierName, destination, expectedBackAt }) =>
  request(`/Maintenance/${id}/send`, {
    method: "PUT",
    body: { carrierName, destination, expectedBackAt: expectedBackAt || null },
  });

// Back from the technician: repaired = true, or false if it cannot be repaired
export const completeMaintenance = (id, repaired, notes) =>
  request(`/Maintenance/${id}/complete`, {
    method: "PUT",
    body: { repaired, notes: notes || null },
  });

// Dispose of an asset (history is kept)
export const disposeAsset = (assetId, reason) =>
  request(`/Assets/${assetId}/dispose`, { method: "POST", body: { reason } });
