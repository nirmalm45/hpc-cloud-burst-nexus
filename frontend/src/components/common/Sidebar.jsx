import React from "react";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function Sidebar({ navItems, activeTab, onTabChange }) {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    toast("Signed out");
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-text">⬡ MindGuard</div>
        <div className="logo-sub">Risk Detection System</div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((section) => (
          <div key={section.label}>
            <div className="nav-section-label">{section.label}</div>
            {section.items.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${activeTab === item.id ? "active" : ""}`}
                onClick={() => onTabChange(item.id)}
              >
                <span style={{ fontSize: 14 }}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-badge">
          {user?.role?.toUpperCase()} · {user?.email}
        </div>
        <button className="btn btn-sm btn-danger" style={{ width: "100%", justifyContent: "center" }}
          onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </aside>
  );
}
