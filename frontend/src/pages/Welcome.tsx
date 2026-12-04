import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";

// ─── Feature strip icons ──────────────────────────────────────────────────────

function IconAI() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect x="4" y="6" width="20" height="14" rx="3" stroke="#365FE8" strokeWidth="1.8" fill="none" />
      <path d="M9 12l3 2-3 2M14 16h4" stroke="#365FE8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 23h10M14 20v3" stroke="#365FE8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconInnovation() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="12" r="6" stroke="#6950E8" strokeWidth="1.8" fill="none" />
      <path d="M14 18v4M11 22h6" stroke="#6950E8" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 6V4M6 12H4M22 12h2M8.5 8.5L7 7M19.5 8.5L21 7" stroke="#6950E8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconPeople() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="10" cy="10" r="4" stroke="#365FE8" strokeWidth="1.8" fill="none" />
      <circle cx="20" cy="10" r="3" stroke="#365FE8" strokeWidth="1.5" fill="none" />
      <path d="M2 22c0-4 3.6-7 8-7s8 3 8 7" stroke="#365FE8" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M20 15c2.5 0 5 1.5 5 5" stroke="#365FE8" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconGrowth() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 4C8.48 4 4 8.48 4 14s4.48 10 10 10 10-4.48 10-10S19.52 4 14 4z" stroke="#6950E8" strokeWidth="1.8" fill="none" />
      <path d="M14 8v6l3 2" stroke="#6950E8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Feature data ─────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: <IconAI />,
    label: "AI-Powered Intelligence",
    desc: "Smart employee skill evaluation and analysis",
  },
  {
    icon: <IconInnovation />,
    label: "Innovation",
    desc: "Technology-driven employee development",
  },
  {
    icon: <IconPeople />,
    label: "People First",
    desc: "Empowering employees to reach their potential",
  },
  {
    icon: <IconGrowth />,
    label: "Continuous Growth",
    desc: "Personalized learning and career development",
  },
];

// ─── Welcome Page ─────────────────────────────────────────────────────────────

export default function Welcome() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#0B1733",
      }}
    >
      <Navbar />

      {/* ── Hero Section ──────────────────────────────────────────────────── */}
      <section
        style={{
          backgroundColor: "#0B1733",
          flex: 1,
          display: "flex",
          alignItems: "stretch",
          minHeight: "calc(100vh - 72px - 112px)",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "72px 48px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 64,
            alignItems: "center",
            width: "100%",
          }}
          className="hero-grid"
        >
          {/* LEFT column */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            {/* Small label */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 28,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 2,
                  backgroundColor: "#ffffff",
                }}
              />
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  color: "#ffffff",
                  textTransform: "uppercase",
                }}
              >
                WELCOME TO READINESS LAB
              </span>
            </div>

            {/* Heading */}
            <h1
              style={{
                fontSize: "clamp(36px, 4.5vw, 60px)",
                fontWeight: 800,
                lineHeight: 1.1,
                marginBottom: 24,
                letterSpacing: "-1.5px",
              }}
            >
              <span style={{ color: "#ffffff", display: "block" }}>
                Building Skills.
              </span>
              <span
                style={{
                  display: "block",
                  background: "linear-gradient(135deg, #365FE8 0%, #6950E8 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Empowering People.
              </span>
            </h1>

            {/* Subtitle */}
            <p
              style={{
                fontSize: 17,
                color: "rgba(255,255,255,0.72)",
                lineHeight: 1.75,
                marginBottom: 40,
                maxWidth: 480,
              }}
            >
              An intelligent employee readiness platform designed to evaluate
              skills, identify capability gaps, and empower employees through
              AI-driven assessments and personalized learning.
            </p>

            {/* Buttons */}
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <button
                onClick={() => navigate("/careers")}
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: "#ffffff",
                  background: "linear-gradient(135deg, #365FE8 0%, #6950E8 100%)",
                  border: "none",
                  borderRadius: 10,
                  padding: "14px 30px",
                  cursor: "pointer",
                  boxShadow: "0 6px 24px rgba(54,95,232,0.45)",
                  transition: "transform 0.2s, box-shadow 0.2s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.transform =
                    "translateY(-2px)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow =
                    "0 10px 32px rgba(54,95,232,0.6)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.transform =
                    "translateY(0)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow =
                    "0 6px 24px rgba(54,95,232,0.45)";
                }}
              >
                Explore Careers →
              </button>
              <button
                onClick={() => navigate("/about")}
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: "#ffffff",
                  background: "transparent",
                  border: "1.5px solid rgba(255,255,255,0.5)",
                  borderRadius: 10,
                  padding: "14px 30px",
                  cursor: "pointer",
                  transition: "border-color 0.2s, background 0.2s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor =
                    "rgba(255,255,255,0.9)";
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "rgba(255,255,255,0.1)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor =
                    "rgba(255,255,255,0.5)";
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "transparent";
                }}
              >
                About Us
              </button>
            </div>
          </motion.div>

          {/* RIGHT column — building image */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
            style={{ height: "100%", minHeight: 420 }}
          >
            <img
              src="/images/nexo-building.jpg"
              alt="Readiness Lab office"
              style={{
                objectFit: "cover",
                borderRadius: "12px",
                boxShadow:
                  "0 24px 64px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.3)",
                width: "100%",
                height: "100%",
                display: "block",
              }}
            />
          </motion.div>
        </div>
      </section>

      {/* ── Feature Strip ─────────────────────────────────────────────────── */}
      <section style={{ backgroundColor: "#071226" }}>
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "32px 48px",
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 16,
          }}
          className="features-grid"
        >
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 + i * 0.1 }}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 14,
                borderRight:
                  i < 3 ? "1px solid rgba(255,255,255,0.1)" : "none",
                paddingRight: i < 3 ? 16 : 0,
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 10,
                  backgroundColor: "rgba(54,95,232,0.15)",
                  border: "1px solid rgba(54,95,232,0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {f.icon}
              </div>
              <div>
                <div
                  style={{
                    fontWeight: 700,
                    color: "#ffffff",
                    fontSize: 13,
                    marginBottom: 4,
                  }}
                >
                  {f.label}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "rgba(255,255,255,0.5)",
                    lineHeight: 1.5,
                  }}
                >
                  {f.desc}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Responsive overrides */}
      <style>{`
        @media (max-width: 768px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            padding: 48px 24px !important;
            gap: 40px !important;
          }
          .features-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            padding: 32px 24px !important;
          }
        }
        @media (max-width: 480px) {
          .features-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
