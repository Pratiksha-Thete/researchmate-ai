
import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  User,
  Bell,
  Palette,
  Save,
  Sun,
  Moon,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "../styles/Settings.css";

function Settings() {
  const { user, updateProfile, theme, setTheme } = useAuth();

  const [fullName, setFullName] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setFullName(user?.user_metadata?.full_name || "");
  }, [user]);

  useEffect(() => {
    const saved = localStorage.getItem("researchMateNotifications");

    if (saved !== null) {
      setNotifications(JSON.parse(saved));
    }
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");

      if (fullName.trim() !== (user?.user_metadata?.full_name || "")) {
        await updateProfile(fullName.trim());
      }

      localStorage.setItem(
        "researchMateNotifications",
        JSON.stringify(notifications)
      );

      setMessage("Settings saved successfully!");
    } catch (error) {
      setMessage(error.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your account and application preferences.</p>
        </div>
        <SettingsIcon size={28} />
      </div>

      {/* Profile Settings */}
      <div className="settings-card">
        <div className="settings-section-title">
          <User size={20} />
          <h2>Profile Settings</h2>
        </div>

        <div className="settings-form-group">
          <label>Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
          />
        </div>

        <div className="settings-form-group">
          <label>Email Address</label>
          <input type="email" value={user?.email || ""} disabled />
          <small>Email address is managed by Supabase.</small>
        </div>
      </div>

      {/* Notifications */}
      <div className="settings-card">
        <div className="settings-section-title">
          <Bell size={20} />
          <h2>Notifications</h2>
        </div>

        <label className="settings-toggle">
          <span>Enable Notifications</span>
          <input
            type="checkbox"
            checked={notifications}
            onChange={(e) => setNotifications(e.target.checked)}
          />
        </label>
      </div>

      {/* Appearance */}
      <div className="settings-card">
        <div className="settings-section-title">
          <Palette size={20} />
          <h2>Appearance</h2>
        </div>

        <p className="settings-description">
          Choose your preferred application theme.
        </p>

        <div className="theme-options">
          <button
            type="button"
            className={`theme-option ${theme === "light" ? "selected" : ""}`}
            onClick={() => setTheme("light")}
          >
            <Sun size={22} />
            <span>Light Mode</span>
          </button>

          <button
            type="button"
            className={`theme-option ${theme === "dark" ? "selected" : ""}`}
            onClick={() => setTheme("dark")}
          >
            <Moon size={22} />
            <span>Dark Mode</span>
          </button>
        </div>
      </div>

      {message && <p className="settings-message">{message}</p>}

      <button
        className="settings-save-button"
        onClick={handleSave}
        disabled={saving}
      >
        <Save size={17} />
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}

export default Settings;
