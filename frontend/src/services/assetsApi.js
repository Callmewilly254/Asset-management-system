import { getAuthHeaders, handleUnauthorized } from "./authHeaders";

const API_BASE_URL = "http://localhost:5051/api";

async function handleResponse(response) {
  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error("Your session has expired. Please log in again.");
    }
    let message = `Request failed with status ${response.status}`;
    try {
      const text = await response.text();
      if (text) message = text;
    } catch {
      // ignore parse errors, use default message
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export async function getAssets() {
  const response = await fetch(`${API_BASE_URL}/Assets`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function createAsset(asset) {
  const response = await fetch(`${API_BASE_URL}/Assets`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(asset),
  });
  return handleResponse(response);
}

export async function updateAsset(id, asset) {
  const response = await fetch(`${API_BASE_URL}/Assets/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(asset),
  });
  return handleResponse(response);
}

export async function deleteAsset(id) {
  const response = await fetch(`${API_BASE_URL}/Assets/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}