import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu, Bell, FileText, MessageSquare, X, User } from "lucide-react";

import Sidebar from "./Sidebar";
import API from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import "../../styles/MainLayout.css";

function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(true);
  const [hasReadNotifications, setHasReadNotifications] = useState(false);

  const { user } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setNotificationsOpen(false);
  }, [location.pathname]);

  const pageTitles = {
    "/dashboard": "Dashboard",
    "/dashboard/documents": "My Documents",
    "/dashboard/upload": "Upload PDF",
    "/dashboard/ask": "Ask AI",
    "/dashboard/settings": "Settings",
  };

  const pageTitle = pageTitles[location.pathname] || "ResearchMate AI";

  // Get logged-in user's name
  const fullName = user?.user_metadata?.full_name || "";
  const email = user?.email || "";

  // Generate initials from user's name or email
  const userInitials = fullName
    ? fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase()
    : email
        ? email[0].toUpperCase()
        : "U";

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await API.get("/dashboard/stats");
        setNotifications(response.data.recent_activity || []);
      } catch (error) {
        console.error("Unable to load notifications:", error);
      } finally {
        setLoadingNotifications(false);
      }
    };

    fetchNotifications();
  }, []);

  const unreadCount = hasReadNotifications ? 0 : notifications.length;

  const handleNotificationToggle = () => {
    const nextState = !notificationsOpen;
    setNotificationsOpen(nextState);

    if (nextState) {
      setHasReadNotifications(true);
    }
  };

  const handleNotificationClick = (notification) => {
    setNotificationsOpen(false);

    if (notification.type === "document") {
      navigate("/dashboard/documents");
    } else if (notification.type === "conversation") {
      navigate("/dashboard/ask");
    }
  };

  const formatNotificationDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="main-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((prev) => !prev)}
        onNavigate={() => setSidebarOpen(false)}
      />

      <div
        className={`main-content ${
          sidebarOpen ? "content-expanded" : "content-collapsed"
        }`}
      >
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              <Menu size={22} />
            </button>

            <h2>{pageTitle}</h2>
          </div>

          <div className="topbar-right">
            {/* Notifications */}
            <div className="notification-wrapper">
              <button
                className="notification-button"
                onClick={handleNotificationToggle}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell size={20} />

                {unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div>
                      <h3>Notifications</h3>
                      <p>Your recent research activity</p>
                    </div>

                    <button
                      className="notification-close"
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="notification-list">
                    {loadingNotifications ? (
                      <p className="notification-empty">
                        Loading notifications...
                      </p>
                    ) : notifications.length === 0 ? (
                      <div className="notification-empty">
                        <Bell size={28} />
                        <h4>Welcome to ResearchMate AI!</h4>
                        <p>
                          You don't have any activity yet. Upload a document
                          or start asking AI questions to see notifications
                          here.
                        </p>
                      </div>
                    ) : (
                      notifications.map((notification, index) => (
                        <button
                          className="notification-item"
                          key={`${notification.type}-${notification.title}-${index}`}
                          onClick={() =>
                            handleNotificationClick(notification)
                          }
                        >
                          <span className="notification-icon">
                            {notification.type === "document" ? (
                              <FileText size={19} />
                            ) : (
                              <MessageSquare size={19} />
                            )}
                          </span>

                          <span className="notification-content">
                            <strong>{notification.title}</strong>
                            <span>{notification.description}</span>
                            <small>
                              {formatNotificationDate(
                                notification.created_at
                              )}
                            </small>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic User Avatar */}
            <div
              className="topbar-avatar"
              title={fullName || email || "User"}
              aria-label={`Logged in as ${fullName || email || "User"}`}
            >
              {userInitials || <User size={20} />}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;