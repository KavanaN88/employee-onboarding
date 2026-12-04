import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from "recharts";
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <h1 className="page-title">Analytics &amp; Reports</h1>

      {/* Section 1: Summary stat cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
        }}
      >
        {(
          [
            { label: "Total Sessions", value: stats.sessions, color: "#32DCEB" },
            { label: "Avg Score", value: stats.avg_score, color: "#39CDBB" },
            { label: "Tasks Completed", value: stats.tasks_completed, color: "#438BFF" },
            { label: "Candidates Reviewed", value: stats.candidates_reviewed, color: "#32D583" },
          ] as { label: string; value: number; color: string }[]
        ).map(({ label, value, color }) => (
          <div
            key={label}
            className="stat-card"
            style={{
              padding: 20,
              borderBottom: `2px solid ${color}`,
            }}
          >
            <div
              style={{
                fontSize: "1.75rem",
                fontWeight: 700,
                color: "#F4F7FB",
              }}
            >
              {value}
            </div>
            <div style={{ color: "#9BAABD", fontSize: "0.8rem", marginTop: 4 }}>
              {label}
            </div>
            <div
              style={{
                color: color,
                fontSize: "0.7rem",
                marginTop: 6,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: color,
                  display: "inline-block",
                }}
              />
              Live database
            </div>
          </div>
        ))}
      </div>

      {/* Section 2: Simulation Performance BarChart */}
      <div
        className="card"
        style={{ padding: 24 }}
      >
        <div
          style={{ color: "#F4F7FB", fontWeight: 600, marginBottom: 16, fontSize: "0.95rem" }}
        >
          Simulation Performance
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={simData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(38,56,75,0.8)" />
            <XAxis dataKey="name" tick={{ fill: "#9BAABD", fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fill: "#9BAABD", fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                background: "#111E30",
                border: "1px solid #26384B",
                borderRadius: 8,
                color: "#F4F7FB",
              }}
            />
            <Bar dataKey="score" fill="#32DCEB" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <div style={{ color: "#9BAABD", fontSize: "0.75rem", marginTop: 10, textAlign: "center" }}>
          Demo data — complete simulations to update
        </div>
      </div>

      {/* Section 3: Skill Distribution RadarChart */}
      <div
        className="card"
        style={{ padding: 24 }}
      >
        <div
          style={{ color: "#F4F7FB", fontWeight: 600, marginBottom: 16, fontSize: "0.95rem" }}
        >
          Skill Distribution
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <RadarChart outerRadius={100} data={radarData}>
            <PolarGrid stroke="rgba(38,56,75,0.8)" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: "#9BAABD", fontSize: 11 }} />
            <PolarRadiusAxis domain={[0, 100]} tick={{ fill: "#9BAABD", fontSize: 10 }} />
            <Radar
              name="Skills"
              dataKey="A"
              stroke="#32DCEB"
              fill="rgba(50,220,235,0.2)"
              fillOpacity={1}
            />
          </RadarChart>
        </ResponsiveContainer>
        <div style={{ color: "#9BAABD", fontSize: "0.75rem", marginTop: 10, textAlign: "center" }}>
          {radarLabel}
        </div>
      </div>

      {/* Section 4: Recruitment Pipeline (hr only) */}
      {user.role === "hr" && (
        <div
          className="card"
          style={{ padding: 24 }}
        >
          <div
            style={{ color: "#F4F7FB", fontWeight: 600, marginBottom: 16, fontSize: "0.95rem" }}
          >
            Recruitment Pipeline
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={pipelineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(38,56,75,0.8)" />
              <XAxis dataKey="status" tick={{ fill: "#9BAABD", fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: "#9BAABD", fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: "#111E30",
                  border: "1px solid #26384B",
                  borderRadius: 8,
                  color: "#F4F7FB",
                }}
              />
              <Bar dataKey="count" fill="#438BFF" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ color: "#9BAABD", fontSize: "0.75rem", marginTop: 10, textAlign: "center" }}>
            Live database
          </div>
        </div>
      )}

      {/* Section 5: Export buttons */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button
          className="btn"
          onClick={() => download("/reports/summary?fmt=csv", "report.csv")}
        >
          Export CSV
        </button>
        <button
          className="btn-ghost"
          onClick={() => download("/reports/summary?fmt=pdf", "report.pdf")}
        >
          Export PDF
        </button>
      </div>

      {/* Section 6: Date range filter (decorative) */}
      <div
        className="card"
        style={{ padding: 20 }}
      >
        <div
          style={{ color: "#F4F7FB", fontWeight: 600, marginBottom: 14, fontSize: "0.9rem" }}
        >
          Date Range Filter
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ color: "#9BAABD", fontSize: "0.75rem" }}>From</label>
            <input
              type="date"
              className="field"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ color: "#9BAABD", fontSize: "0.75rem" }}>To</label>
            <input
              type="date"
              className="field"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <button className="btn-ghost">Apply</button>
        </div>
        <div style={{ color: "#9BAABD", fontSize: "0.75rem", marginTop: 10 }}>
          Date filtering not yet supported by backend
        </div>
      </div>
    </div>
  );
}
