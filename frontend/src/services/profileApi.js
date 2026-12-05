import { getAuthHeaders } from "./authHeaders";

const API_BASE_URL = "http://localhost:5051/api";

async function handleResponse(response) {
  if (!response.ok) {
    if (response.status === 401) throw new Error("You must be logged in to do this.");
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

export async function getMyProfile() {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function updateMyProfile(fullName) {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ fullName }),
  });
  return handleResponse(response);
}

export async function changeMyPassword(currentPassword, newPassword) {
  const response = await fetch(`${API_BASE_URL}/users/me/change-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return handleResponse(response);
}