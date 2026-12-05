import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import { FaLaptop, FaUsers, FaCheckCircle, FaBuilding } from "react-icons/fa";
import { getAssets } from "../services/assetsApi";
import { getAssignments } from "../services/assignmentsApi";
import { getDepartments } from "../services/departmentsApi";

import "../styles/dashboard.css";

// Returns the first field that exists, so small naming differences don't break the page
const pick = (obj, ...keys) => {
    for (const k of keys) {
        const v = k.split(".").reduce((o, p) => (o ? o[p] : undefined), obj);
        if (v !== undefined && v !== null && v !== "") return v;
    }
    return "-";
};

const formatDate = (value) => {
    if (!value || value === "-") return "-";
    const d = new Date(value);
    return isNaN(d) ? "-" : d.toLocaleDateString("en-GB", {
        day: "2-digit", month: "short", year: "numeric"
    });
};

export default function DashboardPage() {
    const [assets, setAssets] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [a, asg, d] = await Promise.all([
                    getAssets(),
                    getAssignments(),
                    getDepartments(),
                ]);
                if (cancelled) return;
                setAssets(Array.isArray(a) ? a : []);
                setAssignments(Array.isArray(asg) ? asg : []);
                setDepartments(Array.isArray(d) ? d : []);
            } catch (err) {
                if (!cancelled) setError(err.message || "Failed to load dashboard data.");
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        load();
        return () => { cancelled = true; };
    }, []);

    const countByStatus = (status) =>
        assets.filter((a) => String(a.status) === status).length;

    // Newest first (falls back to the order from the API)
    const newestFirst = (list, ...dateKeys) =>
        [...list].sort((x, y) => {
            const dx = new Date(pick(x, ...dateKeys));
            const dy = new Date(pick(y, ...dateKeys));
            return (isNaN(dy) ? 0 : dy) - (isNaN(dx) ? 0 : dx);
        });

    const recentAssets = newestFirst(assets, "createdAt", "createdDate").slice(0, 5);
    const recentAssignments = newestFirst(
        assignments, "assignedAt", "assignedDate", "dateAssigned", "createdAt"
    ).slice(0, 5);

    return (
        <Layout>
            <h1>Dashboard</h1>
            <p className="dashboard-subtitle">Welcome back</p>

            {error && <p style={{ color: "crimson" }}>{error}</p>}
            {loading && <p>Loading dashboard...</p>}

            {!loading && !error && (
                <>
                    <div className="dashboard-cards">
                        <div className="card">
                            <FaLaptop className="card-icon" />
                            <h2>{assets.length}</h2>
                            <p>Total Assets</p>
                        </div>
                        <div className="card">
                            <FaUsers className="card-icon" />
                            <h2>{countByStatus("Assigned")}</h2>
                            <p>Assigned Assets</p>
                        </div>
                        <div className="card">
                            <FaCheckCircle className="card-icon" />
                            <h2>{countByStatus("Available")}</h2>
                            <p>Available Assets</p>
                        </div>
                        <div className="card">
                            <FaBuilding className="card-icon" />
                            <h2>{departments.length}</h2>
                            <p>Departments</p>
                        </div>
                    </div>

                    <div className="dashboard-section">
                        <h2>Recent Assets</h2>
                        <table>
                            <thead>
                                <tr>
                                    <th>Asset Tag</th>
                                    <th>Asset Name</th>
                                    <th>Category</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentAssets.length === 0 ? (
                                    <tr><td colSpan="4">No assets registered yet.</td></tr>
                                ) : recentAssets.map((a) => (
                                    <tr key={a.id}>
                                        <td>{pick(a, "assetTag", "tag", "serialNumber", "id")}</td>
                                        <td>{pick(a, "name", "assetName")}</td>
                                        <td>{pick(a, "categoryName", "category.name", "category")}</td>
                                        <td>{pick(a, "status")}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="dashboard-section">
                        <h2>Recent Assignments</h2>
                        <table>
                            <thead>
                                <tr>
                                    <th>Asset</th>
                                    <th>Assigned To</th>
                                    <th>Department</th>
                                    <th>Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentAssignments.length === 0 ? (
                                    <tr><td colSpan="4">No assignments yet.</td></tr>
                                ) : recentAssignments.map((s, i) => (
                                    <tr key={s.id ?? i}>
                                        <td>{pick(s, "assetName", "asset.name")}</td>
                                        <td>{pick(s, "userName", "userFullName", "user.fullName", "user.name")}</td>
                                        <td>{pick(s, "departmentName", "user.departmentName", "department.name")}</td>
                                        <td>{formatDate(pick(s, "assignedAt", "assignedDate", "dateAssigned", "createdAt"))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </Layout>
    );
}