import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from "recharts";
import { Calendar, Download, TrendingUp, Activity, Users, CheckCircle } from "lucide-react";
import { download, User } from "../api";
import { useLoad } from "./Basic";

interface Props { user: User }

interface AnalyticsSummary {
  sessions?: number;
  avg_score?: number;
  tasks_completed?: number;
  candidates_reviewed?: number;
}

interface TwinData {
  problem_solving?: number;
  technical_skills?: number;
  devops?: number;
  api?: number;
  data?: number;
  communication?: number;
  [key: string]: number | undefined;
}

interface CandidateItem {
  id: number;
  name: string;
  status: string;
}

const simData = [
  { name: "DB Failure", score: 72 },
  { name: "API Timeout", score: 85 },
  { name: "Memory Leak", score: 61 },
  { name: "Net Partition", score: 78 },
  { name: "Auth Breach", score: 90 },
];

const tooltipStyle = {
  background: "#0B1530",
  border: "1px solid #263B5B",
  borderRadius: 8,
  color: "#F8FAFC",
  fontSize: 13,
};

// Card wrapper: motion handles animation, inner div carries card styles
function Card({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <div
        style={{
          backgroundColor: "#142440",
          border: "1px solid #263B5B",
          borderRadius: 12,
          padding: 24,
        }}
      >
        {children}
      </div>
    </motion.div>
  );
}

export default function Analytics({ user }: Props) {
  const { d: summary } = useLoad<AnalyticsSummary>("/analytics");
  const { d: twin, e: twinError } = useLoad<TwinData>("/twin/me");
  const { d: rawCandidates } = useLoad<CandidateItem[]>(
    user.role === "hr" ? "/recruitment/candidates" : ""
  );

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Section 1: summary stats
  const stats = {
    sessions: summary?.sessions ?? 0,
    avg_score: summary?.avg_score ?? 0,
    tasks_completed: summary?.tasks_completed ?? 0,
    candidates_reviewed: summary?.candidates_reviewed ?? 0,
  };

  // Section 3: radar data
  const twinSource = twin ?? {};
  const radarData = [
    { subject: "Problem Solving", A: twinSource.problem_solving ?? 50 },
    { subject: "Technical Skills", A: twinSource.technical_skills ?? 50 },
    { subject: "DevOps", A: twinSource.devops ?? 50 },
    { subject: "API", A: twinSource.api ?? 50 },
    { subject: "Data", A: twinSource.data ?? 50 },
    { subject: "Communication", A: twinSource.communication ?? 50 },
  ];
  const radarLabel = twinError || !twin ? "Demo data" : "Live database";

  // Section 4: recruitment pipeline
  const candidates = rawCandidates ?? [];
  const statusCounts: Record<string, number> = {};
  for (const c of candidates) {
    statusCounts[c.status] = (statusCounts[c.status] ?? 0) + 1;
  }
  const pipelineData = Object.entries(statusCounts).map(([status, count]) => ({
    status,
    count,
  }));

  const statCards = [
    { label: "Total Sessions", value: stats.sessions, icon: Activity, color: "#27C7D9", rgba: "39,199,217" },
    { label: "Avg Score", value: stats.avg_score, icon: TrendingUp, color: "#4169F5", rgba: "65,105,245" },
    { label: "Tasks Completed", value: stats.tasks_completed, icon: CheckCircle, color: "#22C55E", rgba: "34,197,94" },
    { label: "Candidates Reviewed", value: stats.candidates_reviewed, icon: Users, color: "#7155E8", rgba: "113,85,232" },
  ];

  const inputStyle: React.CSSProperties = {
    backgroundColor: "#0D1933",
    border: "1px solid #263B5B",
    borderRadius: 8,
    color: "#F8FAFC",
    padding: "8px 12px",
    fontSize: 14,
    outline: "none",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      style={{ display: "flex", flexDirection: "column", gap: 24 } as any}
    >
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ color: "#F8FAFC", fontSize: 22, fontWeight: 600, margin: 0 }}>
            Analytics &amp; Reports
          </h1>
          <p style={{ color: "#A8B5CA", fontSize: 14, margin: "4px 0 0" }}>
            Track performance, skills, and recruitment metrics
          </p>
        </div>

        {/* Date range selector */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Calendar size={16} color="#A8B5CA" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={inputStyle}
            />
          </div>
          <span style={{ color: "#A8B5CA", fontSize: 13 }}>to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            style={inputStyle}
          />
          <button
            style={{
              backgroundColor: "transparent",
              border: "1px solid #263B5B",
              borderRadius: 8,
              color: "#A8B5CA",
              padding: "8px 16px",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Apply
          </button>
        </div>
      </div>

      {/* Section 1: Summary stat cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
        }}
      >
        {statCards.map(({ label, value, icon: Icon, color, rgba }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.07 }}
          >
            <div
              style={{
                backgroundColor: "#142440",
                border: "1px solid #263B5B",
                borderRadius: 12,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ color: "#A8B5CA", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {label}
                </span>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    backgroundColor: `rgba(${rgba},0.15)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={16} color={color} />
                </div>
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#F8FAFC" }}>
                {value}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    backgroundColor: color,
                    display: "inline-block",
                    flexShrink: 0,
                  }}
                />
                <span style={{ color: "#A8B5CA", fontSize: 12 }}>Live database</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Section 2: Simulation Performance BarChart */}
      <Card>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ color: "#F8FAFC", fontWeight: 600, fontSize: 15, margin: 0 }}>
            Simulation Performance
          </h2>
          <p style={{ color: "#A8B5CA", fontSize: 12, margin: "4px 0 0" }}>
            Score breakdown by simulation type — demo data
          </p>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={simData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(38,59,91,0.6)" />
            <XAxis dataKey="name" tick={{ fill: "#A8B5CA", fontSize: 11 }} axisLine={{ stroke: "#263B5B" }} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fill: "#A8B5CA", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(65,105,245,0.08)" }} />
            <Bar dataKey="score" fill="#4169F5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Charts row: Skill Distribution + (HR) Recruitment Pipeline */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: user.role === "hr" ? "1fr 1fr" : "1fr",
          gap: 20,
        }}
      >
        {/* Section 3: Skill Distribution RadarChart */}
        <Card>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ color: "#F8FAFC", fontWeight: 600, fontSize: 15, margin: 0 }}>
              Skill Distribution
            </h2>
            <p style={{ color: "#A8B5CA", fontSize: 12, margin: "4px 0 0" }}>
              {radarLabel}
            </p>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart outerRadius={100} data={radarData}>
              <PolarGrid stroke="rgba(38,59,91,0.7)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: "#A8B5CA", fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={{ fill: "#A8B5CA", fontSize: 10 }} />
              <Radar
                name="Skills"
                dataKey="A"
                stroke="#27C7D9"
                fill="#27C7D9"
                fillOpacity={0.15}
              />
            </RadarChart>
          </ResponsiveContainer>
        </Card>

        {/* Section 4: Recruitment Pipeline (hr only) */}
        {user.role === "hr" && (
          <Card>
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ color: "#F8FAFC", fontWeight: 600, fontSize: 15, margin: 0 }}>
                Recruitment Pipeline
              </h2>
              <p style={{ color: "#A8B5CA", fontSize: 12, margin: "4px 0 0" }}>
                Candidates by status — live database
              </p>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={pipelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(38,59,91,0.6)" />
                <XAxis dataKey="status" tick={{ fill: "#A8B5CA", fontSize: 11 }} axisLine={{ stroke: "#263B5B" }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#A8B5CA", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(113,85,232,0.08)" }} />
                <Bar dataKey="count" fill="#7155E8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        )}
      </div>

      {/* Section 5: Export buttons */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "#4169F5",
            border: "none",
            borderRadius: 8,
            color: "#F8FAFC",
            padding: "10px 20px",
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
          }}
          onClick={() => download("/reports/summary?fmt=csv", "report.csv")}
        >
          <Download size={15} />
          Export CSV
        </button>
        <button
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "transparent",
            border: "1px solid #263B5B",
            borderRadius: 8,
            color: "#A8B5CA",
            padding: "10px 20px",
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
          }}
          onClick={() => download("/reports/summary?fmt=pdf", "report.pdf")}
        >
          <Download size={15} />
          Export PDF
        </button>
      </div>
    </motion.div>
  );
}
