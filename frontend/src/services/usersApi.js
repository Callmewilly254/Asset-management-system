import { getAuthHeaders, handleUnauthorized } from "./authHeaders";

const API_BASE_URL = "http://localhost:5051/api";

async function handleResponse(response) {
  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error("Your session has expired. Please log in again.");
    }
    if (response.status === 403) throw new Error("Only Admins can manage users.");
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

export async function getUsers() {
  const response = await fetch(`${API_BASE_URL}/Users`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function createUser(user) {
  const response = await fetch(`${API_BASE_URL}/Users`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(user),
  });
  return handleResponse(response);
}

export async function updateUser(id, user) {
  const response = await fetch(`${API_BASE_URL}/Users/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(user),
  });
  return handleResponse(response);
}

export async function deactivateUser(id) {
  const response = await fetch(`${API_BASE_URL}/Users/${id}/deactivate`, {
    method: "PUT",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function reactivateUser(id) {
  const response = await fetch(`${API_BASE_URL}/Users/${id}/reactivate`, {
    method: "PUT",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function deleteUser(id) {
  const response = await fetch(`${API_BASE_URL}/Users/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}