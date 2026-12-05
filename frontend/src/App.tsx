import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Briefcase,
  Eye,
  AlertTriangle,
  Network,
  GraduationCap,
  Bot,
  ClipboardList,
  UserPlus,
  RefreshCw,
  BarChart3,
  TrendingUp,
  Bell,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { api, User } from "./api";
import { Login } from "./pages/Login";
import Welcome from "./pages/Welcome";
import AboutUs from "./pages/AboutUs";
import Careers from "./pages/Careers";
import LifeAtCompany from "./pages/LifeAtCompany";
import Resources from "./pages/Resources";
import Contact from "./pages/Contact";
import Register from "./pages/Register";
import { Dashboard, Onboarding, Notifications } from "./pages/Basic";
import { Failure, Twin, Skills } from "./pages/Lab";
import { Work, Recruitment, Reverse, Assistant } from "./pages/Work";
import { Shadow } from "./pages/Shadow";
import { Portal } from "./pages/Portal";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Copilot from "./pages/Copilot";
import Dependencies from "./pages/Dependencies";

// ─── Types ───────────────────────────────────────────────────────────────────

interface NavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  roles: string[];
}

interface NavGroup {
  section: string;
  items: NavItem[];
}

// ─── Navigation definition ───────────────────────────────────────────────────

const NAV_GROUPS: NavGroup[] = [
  {
    section: "WORKSPACE",
    items: [
      { key: "home",      label: "Home",              icon: <LayoutDashboard size={18} />, roles: ["employee", "manager", "hr"] },
      { key: "work",      label: "My Work",            icon: <Briefcase size={18} />,       roles: ["employee", "manager"] },
    ],
  },
  {
    section: "INTELLIGENCE",
    items: [
      { key: "shadow",    label: "Project Shadow",     icon: <Eye size={18} />,             roles: ["employee", "hr"] },
      { key: "fail",      label: "Failure Simulator",  icon: <AlertTriangle size={18} />,   roles: ["employee"] },
      { key: "twin",      label: "Skills & Digital Twin", icon: <Network size={18} />,      roles: ["employee", "manager", "hr"] },
      { key: "skills",    label: "Skills Development", icon: <GraduationCap size={18} />,   roles: ["employee", "manager"] },
      { key: "assistant", label: "AI Assistant",       icon: <Bot size={18} />,             roles: ["employee", "manager", "hr"] },
      { key: "copilot",   label: "AI Copilot",          icon: <Bot size={18} />,             roles: ["employee", "manager", "hr"] },
    ],
  },
  {
    section: "MANAGEMENT",
    items: [
      { key: "onboard",   label: "Smart Onboarding",   icon: <ClipboardList size={18} />,  roles: ["employee"] },
      { key: "recruit",   label: "Recruitment",         icon: <UserPlus size={18} />,       roles: ["hr"] },
      { key: "reverse",   label: "Reverse Onboarding",  icon: <RefreshCw size={18} />,     roles: ["hr", "employee"] },
      { key: "portal",    label: "Manager Portal",      icon: <BarChart3 size={18} />,      roles: ["manager"] },
      { key: "analytics", label: "Analytics & Reports", icon: <TrendingUp size={18} />,    roles: ["manager", "hr"] },
      { key: "dependencies", label: "Dependency Intel", icon: <Network size={18} />, roles: ["employee", "manager", "hr"] },
    ],
  },
  {
    section: "SYSTEM",
    items: [
      { key: "notes",     label: "Notifications",      icon: <Bell size={18} />,            roles: ["employee", "manager", "hr"] },
      { key: "settings",  label: "Settings",            icon: <SettingsIcon size={18} />,   roles: ["employee", "manager", "hr"] },
    ],
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getPageLabel(key: string): string {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((i) => i.key === key);
    if (item) return item.label;
  }
  return key;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getRoleBadgeClass(role: string): string {
  if (role === "manager") return "badge-warning";
  if (role === "hr") return "badge-teal";
  return "badge-cy";
}

// ─── Hex Logo SVG ─────────────────────────────────────────────────────────────

function HexLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <polygon
        points="16,2 28,9 28,23 16,30 4,23 4,9"
        stroke="#32DCEB"
        strokeWidth="1.5"
        fill="rgba(50,220,235,0.08)"
      />
      <circle cx="16" cy="16" r="3.5" fill="#32DCEB" opacity="0.9" />
      <line x1="16" y1="8"    x2="16" y2="12.5" stroke="#32DCEB" strokeWidth="1.2" />
      <line x1="16" y1="19.5" x2="16" y2="24"   stroke="#32DCEB" strokeWidth="1.2" />
      <line x1="9"  y1="11.5" x2="12.5" y2="13.5" stroke="#32DCEB" strokeWidth="1.2" />
      <line x1="19.5" y1="18.5" x2="23" y2="20.5" stroke="#32DCEB" strokeWidth="1.2" />
      <line x1="23"   y1="11.5" x2="19.5" y2="13.5" stroke="#32DCEB" strokeWidth="1.2" />
      <line x1="12.5" y1="18.5" x2="9"   y2="20.5"  stroke="#32DCEB" strokeWidth="1.2" />
    </svg>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

interface SidebarProps {
  user: User;
  page: string;
  onNavigate: (key: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function Sidebar({
  user,
  page,
  onNavigate,
  collapsed,
  onToggleCollapse,
  onSignOut,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const navigate = (key: string) => {
    onNavigate(key);
    onMobileClose();
  };

  const initials = getInitials(user.name);
  const roleBadge = getRoleBadgeClass(user.role);

  const sidebarWidth = collapsed ? 72 : 280;

  const content = (
    <div
      style={{
        width: sidebarWidth,
        minWidth: sidebarWidth,
        background: "#0A1429",
        borderRight: "1px solid #263B5B",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        transition: "width 300ms ease",
        overflow: "hidden",
      }}
    >
      {/* Logo area */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          borderBottom: "1px solid #263B5B",
          padding: collapsed ? "16px 0" : "16px",
          gap: collapsed ? 0 : 10,
          minHeight: 64,
          flexShrink: 0,
        }}
      >
        <HexLogo size={30} />
        {!collapsed && (
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontWeight: 700,
                fontSize: 14,
                color: "#F4F7FB",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              NEXO
            </div>
            <div
              style={{
                fontSize: 11,
                color: "#9BAABD",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Readiness Lab
            </div>
          </div>
        )}
        {/* Collapse toggle — only visible on desktop in expanded sidebar */}
        {!collapsed && (
          <button
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 28,
              height: 28,
              borderRadius: 6,
              border: "none",
              background: "transparent",
              color: "#9BAABD",
              cursor: "pointer",
              flexShrink: 0,
              transition: "background 150ms, color 150ms",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
              (e.currentTarget as HTMLButtonElement).style.color = "#F4F7FB";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "transparent";
              (e.currentTarget as HTMLButtonElement).style.color = "#9BAABD";
            }}
          >
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      {/* Collapsed expand button */}
      {collapsed && (
        <button
          onClick={onToggleCollapse}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "8px 0",
            border: "none",
            borderBottom: "1px solid #263B5B",
            background: "transparent",
            color: "#9BAABD",
            cursor: "pointer",
            transition: "background 150ms, color 150ms",
            flexShrink: 0,
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
            (e.currentTarget as HTMLButtonElement).style.color = "#F4F7FB";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = "transparent";
            (e.currentTarget as HTMLButtonElement).style.color = "#9BAABD";
          }}
        >
          <ChevronRight size={16} />
        </button>
      )}

      {/* Nav groups */}
      <nav style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
        {NAV_GROUPS.map((group) => {
          const visible = group.items.filter((item) =>
            item.roles.includes(user.role)
          );
          if (visible.length === 0) return null;
          return (
            <div key={group.section} style={{ marginBottom: 16 }}>
              {!collapsed && (
                <div
                  className="section-label"
                  style={{ padding: "0 10px", marginBottom: 4 }}
                >
                  {group.section}
                </div>
              )}
              {visible.map((item) => {
                const isActive = page === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => navigate(item.key)}
                    title={collapsed ? item.label : undefined}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: collapsed ? 0 : 10,
                      justifyContent: collapsed ? "center" : "flex-start",
                      width: "100%",
                      padding: "8px 10px",
                      marginBottom: 2,
                      borderRadius: 8,
                      border: "none",
            borderLeft: isActive ? "3px solid #4169F5" : "3px solid transparent",
            background: isActive
              ? "rgba(65,105,245,0.1)"
              : "transparent",
            color: isActive ? "#4169F5" : "#9BAABD",
                      fontSize: 13,
                      cursor: "pointer",
                      transition: "all 150ms",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        (e.currentTarget as HTMLButtonElement).style.background =
                          "rgba(255,255,255,0.05)";
                        (e.currentTarget as HTMLButtonElement).style.color =
                          "#F4F7FB";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        (e.currentTarget as HTMLButtonElement).style.background =
                          "transparent";
                        (e.currentTarget as HTMLButtonElement).style.color =
                          "#9BAABD";
                      }
                    }}
                  >
                    {item.icon}
                    {!collapsed && (
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User card */}
      <div
        style={{
          borderTop: "1px solid #263B5B",
          padding: collapsed ? "12px 0" : "12px",
          display: "flex",
          flexDirection: collapsed ? "column" : "row",
          alignItems: "center",
          gap: 8,
          flexShrink: 0,
        }}
      >
        {/* Avatar */}
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "rgba(65,105,245,0.2)",
            color: "#4169F5",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: 13,
            flexShrink: 0,
          }}
        >
          {initials}
        </div>

        {/* Name + role (expanded only) */}
        {!collapsed && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: "#F4F7FB",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {user.name}
            </div>
            <div style={{ marginTop: 2 }}>
              <span
                style={{
                  fontSize: 10,
                  padding: "1px 6px",
                  borderRadius: 999,
                  fontWeight: 500,
                  display: "inline-flex",
                  alignItems: "center",
                  ...(user.role === "employee"
                    ? { background: "rgba(39,199,217,0.15)", color: "#27C7D9" }
                    : user.role === "manager"
                    ? { background: "rgba(245,158,11,0.15)", color: "#F59E0B" }
                    : { background: "rgba(113,85,232,0.15)", color: "#7155E8" }),
                }}
              >
                {user.role}
              </span>
            </div>
          </div>
        )}

        {/* Sign-out button */}
        <button
          onClick={onSignOut}
          title="Sign out"
          aria-label="Sign out"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 30,
            height: 30,
            borderRadius: 6,
            border: "none",
            background: "transparent",
            color: "#9BAABD",
            cursor: "pointer",
            flexShrink: 0,
            transition: "background 150ms, color 150ms",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
            (e.currentTarget as HTMLButtonElement).style.color = "#F4F7FB";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = "transparent";
            (e.currentTarget as HTMLButtonElement).style.color = "#9BAABD";
          }}
        >
          <LogOut size={15} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div
        className="hidden md:block"
        style={{
          width: sidebarWidth,
          minWidth: sidebarWidth,
          transition: "width 300ms ease, min-width 300ms ease",
          flexShrink: 0,
          height: "100vh",
          position: "sticky",
          top: 0,
        }}
      >
        {content}
      </div>

      {/* Mobile drawer overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 md:hidden"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 40 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onMobileClose}
            />
            <motion.div
              className="fixed inset-y-0 left-0 md:hidden"
              style={{ zIndex: 50 }}
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "tween", duration: 0.22 }}
            >
              {/* Force expanded in mobile drawer */}
              <div
                style={{
                  width: 280,
                  background: "#0A1429",
                  borderRight: "1px solid #263B5B",
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  overflow: "hidden",
                }}
              >
                {/* Mobile logo */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    borderBottom: "1px solid #263B5B",
                    padding: "16px",
                    gap: 10,
                    minHeight: 64,
                    flexShrink: 0,
                  }}
                >
                  <HexLogo size={30} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{ fontWeight: 700, fontSize: 14, color: "#F4F7FB" }}
                    >
                      NEXO
                    </div>
                    <div style={{ fontSize: 11, color: "#9BAABD" }}>
                      Readiness Lab
                    </div>
                  </div>
                  <button
                    onClick={onMobileClose}
                    aria-label="Close menu"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      border: "none",
                      background: "transparent",
                      color: "#9BAABD",
                      cursor: "pointer",
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                </div>

                {/* Mobile nav */}
                <nav style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
                  {NAV_GROUPS.map((group) => {
                    const visible = group.items.filter((item) =>
                      item.roles.includes(user.role)
                    );
                    if (visible.length === 0) return null;
                    return (
                      <div key={group.section} style={{ marginBottom: 16 }}>
                        <div
                          className="section-label"
                          style={{ padding: "0 10px", marginBottom: 4 }}
                        >
                          {group.section}
                        </div>
                        {visible.map((item) => {
                          const isActive = page === item.key;
                          return (
                            <button
                              key={item.key}
                              onClick={() => navigate(item.key)}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                width: "100%",
                                padding: "8px 10px",
                                marginBottom: 2,
                                borderRadius: 8,
                                border: "none",
                                borderLeft: isActive
                                  ? "3px solid #4169F5"
                                  : "2px solid transparent",
                                background: isActive
                                  ? "rgba(65,105,245,0.1)"
                                  : "transparent",
                                color: isActive ? "#4169F5" : "#9BAABD",
                                fontSize: 13,
                                cursor: "pointer",
                              }}
                            >
                              {item.icon}
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </nav>

                {/* Mobile user card */}
                <div
                  style={{
                    borderTop: "1px solid #263B5B",
                    padding: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "rgba(65,105,245,0.2)",
                      color: "#4169F5",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    {initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: "#F4F7FB",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {user.name}
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        padding: "1px 6px",
                        borderRadius: 999,
                        fontWeight: 500,
                        display: "inline-flex",
                        alignItems: "center",
                        ...(user.role === "employee"
                          ? { background: "rgba(39,199,217,0.15)", color: "#27C7D9" }
                          : user.role === "manager"
                          ? { background: "rgba(245,158,11,0.15)", color: "#F59E0B" }
                          : { background: "rgba(113,85,232,0.15)", color: "#7155E8" }),
                      }}
                    >
                      {user.role}
                    </span>
                  </div>
                  <button
                    onClick={onSignOut}
                    title="Sign out"
                    aria-label="Sign out"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 30,
                      height: 30,
                      borderRadius: 6,
                      border: "none",
                      background: "transparent",
                      color: "#9BAABD",
                      cursor: "pointer",
                    }}
                  >
                    <LogOut size={15} />
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Top bar ──────────────────────────────────────────────────────────────────

interface TopBarProps {
  user: User;
  page: string;
  onMobileMenuOpen: () => void;
  unreadCount: number;
  onNavigate: (key: string) => void;
  onSignOut: () => void;
}

function TopBar({
  user,
  page,
  onMobileMenuOpen,
  unreadCount,
  onNavigate,
  onSignOut,
}: TopBarProps) {
  const [avatarOpen, setAvatarOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const initials = getInitials(user.name);

  useEffect(() => {
    if (!avatarOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setAvatarOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [avatarOpen]);

  return (
    <header
      style={{
        height: 64,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "0 16px",
        background: "#0B1530",
        borderBottom: "1px solid #263B5B",
        position: "sticky",
        top: 0,
        zIndex: 30,
        flexShrink: 0,
      }}
    >
      {/* Mobile hamburger */}
      <button
        className="md:hidden"
        onClick={onMobileMenuOpen}
        aria-label="Open menu"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 36,
          height: 36,
          borderRadius: 8,
          border: "none",
          background: "transparent",
          color: "#9BAABD",
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <Menu size={20} />
      </button>

      {/* Breadcrumb */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          flex: 1,
          fontSize: 13,
          minWidth: 0,
        }}
      >
        <span style={{ color: "#9BAABD" }}>NEXO</span>
        <ChevronRight size={13} style={{ color: "#263B5B", flexShrink: 0 }} />
        <span style={{ color: "#F4F7FB", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {getPageLabel(page)}
        </span>
      </div>

      {/* Search bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid #263B5B",
          borderRadius: 8,
          padding: "0 10px",
          width: 220,
          flexShrink: 0,
        }}
        className="hidden sm:flex"
      >
        <Search size={14} style={{ color: "#9BAABD", flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Search..."
          style={{
            background: "transparent",
            border: "none",
            outline: "none",
            color: "#F4F7FB",
            fontSize: 13,
            width: "100%",
          }}
        />
      </div>

      {/* Notification bell */}
      <button
        onClick={() => onNavigate("notes")}
        aria-label="Notifications"
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 36,
          height: 36,
          borderRadius: 8,
          border: "none",
          background: "transparent",
          color: "#9BAABD",
          cursor: "pointer",
          flexShrink: 0,
          transition: "background 150ms, color 150ms",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
          (e.currentTarget as HTMLButtonElement).style.color = "#27C7D9";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = "transparent";
          (e.currentTarget as HTMLButtonElement).style.color = "#9BAABD";
        }}
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "#F06472",
              display: "block",
            }}
          />
        )}
      </button>

      {/* Avatar / user menu */}
      <div ref={popoverRef} style={{ position: "relative", flexShrink: 0 }}>
        <button
          onClick={() => setAvatarOpen((v) => !v)}
          aria-label="User menu"
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            border: "none",
            background: "rgba(65,105,245,0.2)",
            color: "#32DCEB",
            fontWeight: 700,
            fontSize: 12,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "background 150ms",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(65,105,245,0.3)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(65,105,245,0.2)";
          }}
        >
          {initials}
        </button>

        <AnimatePresence>
          {avatarOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              transition={{ duration: 0.15 }}
              style={{
                position: "absolute",
                right: 0,
                top: 44,
                zIndex: 50,
                width: 224,
                borderRadius: 12,
                border: "1px solid #263B5B",
                background: "rgba(10,20,41,0.97)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
                padding: 16,
              }}
            >
              <div
                style={{
                  paddingBottom: 12,
                  marginBottom: 12,
                  borderBottom: "1px solid #263B5B",
                }}
              >
                <div style={{ fontWeight: 600, color: "#F4F7FB", fontSize: 14 }}>
                  {user.name}
                </div>
                <div style={{ fontSize: 12, color: "#9BAABD", marginTop: 2 }}>
                  {user.email}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "#9BAABD",
                    marginTop: 2,
                    textTransform: "capitalize",
                  }}
                >
                  {user.role}
                </div>
                {user.employee_code && (
                  <div style={{ fontSize: 12, color: "#9BAABD", marginTop: 2 }}>
                    ID: {user.employee_code}
                  </div>
                )}
              </div>
              <button
                onClick={() => {
                  setAvatarOpen(false);
                  onSignOut();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  padding: "6px 8px",
                  borderRadius: 8,
                  border: "none",
                  background: "transparent",
                  color: "#9BAABD",
                  fontSize: 13,
                  cursor: "pointer",
                  transition: "background 150ms, color 150ms",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
                  (e.currentTarget as HTMLButtonElement).style.color = "#27C7D9";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                  (e.currentTarget as HTMLButtonElement).style.color = "#9BAABD";
                }}
              >
                <LogOut size={14} />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState("home");
  const [ready, setReady] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  // Auth bootstrap
  useEffect(() => {
    if (localStorage.getItem("token")) {
      api<User>("/auth/me")
        .then(setUser)
        .catch(() => localStorage.clear())
        .finally(() => setReady(true));
    } else {
      setReady(true);
    }
  }, []);

  // Fetch unread notification count
  useEffect(() => {
    if (!user) return;
    api<unknown>("/notifications")
      .then((data) => {
        if (Array.isArray(data)) {
          const unread = (data as Array<{ read?: boolean }>).filter(
            (n) => n.read === false
          ).length;
          setUnreadCount(unread);
        } else {
          setUnreadCount(0);
        }
      })
      .catch(() => setUnreadCount(0));
  }, [user]);

  const signOut = () => {
    localStorage.clear();
    setUser(null);
    navigate("/");
  };

  const handleLogin = (u: User) => {
    setUser(u);
    navigate("/dashboard");
  };

  if (!ready) {
    // On public routes, don't block render waiting for auth check
    const publicPaths = ["/", "/about", "/careers", "/life-at-company", "/life-at-nexo", "/resources", "/contact", "/register"];
    const isPublic = publicPaths.includes(window.location.pathname);
    if (!isPublic) {
      return (
        <div
          style={{
            display: "flex",
            minHeight: "100vh",
            alignItems: "center",
            justifyContent: "center",
            background: "#0D1933",
            color: "#4169F5",
          }}
        >
          <div
            style={{
              fontSize: 13,
              letterSpacing: "0.1em",
              animation: "pulse 2s infinite",
            }}
          >
            Loading…
          </div>
        </div>
      );
    }
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Welcome />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/careers" element={<Careers />} />
      <Route path="/life-at-company" element={<LifeAtCompany />} />
      <Route path="/life-at-nexo" element={<LifeAtCompany />} />
      <Route path="/resources" element={<Resources />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login onLogin={handleLogin} />} />
      
      {/* Protected routes */}
      <Route path="/dashboard" element={user ? <AuthenticatedShell user={user} page={page} setPage={setPage} signOut={signOut} sidebarCollapsed={sidebarCollapsed} setSidebarCollapsed={setSidebarCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} unreadCount={unreadCount} /> : <Navigate to="/login" replace />} />
      <Route path="/*" element={user ? <AuthenticatedShell user={user} page={page} setPage={setPage} signOut={signOut} sidebarCollapsed={sidebarCollapsed} setSidebarCollapsed={setSidebarCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} unreadCount={unreadCount} /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}

// ─── Authenticated Shell ──────────────────────────────────────────────────────

function AuthenticatedShell({
  user,
  page,
  setPage,
  signOut,
  sidebarCollapsed,
  setSidebarCollapsed,
  mobileOpen,
  setMobileOpen,
  unreadCount,
}: {
  user: User;
  page: string;
  setPage: (p: string) => void;
  signOut: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean | ((prev: boolean) => boolean)) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  unreadCount: number;
}) {
  // Page routing map
  const renderPage = () => {
    switch (page) {
      case "home":
        return <Dashboard user={user} setPage={setPage} />;
      case "work":
        return <Work user={user} />;
      case "shadow":
        return <Shadow user={user} />;
      case "fail":
        return <Failure />;
      case "twin":
        return <Twin user={user} />;
      case "skills":
        return <Skills user={user} />;
      case "assistant":
        return <Assistant />;
      case "onboard":
        return <Onboarding />;
      case "recruit":
        return <Recruitment user={user} />;
      case "reverse":
        return <Reverse user={user} />;
      case "portal":
        return <Portal user={user} />;
      case "analytics":
        return <Analytics user={user} />;
      case "notes":
        return <Notifications />;
      case "settings":
        return <Settings user={user} />;
      case "copilot":
        return <Copilot user={user} />;
      case "dependencies":
        return <Dependencies userRole={user.role} />;
      default:
        return <Dashboard user={user} setPage={setPage} />;
    }
  };

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        overflow: "hidden",
        position: "relative",
        background: "#0B1530",
      }}
    >
      {/* Building background image with dark overlay */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          backgroundImage: "url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1600&q=90')",
          backgroundSize: "cover",
          backgroundPosition: "center right",
          backgroundRepeat: "no-repeat",
        }}
      />
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          background: "rgba(13,25,51,0.92)",
        }}
      />
      {/* All content sits above the background */}
      <div style={{ position: "relative", zIndex: 2, display: "flex", width: "100%", height: "100%", overflow: "hidden" }}>
      <Sidebar
        user={user}
        page={page}
        onNavigate={setPage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        onSignOut={signOut}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          overflow: "hidden",
          minWidth: 0,
        }}
      >
        <TopBar
          user={user}
          page={page}
          onMobileMenuOpen={() => setMobileOpen(true)}
          unreadCount={unreadCount}
          onNavigate={setPage}
          onSignOut={signOut}
        />

        <main
          style={{
            flex: 1,
            overflowY: "auto",
            background: "#0D1933",
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex-1 overflow-y-auto p-6"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      </div>{/* end zIndex wrapper */}
    </div>
  );
}
