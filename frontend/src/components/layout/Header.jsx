import "../../styles/header.css";
import { FaBell, FaSignOutAlt } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Header() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="header">
      <div>
        <h2>Amref Asset Management System</h2>
      </div>

      <div className="header-right">
        <FaBell />

        <span>{user?.name || "User"}</span>

        <button className="logout-btn" onClick={handleLogout} title="Log out">
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}