import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

const ROLE_CLAIM = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";
const NAME_CLAIM = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name";

// Decodes a JWT's payload without needing a library.
// (JWTs are base64url-encoded, not encrypted — this just reads the claims, it doesn't verify the signature.
//  Signature verification always happens server-side; this is purely for the UI to know who's logged in.)
function decodeToken(token) {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );
    const claims = JSON.parse(json);

    // Normalize .NET's long claim URIs into simple, predictable keys.
    return {
      ...claims,
      name: claims[NAME_CLAIM] ?? claims.name,
      role: claims[ROLE_CLAIM] ?? claims.role,
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("token");
    return stored ? decodeToken(stored) : null;
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
      setUser(decodeToken(token));
    } else {
      localStorage.removeItem("token");
      setUser(null);
    }
  }, [token]);

  function login(newToken) {
    setToken(newToken);
  }

  function logout() {
    setToken(null);
  }

  const value = {
    token,
    user, // { sub, email, name, role } — decoded from the token's claims, normalized
    isAuthenticated: !!token,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}