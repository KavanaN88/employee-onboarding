import { useState } from "react";
import { motion } from "framer-motion";
import { User as UserIcon, Bell, Shield, Moon } from "lucide-react";
import { User } from "../api";

interface Props { user?: User }

const notificationLabels = [
  "Task reminders",
  "Training updates",
  "Manager messages",
  "System announcements",
];

const inputStyle: React.CSSProperties = {
  backgroundColor: "#0D1933",
  border: "1px solid #263B5B",
  borderRadius: 8,
  color: "#F8FAFC",
  padding: "10px 14px",
  fontSize: 14,
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  color: "#A8B5CA",
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  marginBottom: 6,
  display: "block",
};

const sectionHeadingStyle: React.CSSProperties = {
  color: "#F8FAFC",
  fontSize: 15,
  fontWeight: 600,
  margin: "0 0 20px 0",
  display: "flex",
  alignItems: "center",
  gap: 8,
};

const cardInnerStyle: React.CSSProperties = {
  backgroundColor: "#142440",
  border: "1px solid #263B5B",
  borderRadius: 12,
  padding: 24,
};

function getRoleBadgeStyle(role: string): React.CSSProperties {
  if (role === "hr") {
    return {
      display: "inline-flex",
      alignItems: "center",
      backgroundColor: "rgba(39,199,217,0.15)",
      color: "#27C7D9",
      border: "1px solid rgba(39,199,217,0.3)",
      borderRadius: 6,
      padding: "3px 10px",
      fontSize: 12,
      fontWeight: 500,
      textTransform: "uppercase",
      letterSpacing: "0.06em",
    };
  }
  if (role === "manager") {
    return {
      display: "inline-flex",
      alignItems: "center",
      backgroundColor: "rgba(113,85,232,0.15)",
      color: "#7155E8",
      border: "1px solid rgba(113,85,232,0.3)",
      borderRadius: 6,
      padding: "3px 10px",
      fontSize: 12,
      fontWeight: 500,
      textTransform: "uppercase",
      letterSpacing: "0.06em",
    };
  }
  return {
    display: "inline-flex",
    alignItems: "center",
    backgroundColor: "rgba(65,105,245,0.15)",
    color: "#4169F5",
    border: "1px solid rgba(65,105,245,0.3)",
    borderRadius: 6,
    padding: "3px 10px",
    fontSize: 12,
    fontWeight: 500,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  };
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// Card wrapper: motion handles fade-in animation, inner div carries card styles
function Card({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <div style={cardInnerStyle}>{children}</div>
    </motion.div>
  );
}

export default function Settings({ user }: Props) {
  const [toggles, setToggles] = useState([false, false, false, false]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 640 } as any}
    >
      {/* Page heading */}
      <div>
        <h1 style={{ color: "#F8FAFC", fontSize: 22, fontWeight: 600, margin: 0 }}>
          Settings
        </h1>
        <p style={{ color: "#A8B5CA", fontSize: 14, margin: "4px 0 0" }}>
          Manage your profile, preferences, and account security
        </p>
      </div>

      {/* Section 1: Profile */}
      <Card delay={0.05}>
        <h2 style={sectionHeadingStyle}>
          <UserIcon size={16} color="#4169F5" />
          Profile Information
        </h2>

        {user ? (
          <>
            {/* Avatar + name row */}
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  backgroundColor: "#4169F5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 20,
                  fontWeight: 700,
                  color: "#F8FAFC",
                  flexShrink: 0,
                }}
              >
                {getInitials(user.name)}
              </div>
              <div>
                <div style={{ color: "#F8FAFC", fontSize: 16, fontWeight: 600 }}>
                  {user.name}
                </div>
                <div style={{ marginTop: 6 }}>
                  <span style={getRoleBadgeStyle(user.role)}>{user.role}</span>
                </div>
              </div>
            </div>

            {/* Fields */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={labelStyle}>Full Name</label>
                <input
                  type="text"
                  defaultValue={user.name}
                  style={inputStyle}
                  readOnly
                />
              </div>
              <div>
                <label style={labelStyle}>Email Address</label>
                <input
                  type="email"
                  defaultValue={user.email}
                  style={inputStyle}
                  readOnly
                />
              </div>
              {user.employee_code && (
                <div>
                  <label style={labelStyle}>Employee Code</label>
                  <input
                    type="text"
                    defaultValue={user.employee_code}
                    style={inputStyle}
                    readOnly
                  />
                </div>
              )}
            </div>

            <button
              style={{
                marginTop: 20,
                backgroundColor: "#4169F5",
                border: "none",
                borderRadius: 8,
                color: "#F8FAFC",
                padding: "10px 24px",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Save Changes
            </button>
          </>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 0" }}>
            <span style={{ color: "#A8B5CA", fontSize: 14 }}>Loading profile…</span>
          </div>
        )}
      </Card>

      {/* Section 2: Password & Security */}
      <Card delay={0.1}>
        <h2 style={sectionHeadingStyle}>
          <Shield size={16} color="#27C7D9" />
          Password &amp; Security
        </h2>
        <div
          style={{
            backgroundColor: "rgba(39,199,217,0.08)",
            border: "1px solid rgba(39,199,217,0.2)",
            borderRadius: 8,
            padding: 16,
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#27C7D9"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span style={{ color: "#F8FAFC", fontWeight: 600, fontSize: 14 }}>
              Account activated via invitation link
            </span>
          </div>
          <p style={{ color: "#A8B5CA", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
            To change your password, contact HR to issue a new activation link.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={labelStyle}>Current Password</label>
            <input type="password" placeholder="••••••••" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>New Password</label>
            <input type="password" placeholder="••••••••" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Confirm New Password</label>
            <input type="password" placeholder="••••••••" style={inputStyle} />
          </div>
        </div>

        <button
          style={{
            marginTop: 20,
            backgroundColor: "transparent",
            border: "1px solid #263B5B",
            borderRadius: 8,
            color: "#A8B5CA",
            padding: "10px 24px",
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Update Password
        </button>
      </Card>

      {/* Section 3: Notification Preferences */}
      <Card delay={0.15}>
        <h2 style={sectionHeadingStyle}>
          <Bell size={16} color="#7155E8" />
          Notification Preferences
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {notificationLabels.map((label, i) => (
            <div
              key={label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 0",
                borderBottom:
                  i < notificationLabels.length - 1
                    ? "1px solid rgba(38,59,91,0.6)"
                    : "none",
              }}
            >
              <span style={{ color: "#F8FAFC", fontSize: 14 }}>{label}</span>
              {/* Toggle switch — inline styles only, no Tailwind opacity modifiers */}
              <div
                role="switch"
                aria-checked={toggles[i]}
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
                  backgroundColor: toggles[i] ? "#4169F5" : "rgba(38,59,91,0.9)",
                  border: toggles[i] ? "1px solid #4169F5" : "1px solid #263B5B",
                  position: "relative",
                  transition: "background-color 0.2s, border-color 0.2s",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 3,
                    left: toggles[i] ? 23 : 3,
                    width: 16,
                    height: 16,
                    borderRadius: "50%",
                    backgroundColor: "#F8FAFC",
                    transition: "left 0.2s",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <button
          style={{
            marginTop: 20,
            backgroundColor: "#4169F5",
            border: "none",
            borderRadius: 8,
            color: "#F8FAFC",
            padding: "10px 24px",
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Save Preferences
        </button>
      </Card>

      {/* Section 4: Appearance */}
      <Card delay={0.2}>
        <h2 style={sectionHeadingStyle}>
          <Moon size={16} color="#A8B5CA" />
          Appearance
        </h2>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <span style={{ color: "#F8FAFC", fontSize: 14 }}>Dark mode</span>
            <div style={{ color: "#A8B5CA", fontSize: 12, marginTop: 2 }}>
              More themes coming soon
            </div>
          </div>
          {/* Always-on toggle, inline styles only */}
          <div
            style={{
              width: 44,
              height: 24,
              borderRadius: 12,
              cursor: "not-allowed",
              backgroundColor: "#4169F5",
              border: "1px solid #4169F5",
              position: "relative",
              opacity: 0.7,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 3,
                left: 23,
                width: 16,
                height: 16,
                borderRadius: "50%",
                backgroundColor: "#F8FAFC",
                boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
              }}
            />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
