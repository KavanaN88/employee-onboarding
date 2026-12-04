import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

function NexoLogo({ dark = false }: { dark?: boolean }) {
  const textColor = dark ? "#0B1630" : "#ffffff";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <rect width="34" height="34" rx="8" fill="#315BDB" />
        <path d="M9 25V9l16 16V9" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
      <span style={{ fontWeight: 800, fontSize: 20, color: textColor, letterSpacing: "-0.5px" }}>NEXO</span>
    </div>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  };

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        backgroundColor: scrolled ? "rgba(255,255,255,0.97)" : "#ffffff",
        boxShadow: scrolled ? "0 2px 20px rgba(0,0,0,0.08)" : "none",
        borderBottom: scrolled ? "none" : "1px solid rgba(49,91,219,0.1)",
        transition: "box-shadow 0.3s, background 0.3s",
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
          <NexoLogo dark />
        </Link>

        {/* Desktop nav links */}
        <div
          className="hidden md:flex"
          style={{ alignItems: "center", gap: 32 }}
        >
          <Link
            to="/"
            style={{
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 500,
              color: "#172033",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#172033")}
          >
            Home
          </Link>
          <Link
            to="/about"
            style={{
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 500,
              color: "#172033",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#172033")}
          >
            About Us
          </Link>
          <Link
            to="/careers"
            style={{
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 500,
              color: "#172033",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#172033")}
          >
            Careers
          </Link>
          <button
            onClick={() => scrollTo("life")}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 500,
              color: "#172033",
              padding: 0,
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#172033")}
          >
            Life at NEXO
          </button>
          <button
            onClick={() => scrollTo("resources")}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 500,
              color: "#172033",
              padding: 0,
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#172033")}
          >
            Resources
          </button>
          <button
            onClick={() => scrollTo("contact")}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 500,
              color: "#172033",
              padding: 0,
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#172033")}
          >
            Contact
          </button>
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
              color: "#0B1630",
              border: "1.5px solid #0B1630",
              borderRadius: 8,
              padding: "8px 20px",
              textDecoration: "none",
              transition: "background 0.2s, color 0.2s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#0B1630";
              (e.currentTarget as HTMLAnchorElement).style.color = "#ffffff";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent";
              (e.currentTarget as HTMLAnchorElement).style.color = "#0B1630";
            }}
          >
            Employee Login
          </Link>
          <Link
            to="/careers"
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#ffffff",
              background: "linear-gradient(135deg, #315BDB 0%, #6854E8 100%)",
              border: "none",
              borderRadius: 8,
              padding: "9px 22px",
              textDecoration: "none",
              boxShadow: "0 4px 14px rgba(49,91,219,0.3)",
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
            Join NEXO →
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
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  textDecoration: "none",
                  padding: "10px 0",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#172033",
                  borderBottom: "1px solid rgba(0,0,0,0.05)",
                }}
              >
                Home
              </Link>
              <Link
                to="/about"
                onClick={() => setMenuOpen(false)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  textDecoration: "none",
                  padding: "10px 0",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#172033",
                  borderBottom: "1px solid rgba(0,0,0,0.05)",
                }}
              >
                About Us
              </Link>
              <Link
                to="/careers"
                onClick={() => setMenuOpen(false)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  textDecoration: "none",
                  padding: "10px 0",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#172033",
                  borderBottom: "1px solid rgba(0,0,0,0.05)",
                }}
              >
                Careers
              </Link>
              <button
                onClick={() => scrollTo("life")}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  padding: "10px 0",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#172033",
                  cursor: "pointer",
                  borderBottom: "1px solid rgba(0,0,0,0.05)",
                }}
              >
                Life at NEXO
              </button>
              <button
                onClick={() => scrollTo("resources")}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  padding: "10px 0",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#172033",
                  cursor: "pointer",
                  borderBottom: "1px solid rgba(0,0,0,0.05)",
                }}
              >
                Resources
              </button>
              <button
                onClick={() => scrollTo("contact")}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  padding: "10px 0",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#172033",
                  cursor: "pointer",
                  borderBottom: "1px solid rgba(0,0,0,0.05)",
                }}
              >
                Contact
              </button>
              <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                <Link
                  to="/login"
                  style={{
                    textAlign: "center",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#0B1630",
                    border: "1.5px solid #0B1630",
                    borderRadius: 8,
                    padding: "10px 20px",
                    textDecoration: "none",
                  }}
                  onClick={() => setMenuOpen(false)}
                >
                  Employee Login
                </Link>
                <Link
                  to="/careers"
                  style={{
                    textAlign: "center",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#ffffff",
                    background: "linear-gradient(135deg, #315BDB 0%, #6854E8 100%)",
                    border: "none",
                    borderRadius: 8,
                    padding: "11px 20px",
                    textDecoration: "none",
                    display: "block",
                  }}
                  onClick={() => setMenuOpen(false)}
                >
                  Join NEXO →
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
