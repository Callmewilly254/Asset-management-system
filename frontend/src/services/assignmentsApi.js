import { getAuthHeaders, handleUnauthorized } from "./authHeaders";

const API_BASE_URL = "http://localhost:5051/api";

async function handleResponse(response) {
  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error("Your session has expired. Please log in again.");
    }
    if (response.status === 409) {
      const text = await response.text();
      throw new Error(text || "This asset is already assigned to someone.");
    }
    let message = `Request failed with status ${response.status}`;
    try {
      const text = await response.text();
      if (text) message = text;
    } catch {}
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export async function getAssignments() {
  const response = await fetch(`${API_BASE_URL}/Assignments`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function getMyAssignments() {
  const response = await fetch(`${API_BASE_URL}/Assignments/my`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function getActiveAssignments() {
  const response = await fetch(`${API_BASE_URL}/Assignments/active`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function createAssignment(assetId, userId) {
  const response = await fetch(`${API_BASE_URL}/Assignments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ assetId, userId }),
  });
  return handleResponse(response);
}

export async function returnAssignment(id) {
  const response = await fetch(`${API_BASE_URL}/Assignments/${id}/return`, {
    method: "PUT",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}