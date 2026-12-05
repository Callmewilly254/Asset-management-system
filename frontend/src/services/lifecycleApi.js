import { request } from "./http";

// New / not new + disposal info for every asset (merged into the Assets list)
export const getAssetFlags = () => request("/Lifecycle/assets/flags");

// Full life of one asset: assignments, returns, issues, maintenance
export const getAssetHistory = (id) => request(`/Lifecycle/assets/${id}/history`);

// Mark an asset as new / not new
export const setAssetCondition = (id, isNew) =>
  request(`/Lifecycle/assets/${id}/condition`, { method: "PUT", body: { isNew } });

// Return an asset: { reason, working, issueDescription, replacementAssetId }
export const returnWithLifecycle = (assignmentId, payload) =>
  request(`/Lifecycle/assignments/${assignmentId}/return`, { method: "PUT", body: payload });
