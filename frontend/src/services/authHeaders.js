// Reads the token directly from localStorage rather than importing AuthContext,
// so this file stays a plain JS module usable outside React components too.
export function getAuthHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Called whenever any API request comes back 401 — clears the stale session
// and sends the user back to the login page instead of showing a confusing error.
export function handleUnauthorized() {
  localStorage.removeItem("token");
  if (window.location.pathname !== "/") {
    window.location.href = "/";
  }
}