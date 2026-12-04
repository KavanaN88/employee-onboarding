import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { fetchJobs, JobListing } from "../api";

// ─── Design tokens ────────────────────────────────────────────────────────────
const NAVY = "#0B1630";
const DEEPNAVY = "#101D3A";
const BLUE = "#315BDB";
const PURPLE = "#6854E8";
const LIGHTBLUE = "#EAF0FF";
const LIGHTBG = "#F7F8FC";
const MAINTEXT = "#172033";
const SECONDARYTEXT = "#687386";

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconSalary() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="12" stroke={BLUE} strokeWidth="1.8" fill="none" />
      <path d="M16 9v2M16 21v2M13 12a3.5 3.5 0 016 2.5c0 2.5-2.5 3.5-3.5 3.5s-3.5 1-3.5 3.5a3.5 3.5 0 007 0" stroke={BLUE} strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconLearning() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
      <path d="M16 5L4 11l12 6 12-6-12-6z" stroke={PURPLE} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      <path d="M8 14v7c0 2.5 4 4.5 8 4.5s8-2 8-4.5v-7" stroke={PURPLE} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M28 11v6" stroke={PURPLE} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconFlexWork() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
      <rect x="4" y="8" width="24" height="16" rx="3" stroke={BLUE} strokeWidth="1.8" fill="none" />
      <path d="M4 13h24" stroke={BLUE} strokeWidth="1.5" />
      <path d="M10 18h4M18 18h4" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconCulture() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
      <path d="M16 6C9 6 4 11 4 18h24c0-7-5-12-12-12z" stroke={PURPLE} strokeWidth="1.8" fill="none" />
      <path d="M4 18h24" stroke={PURPLE} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16" cy="18" r="3" stroke={PURPLE} strokeWidth="1.5" fill="none" />
      <path d="M16 10v5" stroke={PURPLE} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 14l3.5 2M22 14l-3.5 2" stroke={PURPLE} strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const FALLBACK_JOBS: JobListing[] = [
  { id: 1, title: "Senior Frontend Developer", department: "Software Development", employment_type: "Full-time", experience: "Senior", description: "Build and maintain high-performance React applications for NEXO's digital platform.", skills: ["React", "TypeScript", "Tailwind CSS"], location: "London" },
  { id: 2, title: "AI/ML Engineer", department: "AI & Machine Learning", employment_type: "Full-time", experience: "Mid-Senior", description: "Design and deploy machine learning models for intelligent automation and insights.", skills: ["Python", "TensorFlow", "PyTorch"], location: "London" },
  { id: 3, title: "Data Analyst", department: "Data Science & Analytics", employment_type: "Full-time", experience: "Mid", description: "Analyze complex datasets to drive business decisions and reporting.", skills: ["SQL", "Python", "Power BI"], location: "London" },
  { id: 4, title: "DevOps Engineer", department: "Cloud & DevOps", employment_type: "Full-time", experience: "Mid", description: "Manage CI/CD pipelines and cloud infrastructure for high availability.", skills: ["AWS", "Docker", "Kubernetes", "CI/CD"], location: "Remote" },
  { id: 5, title: "HR Manager", department: "Human Resources", employment_type: "Full-time", experience: "Senior", description: "Lead talent acquisition, employee relations, and HR policy implementation.", skills: ["Talent Acquisition", "Employee Relations"], location: "London" },
  { id: 6, title: "Cybersecurity Analyst", department: "Cybersecurity", employment_type: "Full-time", experience: "Mid", description: "Monitor, detect, and respond to security threats across NEXO infrastructure.", skills: ["Threat Analysis", "SIEM", "Incident Response"], location: "London" },
  { id: 7, title: "Marketing Executive", department: "Marketing & Sales", employment_type: "Full-time", experience: "Entry-Mid", description: "Drive digital marketing campaigns and grow NEXO's brand presence.", skills: ["Digital Marketing", "SEO", "Content Strategy"], location: "Hybrid" },
  { id: 8, title: "Research Scientist", department: "R&D", employment_type: "Full-time", experience: "Senior", description: "Conduct applied research and prototype next-generation technology solutions.", skills: ["Innovation", "Prototyping", "Applied Research"], location: "London" },
];

const BENEFITS = [
  { icon: <IconSalary />, title: "Competitive Salary", desc: "Market-leading compensation packages tailored to your expertise." },
  { icon: <IconLearning />, title: "Learning & Growth", desc: "Continuous learning, certifications, and skill development programs." },
  { icon: <IconFlexWork />, title: "Flexible Work", desc: "Hybrid and remote-friendly work policies for work-life balance." },
  { icon: <IconCulture />, title: "Great Culture", desc: "Inclusive, collaborative, and innovation-driven workplace culture." },
];

// ─── Job Card ─────────────────────────────────────────────────────────────────

function JobCard({ job, index }: { job: JobListing; index: number }) {
  const level = job.experience;
  const levelColor = level.toLowerCase().includes("senior") ? PURPLE : (level.toLowerCase().includes("mid") ? BLUE : "#2AA77B");
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: (index % 2) * 0.08 }}
      style={{
        padding: "24px",
        borderRadius: 16,
        backgroundColor: "#ffffff",
        border: "1px solid rgba(49,91,219,0.12)",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
        <h3 style={{ fontWeight: 700, color: MAINTEXT, fontSize: 16, margin: 0 }}>{job.title}</h3>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#2AA77B", backgroundColor: "rgba(42,167,123,0.1)", borderRadius: 20, padding: "3px 10px", whiteSpace: "nowrap" }}>{job.employment_type}</span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: BLUE, backgroundColor: LIGHTBLUE, borderRadius: 20, padding: "3px 10px" }}>{job.department}</span>
        <span style={{ fontSize: 11, fontWeight: 600, color: levelColor, backgroundColor: `${levelColor}18`, borderRadius: 20, padding: "3px 10px" }}>{job.experience}</span>
      </div>
      <p style={{ fontSize: 13, color: SECONDARYTEXT, lineHeight: 1.6, margin: 0 }}>{job.description}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {job.skills.map(s => (
          <span key={s} style={{ fontSize: 11, fontWeight: 500, color: SECONDARYTEXT, backgroundColor: LIGHTBG, border: "1px solid rgba(0,0,0,0.07)", borderRadius: 6, padding: "3px 8px" }}>{s}</span>
        ))}
      </div>
      <div style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 12 }}>
        <Link
          to="/login"
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "#ffffff",
            background: `linear-gradient(135deg, ${BLUE} 0%, ${PURPLE} 100%)`,
            borderRadius: 8,
            padding: "8px 18px",
            textDecoration: "none",
            display: "inline-block",
          }}
        >
          Apply Now →
        </Link>
        <span style={{ fontSize: 11, color: SECONDARYTEXT }}>Login to apply</span>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Careers() {
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs()
      .then((data) => {
        setJobs(data.length > 0 ? data : FALLBACK_JOBS);
      })
      .catch(() => {
        setJobs(FALLBACK_JOBS);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", color: MAINTEXT, backgroundColor: "#ffffff" }}>
      <Navbar />

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${DEEPNAVY} 50%, #1a2a5e 100%)`, paddingTop: 72, minHeight: 340, display: "flex", alignItems: "center" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "80px 24px 72px", textAlign: "center" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div style={{ display: "inline-block", fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: LIGHTBLUE, backgroundColor: "rgba(49,91,219,0.3)", padding: "5px 14px", borderRadius: 20, marginBottom: 24, textTransform: "uppercase", border: "1px solid rgba(49,91,219,0.5)" }}>
              We're Hiring
            </div>
            <h1 style={{ fontSize: "clamp(32px, 5vw, 60px)", fontWeight: 800, color: "#ffffff", lineHeight: 1.15, marginBottom: 20, letterSpacing: "-1px" }}>
              Join{" "}
              <span style={{ background: `linear-gradient(135deg, ${BLUE}, ${PURPLE})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>NEXO</span>
            </h1>
            <p style={{ fontSize: 18, color: "rgba(255,255,255,0.72)", lineHeight: 1.7, maxWidth: 560, margin: "0 auto 36px" }}>
              Build the future. Grow your career. Make an impact.
            </p>
            <a
              href="#openings"
              style={{ fontSize: 15, fontWeight: 600, color: "#ffffff", background: `linear-gradient(135deg, ${BLUE} 0%, ${PURPLE} 100%)`, borderRadius: 10, padding: "14px 32px", textDecoration: "none", display: "inline-block", boxShadow: "0 6px 24px rgba(49,91,219,0.4)" }}
            >
              View Open Positions
            </a>
          </motion.div>
        </div>
      </section>

      {/* ── Why Work at NEXO ─────────────────────────────────────────────── */}
      <section style={{ backgroundColor: LIGHTBG, padding: "80px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ textAlign: "center", marginBottom: 48 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>Benefits</div>
            <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800, color: MAINTEXT, lineHeight: 1.2, letterSpacing: "-0.5px" }}>Why Work at NEXO?</h2>
          </motion.div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24 }}>
            {BENEFITS.map((benefit, i) => (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                style={{ backgroundColor: "#ffffff", borderRadius: 16, padding: "32px 24px", border: "1px solid rgba(49,91,219,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.04)", display: "flex", flexDirection: "column", gap: 16 }}
              >
                <div style={{ width: 60, height: 60, borderRadius: 14, backgroundColor: LIGHTBLUE, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {benefit.icon}
                </div>
                <h3 style={{ fontWeight: 700, color: MAINTEXT, fontSize: 16, margin: 0 }}>{benefit.title}</h3>
                <p style={{ fontSize: 14, color: SECONDARYTEXT, lineHeight: 1.65, margin: 0 }}>{benefit.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Open Positions ───────────────────────────────────────────────── */}
      <section id="openings" style={{ backgroundColor: "#ffffff", padding: "80px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ marginBottom: 40 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>Opportunities</div>
            <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800, color: MAINTEXT, lineHeight: 1.2, letterSpacing: "-0.5px", marginBottom: 16 }}>Open Positions</h2>
            <p style={{ fontSize: 16, color: SECONDARYTEXT, maxWidth: 540 }}>Explore current opportunities across all departments. We look for driven, curious minds ready to shape the future.</p>
          </motion.div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
            {loading ? (
              <p style={{ color: SECONDARYTEXT, gridColumn: "1 / -1" }}>Loading…</p>
            ) : (
              jobs.map((job, i) => (
                <JobCard key={job.id} job={job} index={i} />
              ))
            )}
          </div>
        </div>
      </section>

      {/* ── Footer CTA ───────────────────────────────────────────────────── */}
      <section style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${DEEPNAVY} 100%)`, padding: "60px 24px", textAlign: "center" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <h2 style={{ fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 800, color: "#ffffff", marginBottom: 16, letterSpacing: "-0.5px" }}>Don't See a Fit?</h2>
          <p style={{ fontSize: 16, color: "rgba(255,255,255,0.7)", lineHeight: 1.7, marginBottom: 32 }}>Send us your resume. We're always looking for exceptional talent to join our growing team.</p>
          <Link
            to="/login"
            style={{ fontSize: 15, fontWeight: 600, color: "#ffffff", background: `linear-gradient(135deg, ${BLUE} 0%, ${PURPLE} 100%)`, borderRadius: 10, padding: "14px 32px", textDecoration: "none", display: "inline-block", boxShadow: "0 6px 24px rgba(49,91,219,0.4)" }}
          >
            Get In Touch →
          </Link>
        </div>
      </section>
    </div>
  );
}
