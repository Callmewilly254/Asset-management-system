import {
  FaHome,
  FaLaptop,
  FaUsers,
  FaBuilding,
  FaClipboardList,
  FaBoxes,
  FaMapMarkerAlt,
  FaTools,
  FaCog,
} from "react-icons/fa";

import { NavLink } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import logo from "../../assets/logo.png";

import "../../styles/sidebar.css";

function Sidebar() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";

  const menu = [
    {
      name: "Dashboard",
      icon: <FaHome />,
      path: "/dashboard",
    },
    {
      name: "Assets",
      icon: <FaLaptop />,
      path: "/assets",
    },
    {
      name: "Users",
      icon: <FaUsers />,
      path: "/users",
    },
    {
      name: "Departments",
      icon: <FaBuilding />,
      path: "/departments",
    },
    {
      name: "Assignments",
      icon: <FaClipboardList />,
      path: "/assignments",
    },
    {
      name: "Maintenance",
      icon: <FaTools />,
      path: "/maintenance",
      adminOnly: true,
    },
    {
      name: "Categories",
      icon: <FaBoxes />,
      path: "/categories",
    },
    {
      name: "Tracker",
      icon: <FaMapMarkerAlt />,
      path: "/tracker",
    },
    {
      name: "Settings",
      icon: <FaCog />,
      path: "/settings",
    },
  ].filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="sidebar">
      <div className="logo">
        <img
          src={logo}
          alt="Amref Logo"
          className="logo-image"
        />

        <h2>AMREF</h2>

        <span>Asset Management</span>
      </div>

      <nav>
        {menu.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              isActive ? "nav-item active" : "nav-item"
            }
          >
            {item.icon}

            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
