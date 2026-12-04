import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

function HexLogo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <polygon
          points="17,2 30,9.5 30,24.5 17,32 4,24.5 4,9.5"
          stroke="#365FE8"
          strokeWidth="1.5"
          fill="rgba(54,95,232,0.1)"
        />
        <circle cx="17" cy="17" r="4" fill="#365FE8" />
        <line x1="17" y1="8" x2="17" y2="13" stroke="#365FE8" strokeWidth="1.3" />
        <line x1="17" y1="21" x2="17" y2="26" stroke="#365FE8" strokeWidth="1.3" />
        <line x1="10" y1="12.5" x2="13.5" y2="14.5" stroke="#365FE8" strokeWidth="1.3" />
        <line x1="20.5" y1="19.5" x2="24" y2="21.5" stroke="#365FE8" strokeWidth="1.3" />
        <line x1="24" y1="12.5" x2="20.5" y2="14.5" stroke="#365FE8" strokeWidth="1.3" />
        <line x1="13.5" y1="19.5" x2="10" y2="21.5" stroke="#365FE8" strokeWidth="1.3" />
      </svg>
      <span style={{ fontWeight: 800, fontSize: 18, color: "#0B1733", letterSpacing: "-0.3px" }}>
        READINESS LAB
      </span>
    </div>
  );
}

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "About Us", to: "/about" },
  { label: "Careers", to: "/careers" },
  { label: "Life at Company", to: "/life-at-company" },
  { label: "Resources", to: "/resources" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (to: string) =>
    to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        backgroundColor: "#ffffff",
        boxShadow: "0 1px 12px rgba(0,0,0,0.07)",
        borderBottom: "1px solid #E2E8F0",
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "0 24px",
          height: 72,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <Link to="/" style={{ textDecoration: "none" }}>
          <HexLogo />
        </Link>

        {/* Desktop nav links */}
        <div
          className="hidden md:flex"
          style={{ alignItems: "center", gap: 28 }}
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              style={{
                textDecoration: "none",
                fontSize: 14,
                fontWeight: 500,
                color: isActive(link.to) ? "#365FE8" : "#172033",
                borderBottom: isActive(link.to) ? "2px solid #365FE8" : "2px solid transparent",
                paddingBottom: 2,
                transition: "color 0.2s, border-color 0.2s",
              }}
              onMouseEnter={(e) => {
                if (!isActive(link.to)) {
                  (e.currentTarget as HTMLAnchorElement).style.color = "#365FE8";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive(link.to)) {
                  (e.currentTarget as HTMLAnchorElement).style.color = "#172033";
                }
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* CTA Buttons */}
        <div
          className="hidden md:flex"
          style={{ alignItems: "center", gap: 12 }}
        >
          <Link
            to="/login"
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#0B1733",
              border: "1.5px solid #0B1733",
              borderRadius: 8,
              padding: "8px 20px",
              textDecoration: "none",
              transition: "background 0.2s, color 0.2s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#0B1733";
              (e.currentTarget as HTMLAnchorElement).style.color = "#ffffff";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent";
              (e.currentTarget as HTMLAnchorElement).style.color = "#0B1733";
            }}
          >
            Employee Login
          </Link>
          <Link
            to="/register"
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#ffffff",
              background: "linear-gradient(135deg, #365FE8 0%, #6950E8 100%)",
              border: "none",
              borderRadius: 8,
              padding: "9px 22px",
              textDecoration: "none",
              boxShadow: "0 4px 14px rgba(54,95,232,0.3)",
              transition: "opacity 0.2s, transform 0.2s",
              display: "inline-block",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.opacity = "0.9";
              (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.opacity = "1";
              (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(0)";
            }}
          >
            Join Us →
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            gap: 5,
            padding: 4,
          }}
          aria-label="Toggle menu"
        >
          <span
            style={{
              display: "block",
              width: 22,
              height: 2,
              background: "#172033",
              borderRadius: 2,
              transition: "transform 0.3s",
              transform: menuOpen ? "translateY(7px) rotate(45deg)" : "none",
            }}
          />
          <span
            style={{
              display: "block",
              width: 22,
              height: 2,
              background: "#172033",
              borderRadius: 2,
              opacity: menuOpen ? 0 : 1,
              transition: "opacity 0.3s",
            }}
          />
          <span
            style={{
              display: "block",
              width: 22,
              height: 2,
              background: "#172033",
              borderRadius: 2,
              transition: "transform 0.3s",
              transform: menuOpen ? "translateY(-7px) rotate(-45deg)" : "none",
            }}
          />
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            style={{
              overflow: "hidden",
              backgroundColor: "#ffffff",
              borderTop: "1px solid rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ padding: "16px 24px 20px" }}>
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    textDecoration: "none",
                    padding: "10px 0",
                    fontSize: 15,
                    fontWeight: 500,
                    color: isActive(link.to) ? "#365FE8" : "#172033",
                    borderBottom: "1px solid rgba(0,0,0,0.05)",
                  }}
                >
                  {link.label}
                </Link>
              ))}
              <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  style={{
                    textAlign: "center",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#0B1733",
                    border: "1.5px solid #0B1733",
                    borderRadius: 8,
                    padding: "10px 20px",
                    textDecoration: "none",
                  }}
                >
                  Employee Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  style={{
                    textAlign: "center",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#ffffff",
                    background: "linear-gradient(135deg, #365FE8 0%, #6950E8 100%)",
                    border: "none",
                    borderRadius: 8,
                    padding: "11px 20px",
                    textDecoration: "none",
                    display: "block",
                  }}
                >
                  Join Us →
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
