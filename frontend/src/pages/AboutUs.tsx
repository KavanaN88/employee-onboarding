import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";

// ─── Design tokens ────────────────────────────────────────────────────────────
const NAVY = "#0B1630";
const DEEPNAVY = "#101D3A";
const BLUE = "#315BDB";
const PURPLE = "#6854E8";
const LIGHTBLUE = "#EAF0FF";
const LIGHTBG = "#F7F8FC";
const MAINTEXT = "#172033";
const SECONDARYTEXT = "#687386";

// ─── Department icons ─────────────────────────────────────────────────────────

function IconHR() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="10" cy="10" r="4" stroke={BLUE} strokeWidth="1.8" fill="none" />
      <circle cx="20" cy="10" r="3" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <path d="M2 22c0-4 3.6-7 8-7s8 3 8 7" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M20 15c2.5 0 5 1.5 5 5" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconCode() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M9 10l-5 4 5 4M19 10l5 4-5 4" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 7l-4 14" stroke={PURPLE} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconBrain() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 6c-4 0-7 3-7 6.5 0 2 1 3.8 2.5 5L10 22h8l0.5-4.5C20 16.3 21 14.5 21 12.5 21 9 18 6 14 6z" stroke={PURPLE} strokeWidth="1.8" fill="none" />
      <path d="M11 15h6M12 18h4" stroke={PURPLE} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="14" cy="11" r="1.5" fill={PURPLE} />
    </svg>
  );
}

function IconBarChart() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M4 22h20" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7 22v-7M12 22v-11M17 22v-5M22 22V9" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconCloud() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M20 20H8a5 5 0 110-10c.3 0 .6 0 .9.1A7 7 0 0121 14a4 4 0 01-1 6z" stroke={BLUE} strokeWidth="1.8" fill="none" />
      <path d="M13 20v4M10 24h6" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 4L6 7v8c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V7L14 4z" stroke={PURPLE} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      <path d="M10 14l3 3 5-5" stroke={PURPLE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconFinance() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="10" stroke={BLUE} strokeWidth="1.8" fill="none" />
      <path d="M14 7v2M14 19v2M11 10a3 3 0 015 2c0 2-2 3-3 3s-3 1-3 3a3 3 0 006 0" stroke={BLUE} strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconMegaphone() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M20 8c1 1 2 3 2 6s-1 5-2 6V8z" stroke={PURPLE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M6 11h8l6-3v12l-6-3H6a2 2 0 01-2-2v-2a2 2 0 012-2z" stroke={PURPLE} strokeWidth="1.8" fill="none" />
      <path d="M6 19l2 5" stroke={PURPLE} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconGear() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="3.5" stroke={BLUE} strokeWidth="1.8" fill="none" />
      <path d="M14 4v2M14 22v2M4 14H6M22 14h2M6.9 6.9l1.4 1.4M19.7 19.7l1.4 1.4M6.9 21.1l1.4-1.4M19.7 8.3l1.4-1.4" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconFlask() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M10 4h8M11 4v8l-5 10a1 1 0 001 1h14a1 1 0 001-1L17 12V4" stroke={PURPLE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M9 18h10" stroke={PURPLE} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// ─── Facility icons ───────────────────────────────────────────────────────────

function IconGym() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M2 10h2M16 10h2M5 7h2v6H5zM13 7h2v6h-2zM7 10h6" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconSports() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="7" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <path d="M6 4.5c2 1 3 3 2.5 5.5M14 4.5c-2 1-3 3-2.5 5.5M4.5 14c1-2 3-3 5.5-2.5" stroke={BLUE} strokeWidth="1.3" fill="none" />
    </svg>
  );
}

function IconPool() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M2 14c2-2 4-2 6 0s4 2 6 0 4-2 4 0" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M2 10c2-2 4-2 6 0s4 2 6 0" stroke={BLUE} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <circle cx="14" cy="5" r="1.5" fill={BLUE} />
      <path d="M14 7v3" stroke={BLUE} strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function IconCoffee() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M4 8h10v7a3 3 0 01-3 3H7a3 3 0 01-3-3V8z" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <path d="M14 9h1a3 3 0 010 6h-1" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M7 4c0-2 2-2 2-4M11 4c0-2 2-2 2-4" stroke={BLUE} strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function IconSnack() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M6 10a4 4 0 008 0" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <rect x="4" y="6" width="12" height="4" rx="2" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <path d="M7 14v3M13 14v3M5 17h10" stroke={BLUE} strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function IconCanteen() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M4 8h12l-1.5 8H5.5L4 8z" stroke={BLUE} strokeWidth="1.5" strokeLinejoin="round" fill="none" />
      <path d="M7 8V5a1 1 0 011-1h4a1 1 0 011 1v3" stroke={BLUE} strokeWidth="1.3" fill="none" />
    </svg>
  );
}

function IconGame() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="2" y="6" width="16" height="10" rx="3" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <path d="M7 10H9M8 9v2M13 11h2" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="13.5" cy="9.5" r="0.75" fill={BLUE} />
    </svg>
  );
}

function IconMeeting() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="2" y="4" width="16" height="11" rx="2" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <path d="M6 18h8M10 15v3" stroke={BLUE} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M5 8h10M5 11h6" stroke={BLUE} strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function IconCollab() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="7" cy="8" r="3" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <circle cx="14" cy="8" r="2.5" stroke={BLUE} strokeWidth="1.3" fill="none" />
      <path d="M2 17c0-3 2.5-5 5-5s5 2 5 5" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M14 12c2 0 4 1.5 4 4" stroke={BLUE} strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconParking() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="3" y="3" width="14" height="14" rx="2" stroke={BLUE} strokeWidth="1.5" fill="none" />
      <path d="M8 6h3a2.5 2.5 0 010 5H8V6zM8 11v5" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const LEADERSHIP = [
  { initials: "JD", name: "John Doe", title: "Chief Executive Officer (CEO)", bio: "Visionary leader with 20+ years driving innovation and strategic growth across global technology markets.", color: BLUE },
  { initials: "JS", name: "Jane Smith", title: "Managing Director", bio: "Experienced executive overseeing day-to-day operations and aligning business functions with organizational goals.", color: PURPLE },
  { initials: "AJ", name: "Alex Johnson", title: "Chief Technology Officer (CTO)", bio: "Technology architect with deep expertise in AI, cloud infrastructure, and scalable software systems.", color: BLUE },
  { initials: "SW", name: "Sarah Williams", title: "Chief Operating Officer (COO)", bio: "Operations strategist focused on process optimization, cross-functional efficiency, and business continuity.", color: PURPLE },
  { initials: "MB", name: "Michael Brown", title: "Head of Human Resources", bio: "People-first HR leader championing talent development, employee well-being, and inclusive workplace culture.", color: BLUE },
  { initials: "ED", name: "Emily Davis", title: "Chief Financial Officer (CFO)", bio: "Financial leader with expertise in corporate finance, risk management, and sustainable growth strategies.", color: PURPLE },
];

const DEPARTMENTS = [
  { key: "hr", icon: <IconHR />, name: "Human Resources (HR)", desc: "Attracting, developing, and retaining top talent.", hierarchy: ["Head of HR", "HR Manager", "Recruitment Manager", "Talent Acquisition Team", "Training & Development Team", "Employee Relations Team", "HR Executives"] },
  { key: "softdev", icon: <IconCode />, name: "Software Development", desc: "Building robust, scalable software products.", hierarchy: ["Head of Development", "Engineering Manager", "Technical Team Leaders", "Frontend Developers", "Backend Developers", "Full-Stack Developers", "QA Engineers / Software Testers"] },
  { key: "aiml", icon: <IconBrain />, name: "AI & Machine Learning", desc: "Developing intelligent solutions and AI-driven products.", hierarchy: ["Head of AI/ML", "ML Engineering Manager", "Data Scientists", "ML Engineers", "Research Scientists", "AI Product Managers"] },
  { key: "data", icon: <IconBarChart />, name: "Data Science & Analytics", desc: "Transforming data into actionable business insights.", hierarchy: ["Head of Data Science", "Data Analytics Manager", "Data Engineers", "Business Intelligence Analysts", "Data Analysts"] },
  { key: "cloud", icon: <IconCloud />, name: "Cloud Computing & DevOps", desc: "Managing scalable cloud infrastructure and deployments.", hierarchy: ["Head of Cloud Infrastructure", "DevOps Manager", "Cloud Architects", "DevOps Engineers", "Site Reliability Engineers (SREs)"] },
  { key: "cyber", icon: <IconShield />, name: "Cybersecurity", desc: "Protecting digital assets and ensuring information security.", hierarchy: ["Chief Information Security Officer (CISO)", "Security Manager", "Security Analysts", "Penetration Testers", "Security Operations Center (SOC) Team"] },
  { key: "finance", icon: <IconFinance />, name: "Finance & Accounts", desc: "Managing financial planning, reporting, and compliance.", hierarchy: ["Chief Financial Officer (CFO)", "Finance Manager", "Accountants", "Financial Analysts", "Payroll Team"] },
  { key: "marketing", icon: <IconMegaphone />, name: "Marketing & Sales", desc: "Driving brand growth and customer acquisition.", hierarchy: ["Head of Marketing", "Marketing Manager", "Digital Marketing Team", "Sales Manager", "Sales Executives", "Business Development Team"] },
  { key: "ops", icon: <IconGear />, name: "Operations & Administration", desc: "Ensuring smooth and efficient business operations.", hierarchy: ["Head of Operations", "Operations Manager", "Administrative Team", "Facility Management", "Logistics Team"] },
  { key: "rnd", icon: <IconFlask />, name: "Research & Development", desc: "Pioneering innovation and next-generation solutions.", hierarchy: ["Head of R&D", "Research Manager", "Research Scientists", "Product Innovation Team", "Prototyping Engineers"] },
];

const JOBS = [
  { title: "Senior Frontend Developer", dept: "Software Development", type: "Full-time", level: "Senior", desc: "Build and maintain high-performance React applications for NEXO's digital platform.", skills: ["React", "TypeScript", "Tailwind CSS"] },
  { title: "AI/ML Engineer", dept: "AI & Machine Learning", type: "Full-time", level: "Mid-Senior", desc: "Design and deploy machine learning models for intelligent automation and insights.", skills: ["Python", "TensorFlow", "PyTorch"] },
  { title: "Data Analyst", dept: "Data Science & Analytics", type: "Full-time", level: "Mid", desc: "Analyze complex datasets to drive business decisions and reporting.", skills: ["SQL", "Python", "Power BI"] },
  { title: "DevOps Engineer", dept: "Cloud & DevOps", type: "Full-time", level: "Mid", desc: "Manage CI/CD pipelines and cloud infrastructure for high availability.", skills: ["AWS", "Docker", "Kubernetes", "CI/CD"] },
  { title: "HR Manager", dept: "Human Resources", type: "Full-time", level: "Senior", desc: "Lead talent acquisition, employee relations, and HR policy implementation.", skills: ["Talent Acquisition", "Employee Relations"] },
  { title: "Cybersecurity Analyst", dept: "Cybersecurity", type: "Full-time", level: "Mid", desc: "Monitor, detect, and respond to security threats across NEXO infrastructure.", skills: ["Threat Analysis", "SIEM", "Incident Response"] },
  { title: "Marketing Executive", dept: "Marketing & Sales", type: "Full-time", level: "Entry-Mid", desc: "Drive digital marketing campaigns and grow NEXO's brand presence.", skills: ["Digital Marketing", "SEO", "Content Strategy"] },
  { title: "Research Scientist", dept: "R&D", type: "Full-time", level: "Senior", desc: "Conduct applied research and prototype next-generation technology solutions.", skills: ["Innovation", "Prototyping", "Applied Research"] },
];

const FACILITIES = [
  { icon: <IconGym />, name: "Gym Facility", desc: "State-of-the-art fitness center with modern equipment and personal trainers.", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&q=80" },
  { icon: <IconSports />, name: "Sports Facility", desc: "Indoor and outdoor sports courts for basketball, badminton, and more.", img: "https://images.unsplash.com/photo-1546483875-ad9014c88eba?w=600&q=80" },
  { icon: <IconPool />, name: "Swimming Pool", desc: "Olympic-sized swimming pool for relaxation and fitness.", img: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=600&q=80" },
  { icon: <IconCoffee />, name: "Coffee Lounge", desc: "Premium coffee bar with specialty drinks and comfortable seating.", img: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80" },
  { icon: <IconSnack />, name: "Snacks Section", desc: "24/7 snack bar with healthy options and refreshments.", img: "https://images.unsplash.com/photo-1566576721346-d4a3b4eaeb55?w=600&q=80" },
  { icon: <IconCanteen />, name: "Canteen", desc: "Spacious dining area serving fresh, healthy meals daily.", img: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80" },
  { icon: <IconGame />, name: "Recreation Area", desc: "Lounge spaces with games, entertainment, and relaxation zones.", img: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=600&q=80" },
  { icon: <IconMeeting />, name: "Meeting Rooms", desc: "Professional meeting spaces equipped with the latest technology.", img: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80" },
  { icon: <IconCollab />, name: "Collaboration Spaces", desc: "Open areas designed for teamwork and creative brainstorming.", img: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&q=80" },
  { icon: <IconParking />, name: "Parking Facility", desc: "Secure, covered parking for all employees.", img: "https://images.unsplash.com/photo-1590674899484-d5640e854abe?w=600&q=80" },
];

// ─── Department Card ──────────────────────────────────────────────────────────

function DepartmentCard({ dept, expanded, onToggle }: {
  dept: typeof DEPARTMENTS[0];
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div style={{ borderRadius: 16, border: `1px solid ${expanded ? "rgba(49,91,219,0.3)" : "rgba(49,91,219,0.12)"}`, backgroundColor: "#ffffff", overflow: "hidden", transition: "border-color 0.2s, box-shadow 0.2s", boxShadow: expanded ? "0 8px 32px rgba(49,91,219,0.1)" : "0 2px 8px rgba(0,0,0,0.04)" }}>
      <div
        style={{ padding: "24px", cursor: "pointer", display: "flex", flexDirection: "column", gap: 12 }}
        onClick={onToggle}
      >
        <div style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: LIGHTBLUE, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {dept.icon}
        </div>
        <h3 style={{ fontWeight: 700, color: MAINTEXT, fontSize: 15, margin: 0 }}>{dept.name}</h3>
        <p style={{ fontSize: 13, color: SECONDARYTEXT, lineHeight: 1.6, margin: 0 }}>{dept.desc}</p>
        <button
          style={{
            alignSelf: "flex-start",
            fontSize: 12,
            fontWeight: 600,
            color: BLUE,
            background: LIGHTBLUE,
            border: "none",
            borderRadius: 8,
            padding: "6px 14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          View Hierarchy
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.3s" }}>
            <path d="M2 4l4 4 4-4" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="hierarchy"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ padding: "0 24px 24px", borderTop: `1px solid rgba(49,91,219,0.1)`, paddingTop: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>
                Department Hierarchy
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {dept.hierarchy.map((role, idx) => (
                  <div key={role} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: idx < dept.hierarchy.length - 1 ? "1px solid rgba(49,91,219,0.07)" : "none" }}>
                    <div style={{ width: 22, height: 22, borderRadius: "50%", backgroundColor: LIGHTBLUE, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: BLUE }}>{idx + 1}</span>
                    </div>
                    <span style={{ fontSize: 13, color: idx === 0 ? MAINTEXT : SECONDARYTEXT, fontWeight: idx === 0 ? 700 : 400 }}>{role}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Job Card ─────────────────────────────────────────────────────────────────

function JobCard({ job }: { job: typeof JOBS[0] }) {
  const levelColor = job.level.includes("Senior") ? PURPLE : job.level === "Mid" || job.level === "Mid-Senior" ? BLUE : "#2AA77B";
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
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
        <span style={{ fontSize: 11, fontWeight: 700, color: "#2AA77B", backgroundColor: "rgba(42,167,123,0.1)", borderRadius: 20, padding: "3px 10px", whiteSpace: "nowrap" }}>{job.type}</span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: BLUE, backgroundColor: LIGHTBLUE, borderRadius: 20, padding: "3px 10px" }}>{job.dept}</span>
        <span style={{ fontSize: 11, fontWeight: 600, color: levelColor, backgroundColor: `${levelColor}18`, borderRadius: 20, padding: "3px 10px" }}>{job.level}</span>
      </div>
      <p style={{ fontSize: 13, color: SECONDARYTEXT, lineHeight: 1.6, margin: 0 }}>{job.desc}</p>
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

// ─── Facility Card ────────────────────────────────────────────────────────────

function FacilityCard({ facility }: { facility: typeof FACILITIES[0] }) {
  return (
    <motion.div
      whileHover={{ scale: 1.03, boxShadow: "0 16px 48px rgba(0,0,0,0.14)" }}
      transition={{ duration: 0.2 }}
      style={{
        borderRadius: 16,
        overflow: "hidden",
        backgroundColor: "#ffffff",
        border: "1px solid rgba(49,91,219,0.1)",
        boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
        cursor: "default",
      }}
    >
      <img
        src={facility.img}
        alt={facility.name}
        style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }}
      />
      <div style={{ padding: "16px 20px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: LIGHTBLUE, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {facility.icon}
          </div>
          <h3 style={{ fontWeight: 700, color: MAINTEXT, fontSize: 14, margin: 0 }}>{facility.name}</h3>
        </div>
        <p style={{ fontSize: 12, color: SECONDARYTEXT, lineHeight: 1.6, margin: 0 }}>{facility.desc}</p>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AboutUs() {
  const [expandedDept, setExpandedDept] = useState<string | null>(null);

  const toggleDept = (key: string) => {
    setExpandedDept(prev => prev === key ? null : key);
  };

  return (
    <div style={{ fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", color: MAINTEXT, backgroundColor: "#ffffff" }}>
      <Navbar />

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${DEEPNAVY} 50%, #1a2a5e 100%)`, paddingTop: 72, minHeight: 320, display: "flex", alignItems: "center" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "80px 24px 72px", textAlign: "center" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div style={{ display: "inline-block", fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: LIGHTBLUE, backgroundColor: "rgba(49,91,219,0.3)", padding: "5px 14px", borderRadius: 20, marginBottom: 24, textTransform: "uppercase", border: "1px solid rgba(49,91,219,0.5)" }}>
              Company Overview
            </div>
            <h1 style={{ fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 800, color: "#ffffff", lineHeight: 1.15, marginBottom: 20, letterSpacing: "-1px" }}>
              About <span style={{ background: `linear-gradient(135deg, ${BLUE}, ${PURPLE})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>NEXO</span>
            </h1>
            <p style={{ fontSize: 18, color: "rgba(255,255,255,0.72)", lineHeight: 1.7, maxWidth: 600, margin: "0 auto" }}>
              Building tomorrow's technology workforce — with innovation, purpose, and people at the core.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Section 1: Company & Jobs ──────────────────────────────────────── */}

      {/* 1A — Company Overview */}
      <section style={{ backgroundColor: "#ffffff", padding: "80px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ marginBottom: 48 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>Who We Are</div>
            <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800, color: MAINTEXT, lineHeight: 1.2, letterSpacing: "-0.5px", marginBottom: 0 }}>Our Mission, Vision & Business</h2>
          </motion.div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 32 }}>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <p style={{ fontSize: 16, color: SECONDARYTEXT, lineHeight: 1.8, margin: 0 }}>
                NEXO is a next-generation technology company dedicated to building intelligent, scalable, and human-centric solutions for organizations worldwide. Founded on the belief that technology and people grow best together, we operate at the intersection of artificial intelligence, cloud computing, and digital transformation.
              </p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }}>
              <p style={{ fontSize: 16, color: SECONDARYTEXT, lineHeight: 1.8, margin: 0 }}>
                Our vision is to be the most trusted partner in workforce readiness and enterprise technology — empowering every employee with the tools, knowledge, and opportunities they need to excel. We serve clients across industries, delivering measurable impact through data-driven insights and tailored learning experiences.
              </p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}>
              <p style={{ fontSize: 16, color: SECONDARYTEXT, lineHeight: 1.8, margin: 0 }}>
                NEXO's core business areas span AI & Machine Learning, Software Development, Cloud Infrastructure, Cybersecurity, and Employee Development Platforms. We invest deeply in our people — providing continuous learning programs, leadership development, and a culture that celebrates curiosity, collaboration, and excellence.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 1B — Leadership Team */}
      <section style={{ backgroundColor: LIGHTBG, padding: "80px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>Our People</div>
            <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800, color: MAINTEXT, lineHeight: 1.2, letterSpacing: "-0.5px", marginBottom: 16 }}>Leadership Team</h2>
          </motion.div>
          <div style={{ backgroundColor: "rgba(49,91,219,0.08)", border: "1px solid rgba(49,91,219,0.2)", borderRadius: 10, padding: "10px 16px", marginBottom: 36, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke={BLUE} strokeWidth="1.3" fill="none"/><path d="M8 7v5M8 5v1" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round"/></svg>
            <span style={{ fontSize: 12, color: BLUE, fontWeight: 500 }}>Leadership profiles are sample placeholders. Update with actual company information.</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
            {LEADERSHIP.map((leader, i) => (
              <motion.div
                key={leader.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                style={{ backgroundColor: "#ffffff", borderRadius: 16, padding: "28px 24px", border: "1px solid rgba(49,91,219,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.04)", display: "flex", flexDirection: "column", gap: 14 }}
              >
                <div style={{ width: 60, height: 60, borderRadius: "50%", backgroundColor: `${leader.color}1A`, border: `2px solid ${leader.color}40`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: leader.color }}>{leader.initials}</span>
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: MAINTEXT, fontSize: 15, marginBottom: 2 }}>{leader.name}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: leader.color, marginBottom: 10 }}>{leader.title}</div>
                  <p style={{ fontSize: 13, color: SECONDARYTEXT, lineHeight: 1.6, margin: 0 }}>{leader.bio}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 1C & 1D — Departments with expandable hierarchy */}
      <section style={{ backgroundColor: "#ffffff", padding: "80px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ marginBottom: 40 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>Structure</div>
            <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800, color: MAINTEXT, lineHeight: 1.2, letterSpacing: "-0.5px" }}>Our Departments</h2>
          </motion.div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
            {DEPARTMENTS.map((dept, i) => (
              <motion.div
                key={dept.key}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: (i % 3) * 0.08 }}
              >
                <DepartmentCard dept={dept} expanded={expandedDept === dept.key} onToggle={() => toggleDept(dept.key)} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 1E — Current Openings */}
      <section style={{ backgroundColor: LIGHTBG, padding: "80px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ marginBottom: 40 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>Careers</div>
            <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800, color: MAINTEXT, lineHeight: 1.2, letterSpacing: "-0.5px", marginBottom: 16 }}>Current Openings</h2>
            <p style={{ fontSize: 16, color: SECONDARYTEXT, maxWidth: 500 }}>Join a team of passionate professionals shaping the future of technology and human potential.</p>
          </motion.div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
            {JOBS.map((job) => (
              <JobCard key={job.title} job={job} />
            ))}
          </div>
          <div style={{ marginTop: 32, textAlign: "center" }}>
            <Link
              to="/careers"
              style={{ fontSize: 15, fontWeight: 600, color: "#ffffff", background: `linear-gradient(135deg, ${BLUE} 0%, ${PURPLE} 100%)`, borderRadius: 10, padding: "13px 32px", textDecoration: "none", display: "inline-block", boxShadow: "0 6px 24px rgba(49,91,219,0.3)" }}
            >
              View All Openings →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Section 2: Employee Facilities ────────────────────────────────── */}
      <section style={{ backgroundColor: "#ffffff", padding: "80px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ textAlign: "center", marginBottom: 48 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>Perks & Amenities</div>
            <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800, color: MAINTEXT, lineHeight: 1.2, letterSpacing: "-0.5px", marginBottom: 16 }}>Employee Facilities</h2>
            <p style={{ fontSize: 17, color: SECONDARYTEXT, maxWidth: 500, margin: "0 auto" }}>We believe in creating a workplace where people thrive.</p>
          </motion.div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
            {FACILITIES.map((facility, i) => (
              <motion.div
                key={facility.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: (i % 3) * 0.08 }}
              >
                <FacilityCard facility={facility} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${DEEPNAVY} 100%)`, padding: "60px 24px", textAlign: "center" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <h2 style={{ fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 800, color: "#ffffff", marginBottom: 16, letterSpacing: "-0.5px" }}>Ready to Join NEXO?</h2>
          <p style={{ fontSize: 16, color: "rgba(255,255,255,0.7)", lineHeight: 1.7, marginBottom: 32 }}>Explore open positions and become part of a team shaping the future of intelligent technology.</p>
          <Link
            to="/careers"
            style={{ fontSize: 15, fontWeight: 600, color: "#ffffff", background: `linear-gradient(135deg, ${BLUE} 0%, ${PURPLE} 100%)`, borderRadius: 10, padding: "14px 32px", textDecoration: "none", display: "inline-block", boxShadow: "0 6px 24px rgba(49,91,219,0.4)" }}
          >
            Explore Careers →
          </Link>
        </div>
      </section>
    </div>
  );
}
