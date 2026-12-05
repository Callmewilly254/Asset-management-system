import { getAuthHeaders, handleUnauthorized } from "./authHeaders";

export const API_BASE_URL = "http://localhost:5051/api";

// Shared request helper for the lifecycle + maintenance endpoints.
// Handles empty bodies (Ok() / NoContent()), plain-text errors and expired sessions.
export async function request(path, { method = "GET", body } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...getAuthHeaders(),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error("Your session has expired. Please log in again.");
    }
    if (response.status === 403) {
      throw new Error("You do not have permission to do this.");
    }
    let message = `Request failed with status ${response.status}`;
    if (text) {
      try {
        const parsed = JSON.parse(text);
        message = parsed.title || parsed.message || message;
      } catch {
        message = text;
      }
    }
    throw new Error(message);
  }

  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
