import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

// ─── Icons (inline SVGs) ──────────────────────────────────────────────────────

function IconTech() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect x="2" y="6" width="24" height="16" rx="3" stroke="#315BDB" strokeWidth="1.8" fill="none" />
      <path d="M9 12l3 2-3 2M13 16h4" stroke="#315BDB" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconInnovation() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="12" r="6" stroke="#6854E8" strokeWidth="1.8" fill="none" />
      <path d="M14 18v4M11 22h6" stroke="#6854E8" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 6V4M6 12H4M22 12h2M8.5 8.5L7 7M19.5 8.5L21 7" stroke="#6854E8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconPeople() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="10" cy="10" r="4" stroke="#315BDB" strokeWidth="1.8" fill="none" />
      <circle cx="20" cy="10" r="3" stroke="#315BDB" strokeWidth="1.5" fill="none" />
      <path d="M2 22c0-4 3.6-7 8-7s8 3 8 7" stroke="#315BDB" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M20 15c2.5 0 5 1.5 5 5" stroke="#315BDB" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconSustain() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 4C8.48 4 4 8.48 4 14s4.48 10 10 10 10-4.48 10-10S19.52 4 14 4z" stroke="#6854E8" strokeWidth="1.8" fill="none" />
      <path d="M14 8c-3.3 0-6 2.7-6 6 0 1.6.6 3 1.6 4.1C10.6 19.3 12.2 20 14 20c3.3 0 6-2.7 6-6 0-1.2-.3-2.3-.9-3.2" stroke="#6854E8" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M20 8l-4 4" stroke="#6854E8" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconStar() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <path d="M11 2l2.4 6.6H20l-5.4 3.9 2 6.5L11 15l-5.6 4 2-6.5L2 8.6h6.6L11 2z" stroke="#315BDB" strokeWidth="1.5" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

function IconBriefcase() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect x="4" y="10" width="20" height="14" rx="2" stroke="#315BDB" strokeWidth="1.8" fill="none" />
      <path d="M9 10V7a2 2 0 012-2h6a2 2 0 012 2v3" stroke="#315BDB" strokeWidth="1.8" fill="none" />
      <path d="M4 16h20" stroke="#315BDB" strokeWidth="1.5" />
    </svg>
  );
}

function IconGrad() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 4L2 10l12 6 12-6-12-6z" stroke="#6854E8" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      <path d="M6 13v6c0 2.2 3.6 4 8 4s8-1.8 8-4v-6" stroke="#6854E8" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M24 10v5" stroke="#6854E8" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconAssess() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect x="5" y="4" width="18" height="20" rx="2" stroke="#32DCEB" strokeWidth="1.8" fill="none" />
      <path d="M9 10h10M9 14h8M9 18h6" stroke="#32DCEB" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconTarget() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="10" stroke="#32DCEB" strokeWidth="1.8" fill="none" />
      <circle cx="14" cy="14" r="6" stroke="#32DCEB" strokeWidth="1.5" fill="none" />
      <circle cx="14" cy="14" r="2.5" fill="#32DCEB" />
    </svg>
  );
}

function IconBook() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M6 4h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2z" stroke="#32DCEB" strokeWidth="1.8" fill="none" />
      <path d="M9 10h10M9 14h8M9 18h6" stroke="#32DCEB" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconChart() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M4 22h20" stroke="#32DCEB" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7 22v-7M12 22v-11M17 22v-5M22 22V9" stroke="#32DCEB" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// Resource icons
function IconLearn() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="10" stroke="#315BDB" strokeWidth="1.8" fill="none" />
      <path d="M14 9v5l3 2" stroke="#315BDB" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconGrowth() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M4 22l7-9 4 4 4-6 6 7" stroke="#6854E8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function IconSkills() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 4a4 4 0 100 8 4 4 0 000-8z" stroke="#315BDB" strokeWidth="1.8" fill="none" />
      <path d="M6 24a8 8 0 0116 0" stroke="#315BDB" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconCareerGrowth() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M5 22V14l9-9 9 9v8" stroke="#6854E8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="10" y="16" width="8" height="6" rx="1" stroke="#6854E8" strokeWidth="1.6" fill="none" />
    </svg>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────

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

function Navbar() {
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
        <NexoLogo dark />

        {/* Desktop nav links */}
        <div
          className="hidden md:flex"
          style={{ alignItems: "center", gap: 32 }}
        >
          <button
            onClick={() => scrollTo("hero")}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500, color: "#172033", padding: 0, transition: "color 0.2s" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#172033")}
          >
            Home
          </button>
          <Link
            to="/about"
            style={{ textDecoration: "none", fontSize: 14, fontWeight: 500, color: "#172033", transition: "color 0.2s" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#172033")}
          >
            About Us
          </Link>
          <Link
            to="/careers"
            style={{ textDecoration: "none", fontSize: 14, fontWeight: 500, color: "#172033", transition: "color 0.2s" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#172033")}
          >
            Careers
          </Link>
          <button
            onClick={() => scrollTo("life")}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500, color: "#172033", padding: 0, transition: "color 0.2s" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#172033")}
          >
            Life at NEXO
          </button>
          <button
            onClick={() => scrollTo("resources")}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500, color: "#172033", padding: 0, transition: "color 0.2s" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#315BDB")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#172033")}
          >
            Resources
          </button>
          <button
            onClick={() => scrollTo("contact")}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500, color: "#172033", padding: 0, transition: "color 0.2s" }}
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
              display: "inline-block",
              boxShadow: "0 4px 14px rgba(49,91,219,0.3)",
              transition: "opacity 0.2s, transform 0.2s",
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
              <button
                onClick={() => scrollTo("hero")}
                style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "10px 0", fontSize: 15, fontWeight: 500, color: "#172033", cursor: "pointer", borderBottom: "1px solid rgba(0,0,0,0.05)" }}
              >
                Home
              </button>
              <Link
                to="/about"
                onClick={() => setMenuOpen(false)}
                style={{ display: "block", width: "100%", textAlign: "left", textDecoration: "none", padding: "10px 0", fontSize: 15, fontWeight: 500, color: "#172033", borderBottom: "1px solid rgba(0,0,0,0.05)" }}
              >
                About Us
              </Link>
              <Link
                to="/careers"
                onClick={() => setMenuOpen(false)}
                style={{ display: "block", width: "100%", textAlign: "left", textDecoration: "none", padding: "10px 0", fontSize: 15, fontWeight: 500, color: "#172033", borderBottom: "1px solid rgba(0,0,0,0.05)" }}
              >
                Careers
              </Link>
              <button
                onClick={() => scrollTo("life")}
                style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "10px 0", fontSize: 15, fontWeight: 500, color: "#172033", cursor: "pointer", borderBottom: "1px solid rgba(0,0,0,0.05)" }}
              >
                Life at NEXO
              </button>
              <button
                onClick={() => scrollTo("resources")}
                style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "10px 0", fontSize: 15, fontWeight: 500, color: "#172033", cursor: "pointer", borderBottom: "1px solid rgba(0,0,0,0.05)" }}
              >
                Resources
              </button>
              <button
                onClick={() => scrollTo("contact")}
                style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "10px 0", fontSize: 15, fontWeight: 500, color: "#172033", cursor: "pointer", borderBottom: "1px solid rgba(0,0,0,0.05)" }}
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

// ─── Hero Section ─────────────────────────────────────────────────────────────

function HeroSection() {
  const navigate = useNavigate();
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const features = [
    { icon: <IconTech />, label: "Technology", desc: "Cutting-edge digital tools" },
    { icon: <IconInnovation />, label: "Innovation", desc: "Creative, forward-thinking" },
    { icon: <IconPeople />, label: "People-First", desc: "Employees at the heart" },
    { icon: <IconSustain />, label: "Sustainability", desc: "Long-term positive impact" },
  ];

  return (
    <section
      id="hero"
      style={{
        minHeight: "100vh",
        backgroundColor: "#0B1630",
        paddingTop: 72,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Main hero content */}
      <div
        style={{
          flex: 1,
          maxWidth: 1280,
          margin: "0 auto",
          padding: "80px 24px 60px",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 60,
          alignItems: "center",
          width: "100%",
        }}
        className="hero-grid"
      >
        {/* Left content */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <div
            style={{
              display: "inline-block",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.15em",
              color: "#EAF0FF",
              backgroundColor: "rgba(49,91,219,0.3)",
              padding: "5px 14px",
              borderRadius: 20,
              marginBottom: 24,
              textTransform: "uppercase",
              border: "1px solid rgba(49,91,219,0.5)",
            }}
          >
            Welcome to NEXO
          </div>

          <h1
            style={{
              fontSize: "clamp(36px, 5vw, 60px)",
              fontWeight: 800,
              color: "#ffffff",
              lineHeight: 1.15,
              marginBottom: 24,
              letterSpacing: "-1px",
            }}
          >
            Building Tomorrow,{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #315BDB, #6854E8)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Together.
            </span>
          </h1>

          <p
            style={{
              fontSize: 17,
              color: "rgba(255,255,255,0.72)",
              lineHeight: 1.7,
              marginBottom: 36,
              maxWidth: 500,
            }}
          >
            A technology-driven company creating innovative, scalable and impactful solutions for a better world.
          </p>

          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <button
              onClick={() => navigate("/careers")}
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#ffffff",
                background: "linear-gradient(135deg, #315BDB 0%, #6854E8 100%)",
                border: "none",
                borderRadius: 10,
                padding: "14px 28px",
                cursor: "pointer",
                boxShadow: "0 6px 24px rgba(49,91,219,0.4)",
                transition: "transform 0.2s, box-shadow 0.2s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-2px)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 10px 32px rgba(49,91,219,0.5)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 6px 24px rgba(49,91,219,0.4)";
              }}
            >
              Explore Careers →
            </button>
            <Link
              to="/about"
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#ffffff",
                background: "transparent",
                border: "1.5px solid rgba(255,255,255,0.4)",
                borderRadius: 10,
                padding: "14px 28px",
                textDecoration: "none",
                display: "inline-block",
                transition: "border-color 0.2s, background 0.2s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor = "rgba(255,255,255,0.8)";
                (e.currentTarget as HTMLAnchorElement).style.background = "rgba(255,255,255,0.08)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor = "rgba(255,255,255,0.4)";
                (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
              }}
            >
              About NEXO
            </Link>
          </div>
        </motion.div>

        {/* Right content — screenshot image */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
          style={{ display: "flex", justifyContent: "center", alignItems: "center" }}
        >
          <img
            src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&q=85"
            alt="NEXO Platform"
            style={{
              objectFit: "contain",
              borderRadius: "12px",
              boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
              maxWidth: "100%",
              width: "100%",
              minHeight: 320,
              backgroundColor: "rgba(49,91,219,0.1)",
              border: "1px solid rgba(49,91,219,0.3)",
            }}
          />
        </motion.div>
      </div>

      {/* Feature highlights bar */}
      <div
        style={{
          borderTop: "1px solid rgba(255,255,255,0.08)",
          backgroundColor: "rgba(255,255,255,0.03)",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "32px 24px",
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 24,
          }}
          className="features-grid"
        >
          {features.map((f, i) => (
            <motion.div
              key={f.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 + i * 0.1 }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 12,
                  backgroundColor: "rgba(49,91,219,0.15)",
                  border: "1px solid rgba(49,91,219,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {f.icon}
              </div>
              <div>
                <div style={{ fontWeight: 700, color: "#ffffff", fontSize: 14 }}>{f.label}</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>{f.desc}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── About Section ────────────────────────────────────────────────────────────

function AboutSection() {
  const values = [
    { title: "Innovation", desc: "Embracing new ideas to shape the future." },
    { title: "Collaboration", desc: "Building success through shared effort." },
    { title: "Continuous Growth", desc: "Investing in people and potential." },
  ];

  return (
    <section
      id="about"
      style={{ backgroundColor: "#ffffff", padding: "96px 24px" }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          style={{ marginBottom: 60 }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#315BDB", marginBottom: 12 }}>
            Who We Are
          </div>
          <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, color: "#172033", lineHeight: 1.2, letterSpacing: "-0.5px" }}>
            A Company Built on<br />People and Purpose
          </h2>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 64,
            alignItems: "center",
          }}
          className="about-grid"
        >
          {/* Left */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <p style={{ fontSize: 17, color: "#687386", lineHeight: 1.75, marginBottom: 36 }}>
              NEXO is a technology-driven organization focused on innovation, employee development, professional growth and building future-ready talent.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {values.map((v) => (
                <div
                  key={v.title}
                  style={{
                    padding: "18px 20px",
                    borderRadius: 12,
                    backgroundColor: "#F7F8FC",
                    border: "1px solid rgba(49,91,219,0.1)",
                    display: "flex",
                    gap: 14,
                    alignItems: "flex-start",
                  }}
                >
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      backgroundColor: "#315BDB",
                      marginTop: 7,
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, color: "#172033", fontSize: 15, marginBottom: 4 }}>{v.title}</div>
                    <div style={{ fontSize: 13, color: "#687386", lineHeight: 1.5 }}>{v.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <img
              src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&q=80"
              alt="NEXO Office"
              style={{
                borderRadius: "12px",
                objectFit: "cover",
                width: "100%",
                height: "400px",
                backgroundColor: "#EAF0FF",
                border: "1px solid rgba(49,91,219,0.1)",
              }}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── Life at NEXO Section ─────────────────────────────────────────────────────

function LifeSection() {
  const badges = [
    "Collaborative Environment",
    "Learning Culture",
    "Professional Growth",
    "Teamwork",
  ];

  return (
    <section
      id="life"
      style={{ backgroundColor: "#F7F8FC", padding: "96px 24px" }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          style={{ marginBottom: 60, textAlign: "center" }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#315BDB", marginBottom: 12 }}>
            Life at NEXO
          </div>
          <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, color: "#172033", lineHeight: 1.2, letterSpacing: "-0.5px" }}>
            Where People and Innovation<br />Grow Together
          </h2>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 64,
            alignItems: "center",
          }}
          className="life-grid"
        >
          {/* Left — image */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <img
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900&q=80"
              alt="NEXO Team"
              style={{
                borderRadius: "12px",
                objectFit: "cover",
                width: "100%",
                height: "400px",
                backgroundColor: "#EAF0FF",
                border: "1px solid rgba(49,91,219,0.1)",
              }}
            />
          </motion.div>

          {/* Right — text */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <p style={{ fontSize: 17, color: "#687386", lineHeight: 1.75, marginBottom: 36 }}>
              At NEXO, we foster an environment where every individual can thrive. Our culture is rooted in continuous learning, collaboration, and a shared mission to create meaningful impact.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {badges.map((badge) => (
                <span
                  key={badge}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 24,
                    backgroundColor: "#EAF0FF",
                    color: "#315BDB",
                    fontSize: 13,
                    fontWeight: 600,
                    border: "1px solid rgba(49,91,219,0.2)",
                  }}
                >
                  {badge}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── Careers Section ──────────────────────────────────────────────────────────

function CareersSection() {
  const roles = [
    { icon: <IconTech />, title: "Technology Roles", desc: "Engineers, developers, architects, and data scientists building the future." },
    { icon: <IconBriefcase />, title: "Management Roles", desc: "Leaders who inspire teams, drive strategy, and deliver results." },
    { icon: <IconGrad />, title: "Graduate Programs", desc: "Kickstart your career with our structured graduate program." },
  ];

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="careers"
      style={{ backgroundColor: "#ffffff", padding: "96px 24px" }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: 60 }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#315BDB", marginBottom: 12 }}>
            Careers
          </div>
          <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, color: "#172033", lineHeight: 1.2, letterSpacing: "-0.5px", marginBottom: 20 }}>
            Build Your Future With NEXO
          </h2>
          <p style={{ fontSize: 17, color: "#687386", maxWidth: 540, margin: "0 auto 36px" }}>
            Join a team of passionate professionals driving innovation across technology, management, and beyond.
          </p>

          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              onClick={() => scrollTo("contact")}
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#ffffff",
                background: "linear-gradient(135deg, #315BDB 0%, #6854E8 100%)",
                border: "none",
                borderRadius: 10,
                padding: "13px 28px",
                cursor: "pointer",
                boxShadow: "0 6px 24px rgba(49,91,219,0.3)",
                transition: "transform 0.2s",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.transform = "translateY(-2px)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)")}
            >
              Explore Opportunities
            </button>
            <button
              onClick={() => scrollTo("contact")}
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#315BDB",
                background: "transparent",
                border: "1.5px solid #315BDB",
                borderRadius: 10,
                padding: "13px 28px",
                cursor: "pointer",
                transition: "background 0.2s, color 0.2s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "#315BDB";
                (e.currentTarget as HTMLButtonElement).style.color = "#ffffff";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                (e.currentTarget as HTMLButtonElement).style.color = "#315BDB";
              }}
            >
              Join Our Team
            </button>
          </div>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 28,
          }}
          className="careers-grid"
        >
          {roles.map((role, i) => (
            <motion.div
              key={role.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              style={{
                padding: "32px 28px",
                borderRadius: 16,
                backgroundColor: "#F7F8FC",
                border: "1px solid rgba(49,91,219,0.1)",
                transition: "box-shadow 0.25s, transform 0.25s",
              }}
              whileHover={{ y: -4, boxShadow: "0 12px 32px rgba(49,91,219,0.12)" }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  backgroundColor: "#EAF0FF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 20,
                }}
              >
                {role.icon}
              </div>
              <h3 style={{ fontWeight: 700, color: "#172033", fontSize: 17, marginBottom: 10 }}>{role.title}</h3>
              <p style={{ fontSize: 14, color: "#687386", lineHeight: 1.65 }}>{role.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Platform Section ─────────────────────────────────────────────────────────

function PlatformSection() {
  const features = [
    { icon: <IconAssess />, title: "Skill Assessment", desc: "Evaluate and benchmark employee skills across all domains." },
    { icon: <IconTarget />, title: "Readiness Evaluation", desc: "Determine workforce readiness for evolving business needs." },
    { icon: <IconBook />, title: "Personalized Learning", desc: "Tailored learning paths designed for individual growth." },
    { icon: <IconChart />, title: "Performance Insights", desc: "Data-driven analytics for informed decisions." },
  ];

  return (
    <section
      id="platform"
      style={{ backgroundColor: "#0B1630", padding: "96px 24px" }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: 60 }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#EAF0FF", marginBottom: 12, opacity: 0.7 }}>
            Our Platform
          </div>
          <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, color: "#ffffff", lineHeight: 1.2, letterSpacing: "-0.5px", marginBottom: 20 }}>
            Intelligent Employee<br />Readiness Lab
          </h2>
          <p style={{ fontSize: 17, color: "rgba(255,255,255,0.6)", maxWidth: 580, margin: "0 auto 48px" }}>
            A comprehensive platform empowering organizations to assess, develop, and optimize their workforce through data-driven insights and personalized learning journeys.
          </p>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 24,
            marginBottom: 48,
          }}
          className="platform-grid"
        >
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              style={{
                padding: "28px 24px",
                borderRadius: 16,
                backgroundColor: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                transition: "background 0.25s, border-color 0.25s",
              }}
              whileHover={{ backgroundColor: "rgba(49,91,219,0.15)", borderColor: "rgba(49,91,219,0.4)" } as never}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 12,
                  backgroundColor: "rgba(50,220,235,0.1)",
                  border: "1px solid rgba(50,220,235,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 18,
                }}
              >
                {f.icon}
              </div>
              <h3 style={{ fontWeight: 700, color: "#ffffff", fontSize: 15, marginBottom: 8 }}>{f.title}</h3>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", lineHeight: 1.6 }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>

        <div style={{ textAlign: "center" }}>
          <Link
            to="/login"
            style={{
              display: "inline-block",
              fontSize: 15,
              fontWeight: 600,
              color: "#ffffff",
              background: "linear-gradient(135deg, #315BDB 0%, #6854E8 100%)",
              borderRadius: 10,
              padding: "14px 32px",
              textDecoration: "none",
              boxShadow: "0 6px 24px rgba(49,91,219,0.4)",
              transition: "transform 0.2s",
            }}
          >
            Explore Platform →
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Resources Section ────────────────────────────────────────────────────────

function ResourcesSection() {
  const resources = [
    { icon: <IconLearn />, title: "Learning Resources", desc: "Access curated content, courses, and training materials to build your expertise." },
    { icon: <IconSkills />, title: "Employee Development", desc: "Programs and tools designed to accelerate professional growth at every level." },
    { icon: <IconStar />, title: "Skills & Assessments", desc: "Measure and benchmark competencies with structured assessment frameworks." },
    { icon: <IconCareerGrowth />, title: "Career Growth", desc: "Discover pathways, mentorship, and guidance to reach your career goals." },
  ];

  return (
    <section
      id="resources"
      style={{ backgroundColor: "#F7F8FC", padding: "96px 24px" }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: 60 }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#315BDB", marginBottom: 12 }}>
            Resources
          </div>
          <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, color: "#172033", lineHeight: 1.2, letterSpacing: "-0.5px" }}>
            Everything You Need<br />to Grow
          </h2>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 24,
          }}
          className="resources-grid"
        >
          {resources.map((r, i) => (
            <motion.div
              key={r.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              style={{
                padding: "32px 24px",
                borderRadius: 16,
                backgroundColor: "#ffffff",
                border: "1px solid rgba(49,91,219,0.08)",
                boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
                transition: "transform 0.25s, box-shadow 0.25s",
              }}
              whileHover={{ y: -4, boxShadow: "0 12px 32px rgba(49,91,219,0.1)" } as never}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 12,
                  backgroundColor: "#EAF0FF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 18,
                }}
              >
                {r.icon}
              </div>
              <h3 style={{ fontWeight: 700, color: "#172033", fontSize: 16, marginBottom: 10 }}>{r.title}</h3>
              <p style={{ fontSize: 13, color: "#687386", lineHeight: 1.65 }}>{r.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Contact Section ──────────────────────────────────────────────────────────

function ContactSection() {
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
    setFormData({ name: "", email: "", message: "" });
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px 16px",
    borderRadius: 8,
    border: "1.5px solid rgba(49,91,219,0.2)",
    backgroundColor: "#F7F8FC",
    fontSize: 14,
    color: "#172033",
    outline: "none",
    transition: "border-color 0.2s",
    boxSizing: "border-box",
  };

  return (
    <section
      id="contact"
      style={{ backgroundColor: "#ffffff", padding: "96px 24px" }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: 60 }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#315BDB", marginBottom: 12 }}>
            Contact
          </div>
          <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, color: "#172033", lineHeight: 1.2, letterSpacing: "-0.5px" }}>
            Let's Connect
          </h2>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 64,
            alignItems: "start",
          }}
          className="contact-grid"
        >
          {/* Contact form */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#172033", marginBottom: 6 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  style={inputStyle}
                  onFocus={(e) => ((e.currentTarget as HTMLInputElement).style.borderColor = "#315BDB")}
                  onBlur={(e) => ((e.currentTarget as HTMLInputElement).style.borderColor = "rgba(49,91,219,0.2)")}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#172033", marginBottom: 6 }}>
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  style={inputStyle}
                  onFocus={(e) => ((e.currentTarget as HTMLInputElement).style.borderColor = "#315BDB")}
                  onBlur={(e) => ((e.currentTarget as HTMLInputElement).style.borderColor = "rgba(49,91,219,0.2)")}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#172033", marginBottom: 6 }}>
                  Message
                </label>
                <textarea
                  placeholder="How can we help you?"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                  rows={5}
                  style={{ ...inputStyle, resize: "vertical" }}
                  onFocus={(e) => ((e.currentTarget as HTMLTextAreaElement).style.borderColor = "#315BDB")}
                  onBlur={(e) => ((e.currentTarget as HTMLTextAreaElement).style.borderColor = "rgba(49,91,219,0.2)")}
                />
              </div>
              <button
                type="submit"
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: "#ffffff",
                  background: "linear-gradient(135deg, #315BDB 0%, #6854E8 100%)",
                  border: "none",
                  borderRadius: 10,
                  padding: "14px 28px",
                  cursor: "pointer",
                  boxShadow: "0 6px 24px rgba(49,91,219,0.3)",
                  transition: "opacity 0.2s",
                }}
              >
                {submitted ? "Message Sent ✓" : "Send Message"}
              </button>
            </form>
          </motion.div>

          {/* Company info */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              <div>
                <NexoLogo dark />
                <p style={{ marginTop: 16, fontSize: 15, color: "#687386", lineHeight: 1.7 }}>
                  Building technology-driven solutions for a better world. Reach out to us — we'd love to hear from you.
                </p>
              </div>

              {[
                { label: "Address", value: "NEXO Headquarters, 100 Innovation Drive, Tech City" },
                { label: "Email", value: "hello@nexo.com" },
                { label: "Phone", value: "+1 (800) NEXO-001" },
              ].map((item) => (
                <div key={item.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#315BDB" }}>{item.label}</div>
                  <div style={{ fontSize: 15, color: "#172033" }}>{item.value}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <footer style={{ backgroundColor: "#0B1630", padding: "64px 24px 0" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr 1fr 1fr",
            gap: 48,
            paddingBottom: 48,
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
          className="footer-grid"
        >
          {/* Col 1 */}
          <div>
            <NexoLogo dark={false} />
            <p style={{ marginTop: 16, fontSize: 14, color: "rgba(255,255,255,0.5)", lineHeight: 1.7 }}>
              Technology-driven innovation for a better, more connected world.
            </p>
          </div>

          {/* Col 2 */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)", marginBottom: 16 }}>Navigation</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {["hero", "about", "life", "resources"].map((id) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  style={{
                    background: "none",
                    border: "none",
                    textAlign: "left",
                    cursor: "pointer",
                    fontSize: 14,
                    color: "rgba(255,255,255,0.6)",
                    padding: 0,
                    textTransform: "capitalize",
                    transition: "color 0.2s",
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#ffffff")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.6)")}
                >
                  {id === "hero" ? "Home" : id === "life" ? "Life at NEXO" : id.charAt(0).toUpperCase() + id.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Col 3 */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)", marginBottom: 16 }}>Careers</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {["Technology Roles", "Management Roles", "Graduate Programs", "Internships"].map((item) => (
                <button
                  key={item}
                  onClick={() => scrollTo("careers")}
                  style={{
                    background: "none",
                    border: "none",
                    textAlign: "left",
                    cursor: "pointer",
                    fontSize: 14,
                    color: "rgba(255,255,255,0.6)",
                    padding: 0,
                    transition: "color 0.2s",
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#ffffff")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.6)")}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Col 4 */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)", marginBottom: 16 }}>Connect</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Link
                to="/login"
                style={{
                  display: "inline-block",
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#ffffff",
                  border: "1.5px solid rgba(255,255,255,0.3)",
                  borderRadius: 8,
                  padding: "8px 18px",
                  textDecoration: "none",
                  textAlign: "center",
                  transition: "border-color 0.2s",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderColor = "rgba(255,255,255,0.7)")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderColor = "rgba(255,255,255,0.3)")}
              >
                Employee Login
              </Link>
              <button
                onClick={() => scrollTo("contact")}
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#ffffff",
                  background: "linear-gradient(135deg, #315BDB 0%, #6854E8 100%)",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 18px",
                  cursor: "pointer",
                }}
              >
                Contact Us
              </button>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            padding: "20px 0",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
            © 2024 NEXO. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}

// ─── Welcome Page ─────────────────────────────────────────────────────────────

export default function Welcome() {
  return (
    <div style={{ fontFamily: "Inter, system-ui, -apple-system, sans-serif", overflowX: "hidden" }}>
      <Navbar />
      <HeroSection />
      <AboutSection />
      <LifeSection />
      <CareersSection />
      <PlatformSection />
      <ResourcesSection />
      <ContactSection />
      <Footer />
    </div>
  );
}
