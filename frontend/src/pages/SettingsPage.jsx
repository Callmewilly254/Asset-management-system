import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import { getMyProfile, updateMyProfile, changeMyPassword } from "../services/profileApi";
import "../styles/pages.css";
import "../styles/crud-modal.css";

export default function SettingsPage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [fullName, setFullName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameMessage, setNameMessage] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await getMyProfile();
      setProfile(data);
      setFullName(data.fullName);
    } catch (err) {
      setError(err.message || "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }

  async function handleNameSubmit(e) {
    e.preventDefault();
    setSavingName(true);
    setNameMessage("");
    try {
      await updateMyProfile(fullName);
      setNameMessage("Name updated.");
      await load();
    } catch (err) {
      setNameMessage(err.message || "Could not update your name.");
    } finally {
      setSavingName(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordMessage("");
    setPasswordError("");
    try {
      await changeMyPassword(currentPassword, newPassword);
      setPasswordMessage("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPasswordError(err.message || "Could not change your password.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <Layout>
      <div className="page-container">
        <div className="page-header">
          <h1>Settings</h1>
        </div>

        {error && <p className="crud-error">{error}</p>}

        {loading ? (
          <p>Loading your profile...</p>
        ) : (
          <>
            <div className="card">
              <h2>My Profile</h2>
              <p>
                <strong>Email:</strong> {profile.email}
              </p>
              <p>
                <strong>Role:</strong> {profile.role}
              </p>

              <form onSubmit={handleNameSubmit} className="crud-form" style={{ width: "100%", padding: 0 }}>
                {nameMessage && <p className="crud-error">{nameMessage}</p>}
                <label>
                  Full Name
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </label>
                <div className="crud-form-actions">
                  <button type="submit" className="primary-btn" disabled={savingName}>
                    {savingName ? "Saving..." : "Save Name"}
                  </button>
                </div>
              </form>
            </div>

            <div className="card" style={{ marginTop: "16px" }}>
              <h2>Change Password</h2>
              <form onSubmit={handlePasswordSubmit} className="crud-form" style={{ width: "100%", padding: 0 }}>
                {passwordError && <p className="crud-error">{passwordError}</p>}
                {passwordMessage && <p style={{ color: "#1b7a3d" }}>{passwordMessage}</p>}
                <label>
                  Current Password
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </label>
                <label>
                  New Password
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>
                <div className="crud-form-actions">
                  <button type="submit" className="primary-btn" disabled={savingPassword}>
                    {savingPassword ? "Saving..." : "Change Password"}
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}