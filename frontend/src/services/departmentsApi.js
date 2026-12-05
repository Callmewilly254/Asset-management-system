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
    } catch {}
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export async function getDepartments() {
  const response = await fetch(`${API_BASE_URL}/Departments`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}

export async function createDepartment(department) {
  const response = await fetch(`${API_BASE_URL}/Departments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(department),
  });
  return handleResponse(response);
}

export async function updateDepartment(id, department) {
  const response = await fetch(`${API_BASE_URL}/Departments/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(department),
  });
  return handleResponse(response);
}

export async function deleteDepartment(id) {
  const response = await fetch(`${API_BASE_URL}/Departments/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
}