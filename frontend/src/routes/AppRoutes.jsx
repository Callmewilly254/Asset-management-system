import { BrowserRouter, Routes, Route } from "react-router-dom";
import DeviceTracker from "../pages/DeviceTracker";
import LoginPage from "../pages/LoginPage";
import DashboardPage from "../pages/DashboardPage";
import AssetsPage from "../pages/AssetsPage";
import UsersPage from "../pages/UsersPage";
import DepartmentsPage from "../pages/DepartmentsPage";
import AssignmentsPage from "../pages/AssignmentsPage";
import CategoriesPage from "../pages/CategoriesPage";
import MaintenancePage from "../pages/MaintenancePage";
import SettingsPage from "../pages/SettingsPage";
import NotFoundPage from "../pages/NotFoundPage";
import ProtectedRoute from "../components/auth/ProtectedRoute";

export default function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LoginPage />} />

                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/assets" element={<AssetsPage />} />
                    <Route path="/users" element={<UsersPage />} />
                    <Route path="/departments" element={<DepartmentsPage />} />
                    <Route path="/assignments" element={<AssignmentsPage />} />
                    <Route path="/maintenance" element={<MaintenancePage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route path="/tracker" element={<DeviceTracker />} />
                    <Route path="/settings" element={<SettingsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
            </Routes>
        </BrowserRouter>
    );
}