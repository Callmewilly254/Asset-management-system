import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Wrap routes that require login. Usage in your routes file:
//
//   <Route element={<ProtectedRoute />}>
//     <Route path="/dashboard" element={<DashboardPage />} />
//     <Route path="/assets" element={<AssetsPage />} />
//   </Route>
//
// To also restrict by role:
//   <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
//     <Route path="/settings" element={<SettingsPage />} />
//   </Route>
export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
