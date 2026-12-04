import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Network, Zap, Eye, EyeOff } from "lucide-react";
import { api, User } from "../api";

/* ── Floating background dots ──────────────────────────────────────────────── */
const floatStyle = (delay: number, size: number, top: string, left: string): React.CSSProperties => ({
  position: "absolute",
  width: size,
  height: size,
  borderRadius: "50%",
  background: "rgba(50,220,235,0.08)",
  top,
  left,
  animation: `floatDot ${6 + delay}s ease-in-out ${delay}s infinite alternate`,
  pointerEvents: "none",
});

/* ── Feature list ──────────────────────────────────────────────────────────── */
const features = [
  {
    icon: Bot,
    title: "AI-Powered Skill Assessment",
    desc: "Automated competency evaluation through realistic simulations",
  },
  {
    icon: Network,
    title: "Digital Twin Technology",
    desc: "Real-time skill graph updated from assessment evidence",
  },
  {
    icon: Zap,
    title: "Intelligent Onboarding",
    desc: "Personalized pathways based on your role and experience",
  },
];

/* ── Tabs ──────────────────────────────────────────────────────────────────── */
type Tab = "in" | "reg" | "act";
const tabs: { id: Tab; label: string }[] = [
  { id: "in", label: "Sign In" },
  { id: "reg", label: "Register" },
  { id: "act", label: "Activate Account" },
];

/* ── Demo credentials ──────────────────────────────────────────────────────── */
const demoCreds: { email: string; badgeClass: string }[] = [
  { email: "hr@demo.io", badgeClass: "badge-teal" },
  { email: "manager@demo.io", badgeClass: "badge-warning" },
  { email: "dev@demo.io", badgeClass: "badge-cy" },
];

/* ── Hexagonal SVG logo (same as sidebar) ──────────────────────────────────── */
function HexLogo() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon
        points="40,4 74,22 74,58 40,76 6,58 6,22"
        stroke="#32DCEB"
        strokeWidth="2"
        fill="rgba(50,220,235,0.08)"
      />
      <polygon
        points="40,14 66,28 66,52 40,66 14,52 14,28"
        stroke="rgba(50,220,235,0.3)"
        strokeWidth="1"
        fill="none"
      />
      <circle cx="40" cy="40" r="10" fill="rgba(50,220,235,0.2)" stroke="#32DCEB" strokeWidth="1.5" />
      <circle cx="40" cy="40" r="4" fill="#32DCEB" />
      <line x1="40" y1="30" x2="40" y2="14" stroke="#32DCEB" strokeWidth="1" opacity="0.5" />
      <line x1="40" y1="50" x2="40" y2="66" stroke="#32DCEB" strokeWidth="1" opacity="0.5" />
      <line x1="31" y1="35" x2="17" y2="27" stroke="#32DCEB" strokeWidth="1" opacity="0.5" />
      <line x1="49" y1="45" x2="63" y2="53" stroke="#32DCEB" strokeWidth="1" opacity="0.5" />
      <line x1="31" y1="45" x2="17" y2="53" stroke="#32DCEB" strokeWidth="1" opacity="0.5" />
      <line x1="49" y1="35" x2="63" y2="27" stroke="#32DCEB" strokeWidth="1" opacity="0.5" />
    </svg>
  );
}

/* ── Password input with show/hide ─────────────────────────────────────────── */
function PasswordInput({
  value,
  onChange,
  placeholder = "Password",
  required,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <input
        className="field"
        type={show ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        style={{ paddingRight: "2.5rem" }}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        style={{
          position: "absolute",
          right: "0.75rem",
          top: "50%",
          transform: "translateY(-50%)",
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "#9BAABD",
          display: "flex",
          alignItems: "center",
        }}
      >
        {show ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

/* ── Main component ────────────────────────────────────────────────────────── */
export function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [tab, setTab] = useState<Tab>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"employee" | "manager" | "hr">("employee");
  const [employeeCode, setEmployeeCode] = useState("");
  const [activationToken, setActivationToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  function resetMessages() {
    setErr("");
    setMsg("");
  }

  function switchTab(t: Tab) {
    setTab(t);
    resetMessages();
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter a valid email address");
    if (password.length < 8) return setErr("Password must be at least 8 characters");
    setLoading(true);
    try {
      const r = await api("/auth/login", {
        form: new URLSearchParams({ username: email, password }),
      });
      localStorage.setItem("token", r.access_token);
      onLogin(r.user);
    } catch (x: unknown) {
      setErr(x instanceof Error ? x.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter a valid email address");
    if (password.length < 8) return setErr("Password must be at least 8 characters");
    setLoading(true);
    try {
      const body: Record<string, string> = { email, name, password, role };
      if (employeeCode.trim()) body.employee_code = employeeCode.trim();
      await api("/auth/register", { body });
      setMsg("Account created. Activate it with your code.");
    } catch (x: unknown) {
      setErr(x instanceof Error ? x.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await api("/auth/activate", {
        body: { email, activation_token: activationToken, new_password: newPassword },
      });
      setMsg("Account activated!");
      setTimeout(() => switchTab("in"), 800);
    } catch (x: unknown) {
      setErr(x instanceof Error ? x.message : "Activation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Global keyframes for floating dots */}
      <style>{`
        @keyframes floatDot {
          0%   { transform: translate(0, 0) scale(1); opacity: 0.4; }
          50%  { transform: translate(8px, -14px) scale(1.1); opacity: 0.7; }
          100% { transform: translate(-6px, 8px) scale(0.95); opacity: 0.3; }
        }
      `}</style>

      {/* Full-screen wrapper */}
      <div
        style={{
          minHeight: "100vh",
          background:
            "radial-gradient(ellipse at center, rgba(50,220,235,0.05) 0%, transparent 70%), #080E1B",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Floating background dots */}
        <div style={floatStyle(0, 220, "10%", "5%")} />
        <div style={floatStyle(1.5, 150, "60%", "80%")} />
        <div style={floatStyle(3, 100, "80%", "15%")} />
        <div style={floatStyle(2, 180, "20%", "70%")} />

        {/* Two-column container */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            width: "100%",
            maxWidth: "1100px",
            gap: "3rem",
            position: "relative",
            zIndex: 1,
          }}
        >
          {/* ── Left side (desktop only) ──────────────────────────────────── */}
          <div
            className="hidden lg:flex"
            style={{
              flex: "0 0 50%",
              flexDirection: "column",
              gap: "2rem",
              paddingRight: "2rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
              <HexLogo />
              <div>
                <div
                  style={{
                    fontSize: "1.875rem",
                    fontWeight: 700,
                    color: "#F4F7FB",
                    lineHeight: 1.1,
                    letterSpacing: "-0.02em",
                  }}
                >
                  Readiness Lab
                </div>
                <div style={{ fontSize: "0.8rem", color: "#9BAABD", marginTop: "0.25rem" }}>
                  Nimbus Dynamics — Intelligent Employee Platform
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {features.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "1rem",
                    padding: "1rem 1.25rem",
                    background: "rgba(17,30,48,0.5)",
                    border: "1px solid rgba(38,56,75,0.7)",
                    borderRadius: "12px",
                    backdropFilter: "blur(12px)",
                  }}
                >
                  <div
                    style={{
                      flexShrink: 0,
                      width: "2.25rem",
                      height: "2.25rem",
                      borderRadius: "8px",
                      background: "rgba(50,220,235,0.1)",
                      border: "1px solid rgba(50,220,235,0.25)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon size={16} color="#32DCEB" />
                  </div>
                  <div>
                    <div
                      style={{ fontSize: "0.875rem", fontWeight: 600, color: "#F4F7FB", marginBottom: "0.2rem" }}
                    >
                      {title}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#9BAABD", lineHeight: 1.5 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right side: login card ────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{
              flex: "1 1 auto",
              maxWidth: "28rem",
              width: "100%",
              marginLeft: "auto",
              marginRight: "auto",
              background: "rgba(17,30,48,0.8)",
              border: "1px solid #26384B",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              borderRadius: "16px",
              padding: "2.5rem",
              boxShadow: "0 8px 48px rgba(0,0,0,0.6)",
            }}
          >
            {/* Tabs */}
            <div
              style={{
                display: "flex",
                borderBottom: "1px solid #26384B",
                marginBottom: "1.75rem",
                gap: "0.25rem",
              }}
            >
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  style={{
                    flex: 1,
                    paddingBottom: "0.75rem",
                    paddingTop: "0.5rem",
                    fontSize: "0.8rem",
                    fontWeight: 500,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: tab === t.id ? "#32DCEB" : "#9BAABD",
                    borderBottom: tab === t.id ? "2px solid #32DCEB" : "2px solid transparent",
                    transition: "color 0.2s, border-color 0.2s",
                    whiteSpace: "nowrap",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <AnimatePresence mode="wait">
              {tab === "in" && (
                <motion.form
                  key="sign-in"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSignIn}
                  style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}
                >
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Email
                    </label>
                    <input
                      className="field"
                      type="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Password
                    </label>
                    <PasswordInput value={password} onChange={setPassword} required />
                  </div>
                  {err && <p style={{ fontSize: "0.8rem", color: "#F06472" }} role="alert">{err}</p>}
                  {msg && <p style={{ fontSize: "0.8rem", color: "#32D583" }}>{msg}</p>}
                  <button className="btn" type="submit" disabled={loading} style={{ width: "100%", justifyContent: "center", marginTop: "0.25rem" }}>
                    {loading ? "Signing in…" : "Sign In"}
                  </button>
                </motion.form>
              )}

              {tab === "reg" && (
                <motion.form
                  key="register"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleRegister}
                  style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}
                >
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Full Name
                    </label>
                    <input
                      className="field"
                      type="text"
                      placeholder="Jane Smith"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Email
                    </label>
                    <input
                      className="field"
                      type="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Password
                    </label>
                    <PasswordInput value={password} onChange={setPassword} required />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Role
                    </label>
                    <select
                      className="field"
                      value={role}
                      onChange={(e) => setRole(e.target.value as "employee" | "manager" | "hr")}
                      style={{ cursor: "pointer" }}
                    >
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      <option value="hr">HR</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Employee Code
                    </label>
                    <input
                      className="field"
                      type="text"
                      placeholder="Optional for employees"
                      value={employeeCode}
                      onChange={(e) => setEmployeeCode(e.target.value)}
                    />
                  </div>
                  {err && <p style={{ fontSize: "0.8rem", color: "#F06472" }} role="alert">{err}</p>}
                  {msg && <p style={{ fontSize: "0.8rem", color: "#32D583" }}>{msg}</p>}
                  <button className="btn" type="submit" disabled={loading} style={{ width: "100%", justifyContent: "center", marginTop: "0.25rem" }}>
                    {loading ? "Creating…" : "Create Account"}
                  </button>
                </motion.form>
              )}

              {tab === "act" && (
                <motion.form
                  key="activate"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleActivate}
                  style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}
                >
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Email
                    </label>
                    <input
                      className="field"
                      type="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      Activation Token
                    </label>
                    <input
                      className="field"
                      type="text"
                      placeholder="Paste your activation token"
                      value={activationToken}
                      onChange={(e) => setActivationToken(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.4rem" }}>
                      New Password
                    </label>
                    <PasswordInput
                      value={newPassword}
                      onChange={setNewPassword}
                      placeholder="Choose a password"
                      required
                    />
                  </div>
                  {err && <p style={{ fontSize: "0.8rem", color: "#F06472" }} role="alert">{err}</p>}
                  {msg && <p style={{ fontSize: "0.8rem", color: "#32D583" }}>{msg}</p>}
                  <button className="btn" type="submit" disabled={loading} style={{ width: "100%", justifyContent: "center", marginTop: "0.25rem" }}>
                    {loading ? "Activating…" : "Activate"}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Demo credentials */}
            <div
              style={{
                marginTop: "1.75rem",
                paddingTop: "1.25rem",
                borderTop: "1px solid rgba(38,56,75,0.7)",
              }}
            >
              <p style={{ fontSize: "0.73rem", color: "#9BAABD", marginBottom: "0.75rem" }}>
                Demo credentials — password: <span style={{ color: "#F4F7FB", fontWeight: 500 }}>Demo@1234</span>
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {demoCreds.map(({ email: demoEmail, badgeClass }) => (
                  <button
                    key={demoEmail}
                    type="button"
                    className={badgeClass}
                    onClick={() => {
                      setEmail(demoEmail);
                      if (tab !== "in") switchTab("in");
                    }}
                    style={{ cursor: "pointer", border: "none" }}
                  >
                    {demoEmail}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}
