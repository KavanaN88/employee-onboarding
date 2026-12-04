import { useState } from "react";
import { User } from "../api";

interface Props { user?: User }

const notificationLabels = [
  "Task reminders",
  "Training updates",
  "Manager messages",
  "System announcements",
];

export default function Settings({ user }: Props) {
  const [toggles, setToggles] = useState([false, false, false, false]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 640 }}>
      <h1 className="page-title">Settings</h1>

      {/* Section 1: Profile Information */}
      <div className="card" style={{ padding: 24 }}>
        <div
          className="section-title"
          style={{ color: "#F4F7FB", marginBottom: 16 }}
        >
          Profile Information
        </div>
        {user ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "#9BAABD", fontSize: "0.75rem" }}>Name</span>
              <span style={{ color: "#F4F7FB", fontSize: "0.95rem", fontWeight: 500 }}>
                {user.name}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "#9BAABD", fontSize: "0.75rem" }}>Email</span>
              <span style={{ color: "#F4F7FB", fontSize: "0.95rem" }}>{user.email}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "#9BAABD", fontSize: "0.75rem" }}>Role</span>
              <span>
                {user.role === "hr" ? (
                  <span className="badge-teal">{user.role}</span>
                ) : user.role === "manager" ? (
                  <span className="badge-indigo">{user.role}</span>
                ) : (
                  <span className="badge-cy">{user.role}</span>
                )}
              </span>
            </div>
            {user.employee_code && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ color: "#9BAABD", fontSize: "0.75rem" }}>Employee Code</span>
                <span style={{ color: "#F4F7FB", fontSize: "0.95rem" }}>
                  {user.employee_code}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div style={{ color: "#9BAABD", fontSize: "0.9rem" }}>Loading profile...</div>
        )}
      </div>

      {/* Section 2: Notification Preferences */}
      <div className="card" style={{ padding: 24 }}>
        <div
          className="section-title"
          style={{ color: "#F4F7FB", marginBottom: 16 }}
        >
          Notification Preferences
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {notificationLabels.map((label, i) => (
            <div
              key={label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 0",
                borderBottom:
                  i < notificationLabels.length - 1
                    ? "1px solid rgba(38,56,75,0.6)"
                    : "none",
              }}
            >
              <span style={{ color: "#F4F7FB", fontSize: "0.9rem" }}>{label}</span>
              <div
                onClick={() =>
                  setToggles((prev) => {
                    const n = [...prev];
                    n[i] = !n[i];
                    return n;
                  })
                }
                style={{
                  width: 44,
                  height: 24,
                  borderRadius: 12,
                  cursor: "pointer",
                  background: toggles[i] ? "#32DCEB" : "rgba(38,56,75,0.8)",
                  position: "relative",
                  transition: "background 0.2s",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 3,
                    left: toggles[i] ? 23 : 3,
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: "#F4F7FB",
                    transition: "left 0.2s",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Appearance */}
      <div className="card" style={{ padding: 24 }}>
        <div
          className="section-title"
          style={{ color: "#F4F7FB", marginBottom: 16 }}
        >
          Appearance
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ color: "#F4F7FB", fontSize: "0.9rem" }}>
            Dark mode (default)
          </span>
          {/* Always ON, not clickable */}
          <div
            style={{
              width: 44,
              height: 24,
              borderRadius: 12,
              cursor: "not-allowed",
              background: "#32DCEB",
              position: "relative",
              opacity: 0.75,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 3,
                left: 23,
                width: 18,
                height: 18,
                borderRadius: "50%",
                background: "#F4F7FB",
              }}
            />
          </div>
        </div>
        <div style={{ color: "#9BAABD", fontSize: "0.78rem", marginTop: 12 }}>
          More themes coming soon
        </div>
      </div>

      {/* Section 4: Security */}
      <div className="card" style={{ padding: 24 }}>
        <div
          className="section-title"
          style={{ color: "#F4F7FB", marginBottom: 16 }}
        >
          Security
        </div>
        <div className="glass-sm" style={{ padding: 16 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 8,
            }}
          >
            {/* Lock icon SVG */}
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#32DCEB"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span style={{ color: "#F4F7FB", fontWeight: 600, fontSize: "0.9rem" }}>
              Account activated via invitation link
            </span>
          </div>
          <p style={{ color: "#9BAABD", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
            To change your password, contact HR to issue a new activation link.
          </p>
        </div>
      </div>
    </div>
  );
}
