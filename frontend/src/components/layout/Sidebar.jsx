
import { NavLink, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  FolderOpen,
  Settings,
  Brain,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import "../../styles/Sidebar.css";

function Sidebar({ isOpen, onToggle, onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "My Documents", path: "/dashboard/documents", icon: FolderOpen },
    { name: "Upload PDF", path: "/dashboard/upload", icon: FileText },
    { name: "Ask AI", path: "/dashboard/ask", icon: MessageSquare },
    { name: "Settings", path: "/dashboard/settings", icon: Settings },
  ];

 const handleLogout = async () => {
  try {
    await logout();

    navigate("/", {
      replace: true,
    });
  } catch (error) {
    console.error("Logout error:", error);
  }
};
  const displayName =
    user?.user_metadata?.full_name || user?.email || "My Workspace";

  return (
    <aside className={`sidebar ${isOpen ? "sidebar-open" : "sidebar-closed"}`}>
      <div className="sidebar-header">
        <Link to="/" className="sidebar-brand">
          <div className="brand-icon">
            <Brain size={25} />
          </div>

          {isOpen && (
            <div className="brand-text">
              <h2>ResearchMate</h2>
              <span>AI Research Assistant</span>
            </div>
          )}
        </Link>

        <button className="sidebar-toggle" onClick={onToggle}>
          {isOpen ? (
            <PanelLeftClose size={20} />
          ) : (
            <PanelLeftOpen size={20} />
          )}
        </button>
      </div>

      <div className="sidebar-menu">
        {isOpen && <p className="menu-label">WORKSPACE</p>}

        <nav>
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
                title={!isOpen ? item.name : ""}
              >
                <Icon size={20} />
                {isOpen && <span>{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="profile-avatar">
          {displayName.charAt(0).toUpperCase()}
        </div>

        {isOpen && (
          <div className="profile-info">
            <h4>{displayName}</h4>
            <p>Personal Account</p>
          </div>
        )}

        <button
          className="sidebar-toggle"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
        >
          <LogOut size={20} />
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
