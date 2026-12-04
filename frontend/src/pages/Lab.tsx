import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Terminal,
  FileCode,
  Lightbulb,
  Activity,
  BookOpen,
  Cpu,
  Code2,
  Database,
  GitBranch,
  Globe,
  MessageSquare,
  AlertTriangle,
  Zap,
  Users,
  Loader2,
  TrendingUp,
} from "lucide-react";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from "recharts";
import { api, User } from "../api";
import { useLoad, Skeleton } from "./Basic";
import { TwinSelfAssessment } from "./twin/TwinSelfAssessment";
import { TwinAnalysisReport } from "./twin/TwinAnalysisReport";

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface SimulationListItem {
  id: number;
  title: string;
  difficulty: string;
  description?: string;
  incident?: string;
  attempts?: number;
  score_threshold?: number;
  status?: string;
}

interface LogEntry {
  timestamp?: string;
  level?: string;
  message?: string;
}

interface SimFile {
  name: string;
  content: string;
}

interface SimulationDetail {
  id: number;
  title: string;
  difficulty: string;
  description?: string;
  incident?: string;
  severity?: string;
  score_threshold?: number;
  logs: LogEntry[] | string[];
  files: SimFile[] | Record<string, string>;
  hint_count?: number;
  attempts?: number;
}

interface TestResult {
  name?: string;
  description?: string;
  passed: boolean;
}

interface AttemptResult {
  tests?: TestResult[];
  test_results?: TestResult[];
  scores?: Record<string, number>;
  strengths?: string[];
  improvements?: string[];
  feedback?: {
    strengths?: string[];
    improvements?: string[];
    summary?: string;
    tests?: TestResult[];
    well?: string[];
    improve?: string[];
  };
  twin_updated?: boolean;
  overall_score?: number;
}

interface HintResponse {
  hint: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function difficultyColor(difficulty: string): { bg: string; color: string; border: string } {
  const d = (difficulty ?? "").toLowerCase();
  if (d === "easy" || d === "low")
    return { bg: "rgba(34,197,94,0.15)", color: "#22C55E", border: "rgba(34,197,94,0.3)" };
  if (d === "hard" || d === "high")
    return { bg: "rgba(244,63,94,0.15)", color: "#F43F5E", border: "rgba(244,63,94,0.3)" };
  return { bg: "rgba(245,158,11,0.15)", color: "#F59E0B", border: "rgba(245,158,11,0.3)" };
}

function severityColor(severity: string): { bg: string; color: string; border: string } {
  const s = (severity ?? "").toLowerCase();
  if (s === "critical")
    return { bg: "rgba(244,63,94,0.15)", color: "#F43F5E", border: "rgba(244,63,94,0.3)" };
  if (s === "high")
    return { bg: "rgba(245,158,11,0.15)", color: "#F59E0B", border: "rgba(245,158,11,0.3)" };
  return { bg: "rgba(39,199,217,0.15)", color: "#27C7D9", border: "rgba(39,199,217,0.3)" };
}

function colorLogLine(line: string): string {
  if (/ERROR|FAIL/i.test(line)) return "#F43F5E";
  if (/WARN/i.test(line)) return "#F59E0B";
  if (/INFO/.test(line) || /^\d{4}-\d{2}-\d{2}/.test(line)) return "#22C55E";
  return "#A8B5CA";
}

function formatLogEntry(entry: LogEntry | string): string {
  if (typeof entry === "string") return entry;
  const ts = entry.timestamp ? `[${entry.timestamp}] ` : "";
  const lvl = entry.level ? `${entry.level} ` : "";
  const msg = entry.message ?? "";
  return `${ts}${lvl}${msg}`;
}

function getFiles(sim: SimulationDetail): Array<{ name: string; content: string }> {
  if (!sim.files) return [];
  if (Array.isArray(sim.files)) return sim.files as SimFile[];
  return Object.entries(sim.files as Record<string, string>).map(([name, content]) => ({
    name,
    content,
  }));
}

function relativeTime(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Shared style constants ───────────────────────────────────────────────────

const CARD_STYLE: React.CSSProperties = {
  background: "#142440",
  border: "1px solid #263B5B",
  borderRadius: 12,
  padding: "1.5rem",
};

const CARD_SM_STYLE: React.CSSProperties = {
  background: "#142440",
  border: "1px solid #263B5B",
  borderRadius: 12,
  padding: "1rem",
};

const INPUT_STYLE: React.CSSProperties = {
  background: "#0D1933",
  border: "1px solid #263B5B",
  borderRadius: 8,
  color: "#F8FAFC",
  padding: "0.5rem 0.75rem",
  fontSize: "0.875rem",
  width: "100%",
  boxSizing: "border-box",
};

const BTN_PRIMARY_STYLE: React.CSSProperties = {
  background: "#4169F5",
  color: "#F8FAFC",
  border: "none",
  borderRadius: 8,
  padding: "0.5rem 1rem",
  fontWeight: 600,
  fontSize: "0.875rem",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: 6,
  transition: "opacity 0.15s",
};

const BTN_GHOST_STYLE: React.CSSProperties = {
  background: "transparent",
  color: "#A8B5CA",
  border: "1px solid #263B5B",
  borderRadius: 8,
  padding: "0.5rem 1rem",
  fontWeight: 500,
  fontSize: "0.875rem",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: 6,
  transition: "color 0.15s",
};

// ─── Failure Simulator ────────────────────────────────────────────────────────

export function Failure() {
  const { d: list } = useLoad<SimulationListItem[]>("/simulations");

  const [activeId, setActiveId] = useState<number | null>(null);
  const [simDetail, setSimDetail] = useState<SimulationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [fix, setFix] = useState("");
  const [explanation, setExplanation] = useState("");
  const [hintsRevealed, setHintsRevealed] = useState<string[]>([]);
  const [hintLoading, setHintLoading] = useState(false);

  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");
  const [activeFileIdx, setActiveFileIdx] = useState(0);

  const startSim = (item: SimulationListItem) => {
    setActiveId(item.id);
    setSimDetail(null);
    setAttemptResult(null);
    setHintsRevealed([]);
    setFix("");
    setExplanation("");
    setErr("");
    setActiveFileIdx(0);
    setDetailLoading(true);
    api<SimulationDetail>(`/simulations/${item.id}`)
      .then((d) => setSimDetail(d))
      .catch((x: Error) => setErr(x.message))
      .finally(() => setDetailLoading(false));
  };

  const back = () => {
    setActiveId(null);
    setSimDetail(null);
    setAttemptResult(null);
    setHintsRevealed([]);
    setFix("");
    setExplanation("");
    setErr("");
  };

  const revealHint = () => {
    if (!activeId || hintsRevealed.length >= 3) return;
    const n = hintsRevealed.length;
    setHintLoading(true);
    api<HintResponse>(`/simulations/${activeId}/hint/${n}`)
      .then((r) => setHintsRevealed((prev) => [...prev, r.hint]))
      .catch((x: Error) => setErr(x.message))
      .finally(() => setHintLoading(false));
  };

  const submit = () => {
    if (!activeId) return;
    setSubmitting(true);
    setErr("");
    api<AttemptResult>(`/simulations/${activeId}/attempt`, {
      body: { fix, explanation, hints_used: hintsRevealed.length },
    })
      .then(setAttemptResult)
      .catch((x: Error) => setErr(x.message))
      .finally(() => setSubmitting(false));
  };

  if (!list) return <Skeleton />;

  // ── Scenario selector ────────────────────────────────────────────────────
  if (!activeId) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Page header card */}
        <div style={CARD_STYLE}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                backgroundColor: "rgba(244,63,94,0.12)",
                border: "1px solid rgba(244,63,94,0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Terminal size={20} style={{ color: "#F43F5E" }} />
            </div>
            <div>
              <h2 style={{ fontWeight: 700, fontSize: "1.25rem", color: "#F8FAFC", margin: 0 }}>
                Failure Simulator
              </h2>
              <p style={{ fontSize: "0.875rem", color: "#A8B5CA", margin: 0 }}>
                Investigate workplace incidents, diagnose the root cause, and submit your fix.
              </p>
            </div>
          </div>
        </div>

        {list.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "#A8B5CA", fontSize: "0.875rem" }}>
            No scenarios available yet.
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
            {list.map((s) => {
              const diff = difficultyColor(s.difficulty);
              return (
                <motion.div
                  key={s.id}
                  style={{ ...CARD_SM_STYLE, cursor: "pointer" } as any}
                  whileHover={{ translateY: -2, boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}
                  onClick={() => startSim(s)}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                    <span style={{ fontWeight: 700, color: "#F8FAFC", fontSize: "0.9rem", lineHeight: 1.3 }}>
                      {s.title}
                    </span>
                    <span
                      style={{
                        flexShrink: 0,
                        fontSize: "0.7rem",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 999,
                        backgroundColor: diff.bg,
                        color: diff.color,
                        border: `1px solid ${diff.border}`,
                        textTransform: "capitalize",
                      }}
                    >
                      {s.difficulty}
                    </span>
                  </div>
                  <p
                    style={{
                      color: "#A8B5CA",
                      fontSize: "0.8rem",
                      marginBottom: 12,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {s.description ?? s.incident ?? ""}
                  </p>
                  {s.attempts !== undefined && (
                    <p style={{ color: "#A8B5CA", fontSize: "0.75rem", marginBottom: 8 }}>
                      {s.attempts} previous attempt{s.attempts !== 1 ? "s" : ""}
                    </p>
                  )}
                  <button style={{ ...BTN_PRIMARY_STYLE, width: "100%", justifyContent: "center" }}>
                    Start Simulation
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    );
  }

  // ── Loading detail ────────────────────────────────────────────────────────
  if (detailLoading || !simDetail) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <button style={BTN_GHOST_STYLE} onClick={back}>
          <ArrowLeft size={16} /> Back to scenarios
        </button>
        <Skeleton rows={3} />
      </div>
    );
  }

  const logLines = Array.isArray(simDetail.logs) ? simDetail.logs : [];
  const files = getFiles(simDetail);
  const hintsUsed = hintsRevealed.length;
  const maxHints = simDetail.hint_count ?? 3;

  const tests: TestResult[] =
    (attemptResult?.tests ?? attemptResult?.test_results ?? attemptResult?.feedback?.tests ?? []);
  const scoreEntries = Object.entries(attemptResult?.scores ?? {});
  const strengths =
    attemptResult?.strengths ?? attemptResult?.feedback?.strengths ?? attemptResult?.feedback?.well ?? [];
  const improvements =
    attemptResult?.improvements ?? attemptResult?.feedback?.improvements ?? attemptResult?.feedback?.improve ?? [];

  const sevColors = severityColor(simDetail.severity ?? simDetail.difficulty);

  // ── Active simulation workspace ───────────────────────────────────────────
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <button style={BTN_GHOST_STYLE} onClick={back}>
        <ArrowLeft size={16} /> Back to scenarios
      </button>

      <div
        style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: "1.5rem", alignItems: "start" }}
      >
        {/* LEFT: Incident briefing + logs + files */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", minWidth: 0 }}>
          {/* Incident briefing */}
          <div style={CARD_STYLE}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: 999,
                  backgroundColor: sevColors.bg,
                  color: sevColors.color,
                  border: `1px solid ${sevColors.border}`,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {simDetail.severity ?? simDetail.difficulty}
              </span>
            </div>
            <h2 style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F8FAFC", marginBottom: 8 }}>{simDetail.title}</h2>
            <p style={{ color: "#A8B5CA", fontSize: "0.875rem", lineHeight: 1.6, margin: 0 }}>
              {simDetail.description ?? simDetail.incident ?? ""}
            </p>
          </div>

          {/* Terminal logs */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <Terminal size={15} style={{ color: "#27C7D9" }} />
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#A8B5CA", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Incident Logs
              </span>
            </div>
            {/* Terminal chrome bar */}
            <div
              style={{
                borderRadius: "8px 8px 0 0",
                background: "rgba(255,255,255,0.05)",
                padding: "6px 12px",
                display: "flex",
                alignItems: "center",
                gap: 6,
                borderTop: "1px solid #263B5B",
                borderLeft: "1px solid #263B5B",
                borderRight: "1px solid #263B5B",
              }}
            >
              <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "rgba(244,63,94,0.7)", display: "inline-block" }} />
              <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "rgba(245,158,11,0.7)", display: "inline-block" }} />
              <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "rgba(34,197,94,0.7)", display: "inline-block" }} />
              <span style={{ marginLeft: 8, fontSize: "0.75rem", color: "#A8B5CA", fontFamily: "monospace" }}>
                incident.log
              </span>
            </div>
            <div
              style={{
                background: "#0D1933",
                border: "1px solid #263B5B",
                borderTop: "none",
                borderRadius: "0 0 8px 8px",
                fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
                fontSize: "0.8rem",
                padding: "1rem",
                height: 240,
                overflowY: "auto",
              }}
            >
              {logLines.map((entry, i) => {
                const line = formatLogEntry(entry as LogEntry | string);
                return (
                  <div key={i} style={{ color: colorLogLine(line), lineHeight: 1.6 }}>
                    {line || "\u00a0"}
                  </div>
                );
              })}
              {logLines.length === 0 && (
                <span style={{ color: "#A8B5CA" }}>No log entries.</span>
              )}
            </div>
          </div>

          {/* Files panel */}
          {files.length > 0 && (
            <div style={CARD_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <FileCode size={15} style={{ color: "#27C7D9" }} />
                <span style={{ fontSize: "0.875rem", fontWeight: 500, color: "#A8B5CA" }}>
                  Affected Files
                </span>
              </div>
              {/* Tab bar */}
              <div style={{ display: "flex", gap: 4, overflowX: "auto", marginBottom: 8 }}>
                {files.map((f, idx) => (
                  <button
                    key={f.name}
                    onClick={() => setActiveFileIdx(idx)}
                    style={{
                      padding: "4px 12px",
                      borderRadius: 6,
                      fontSize: "0.75rem",
                      fontFamily: "monospace",
                      cursor: "pointer",
                      border: "1px solid #263B5B",
                      backgroundColor: activeFileIdx === idx ? "rgba(39,199,217,0.1)" : "transparent",
                      color: activeFileIdx === idx ? "#27C7D9" : "#A8B5CA",
                      transition: "all 0.15s",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
              {/* Active file content */}
              {files[activeFileIdx] && (
                <div
                  style={{
                    background: "#0D1933",
                    border: "1px solid #263B5B",
                    borderRadius: 8,
                    padding: "1rem",
                    fontFamily: "monospace",
                    fontSize: "0.8rem",
                    color: "#22C55E",
                    maxHeight: 260,
                    overflowY: "auto",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-all",
                  }}
                >
                  {files[activeFileIdx].content}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Solution editor + hints + result */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", minWidth: 0 }}>
          <AnimatePresence mode="wait">
            {!attemptResult ? (
              <motion.div
                key="editor"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
              >
                {/* Fix textarea */}
                <div>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "#A8B5CA",
                      marginBottom: 6,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    <Code2 size={14} style={{ color: "#27C7D9" }} />
                    Your Fix
                  </label>
                  <textarea
                    value={fix}
                    onChange={(e) => setFix(e.target.value)}
                    placeholder="Paste your corrected code here…"
                    style={{
                      ...INPUT_STYLE,
                      fontFamily: "monospace",
                      minHeight: 180,
                      resize: "vertical",
                      lineHeight: 1.6,
                    }}
                  />
                </div>

                {/* Explanation textarea */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "#A8B5CA",
                      marginBottom: 6,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    Explanation
                  </label>
                  <textarea
                    rows={4}
                    style={{ ...INPUT_STYLE, minHeight: 100, resize: "vertical" }}
                    placeholder="Explain what was wrong and how you found it…"
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                  />
                </div>

                {/* Hints section */}
                <div style={CARD_SM_STYLE}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                    <Lightbulb size={15} style={{ color: "#F59E0B" }} />
                    <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "#F8FAFC" }}>Hints</span>
                    <span style={{ marginLeft: "auto", fontSize: "0.75rem", color: "#A8B5CA" }}>
                      {hintsUsed}/{maxHints} used
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {/* Revealed hints */}
                    {hintsRevealed.map((hint, i) => (
                      <div
                        key={i}
                        style={{
                          backgroundColor: "rgba(245,158,11,0.1)",
                          border: "1px solid rgba(245,158,11,0.25)",
                          borderRadius: 6,
                          padding: "10px 12px",
                        }}
                      >
                        <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#F59E0B", marginBottom: 4 }}>
                          Hint {i + 1}
                        </div>
                        <p style={{ fontSize: "0.8rem", color: "#F59E0B", lineHeight: 1.5, margin: 0 }}>{hint}</p>
                      </div>
                    ))}

                    {/* Unrevealed hint slots */}
                    {Array.from({ length: maxHints - hintsUsed }).map((_, i) => (
                      <div
                        key={`unrevealed-${i}`}
                        style={{
                          border: "1px solid #263B5B",
                          borderRadius: 6,
                          padding: "8px 12px",
                          fontSize: "0.8rem",
                          color: "#A8B5CA",
                        }}
                      >
                        Hint {hintsUsed + i + 1} — costs −5 pts
                      </div>
                    ))}
                  </div>

                  {hintsUsed < maxHints && (
                    <button
                      style={{ ...BTN_GHOST_STYLE, marginTop: 10, width: "100%", justifyContent: "center" }}
                      disabled={hintLoading}
                      onClick={revealHint}
                    >
                      {hintLoading ? (
                        <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
                      ) : (
                        <Lightbulb size={14} />
                      )}
                      Request Hint
                    </button>
                  )}
                </div>

                {err && (
                  <p style={{ color: "#F43F5E", fontSize: "0.8rem" }}>{err}</p>
                )}

                <button
                  style={{ ...BTN_PRIMARY_STYLE, width: "100%", justifyContent: "center", opacity: !fix.trim() || submitting ? 0.5 : 1 }}
                  disabled={!fix.trim() || submitting}
                  onClick={submit}
                >
                  {submitting && (
                    <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} />
                  )}
                  {submitting ? "Submitting…" : "Submit Attempt"}
                </button>
              </motion.div>
            ) : (
              /* Results panel */
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
              >
                {/* Test checklist */}
                {tests.length > 0 && (
                  <div style={CARD_SM_STYLE}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#A8B5CA", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                      Test Results
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {tests.map((t, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.875rem" }}>
                          {t.passed ? (
                            <CheckCircle size={15} style={{ color: "#22C55E", flexShrink: 0 }} />
                          ) : (
                            <XCircle size={15} style={{ color: "#F43F5E", flexShrink: 0 }} />
                          )}
                          <span style={{ color: t.passed ? "#F8FAFC" : "#A8B5CA" }}>
                            {t.description ?? t.name ?? `Test ${i + 1}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Score bars */}
                {(scoreEntries.length > 0 || attemptResult.overall_score !== undefined) && (
                  <div style={CARD_SM_STYLE}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#A8B5CA", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                      Scores
                    </p>
                    {attemptResult.overall_score !== undefined && (
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                          <span style={{ fontSize: "0.875rem", color: "#F8FAFC", fontWeight: 500 }}>Overall</span>
                          <span style={{ fontSize: "0.875rem", color: "#27C7D9", fontWeight: 600 }}>
                            {attemptResult.overall_score}%
                          </span>
                        </div>
                        <div style={{ background: "#263B5B", borderRadius: 4, height: 8 }}>
                          <div
                            style={{
                              height: 8,
                              borderRadius: 4,
                              background: "#27C7D9",
                              width: `${attemptResult.overall_score}%`,
                              transition: "width 0.7s ease",
                            }}
                          />
                        </div>
                      </div>
                    )}
                    {scoreEntries.slice(0, 6).map(([k, v]) => (
                      <div key={k} style={{ marginBottom: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                          <span style={{ fontSize: "0.75rem", color: "#A8B5CA", textTransform: "capitalize" }}>
                            {k.replace(/_/g, " ")}
                          </span>
                          <span style={{ fontSize: "0.75rem", color: "#F8FAFC" }}>{v}%</span>
                        </div>
                        <div style={{ background: "#263B5B", borderRadius: 4, height: 6 }}>
                          <div
                            style={{
                              height: 6,
                              borderRadius: 4,
                              background: "#27C7D9",
                              width: `${v}%`,
                              transition: "width 0.7s ease",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* What you did well */}
                {strengths.length > 0 && (
                  <div style={CARD_SM_STYLE}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#22C55E", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                      What you did well
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {strengths.map((s, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.875rem" }}>
                          <CheckCircle size={14} style={{ color: "#22C55E", flexShrink: 0, marginTop: 2 }} />
                          <span style={{ color: "#F8FAFC" }}>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* What to improve */}
                {improvements.length > 0 && (
                  <div style={CARD_SM_STYLE}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#F59E0B", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                      What to improve
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {improvements.map((s, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.875rem" }}>
                          <AlertTriangle size={14} style={{ color: "#F59E0B", flexShrink: 0, marginTop: 2 }} />
                          <span style={{ color: "#F8FAFC" }}>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Digital Twin badge */}
                {attemptResult.twin_updated === true && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        padding: "3px 10px",
                        borderRadius: 999,
                        backgroundColor: "rgba(39,199,217,0.15)",
                        color: "#27C7D9",
                        border: "1px solid rgba(39,199,217,0.3)",
                      }}
                    >
                      <Zap size={12} />
                      Digital Twin Updated
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button style={BTN_GHOST_STYLE} onClick={() => setAttemptResult(null)}>
                    Try Again
                  </button>
                  <button style={BTN_PRIMARY_STYLE} onClick={back}>
                    View All Simulations
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Digital Twin ─────────────────────────────────────────────────────────────

const CATEGORIES: Record<string, string[]> = {
  Languages: ["Python", "JavaScript", "TypeScript", "Java", "Go", "Rust", "C++"],
  "Data & Storage": ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch"],
  DevOps: ["Docker", "Kubernetes", "CI/CD", "AWS", "Azure", "Terraform"],
  "API & Debugging": ["REST API", "GraphQL", "Debugging", "Testing", "FastAPI"],
  "Soft Skills": ["Communication", "Leadership", "Collaboration", "Problem Solving"],
  Other: [],
};

interface SkillEntry {
  skill: string;
  level: number;
  evaluated: boolean;
  demo?: boolean;
}

interface EvidenceItem {
  skill: string;
  delta: number;
  source: string;
  note: string;
  at?: string;
  created_at?: string;
}

interface TwinData {
  skills: SkillEntry[];
  evidence: EvidenceItem[];
  note?: string;
}

interface TeamMember {
  id: number;
  name: string;
  employee_code?: string;
}

function assignToCategory(skills: SkillEntry[]): Record<string, SkillEntry[]> {
  const result: Record<string, SkillEntry[]> = {};
  const assigned = new Set<string>();

  for (const [cat, keywords] of Object.entries(CATEGORIES)) {
    if (cat === "Other") continue;
    result[cat] = skills.filter((s) => {
      const name = s.skill.toLowerCase();
      return keywords.some((kw) => name === kw.toLowerCase() || name.includes(kw.toLowerCase()));
    });
    result[cat].forEach((s) => assigned.add(s.skill));
  }

  result["Other"] = skills.filter((s) => !assigned.has(s.skill));

  // remove empty categories
  return Object.fromEntries(Object.entries(result).filter(([, v]) => v.length > 0));
}

function categoryIcon(cat: string): React.ReactNode {
  if (cat === "Languages") return <Code2 size={16} />;
  if (cat === "Data & Storage") return <Database size={16} />;
  if (cat === "DevOps") return <GitBranch size={16} />;
  if (cat === "API & Debugging") return <Globe size={16} />;
  if (cat === "Soft Skills") return <MessageSquare size={16} />;
  return <Cpu size={16} />;
}

export function Twin({ user }: { user: User }) {
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [twinTab, setTwinTab] = useState<'overview' | 'self-assessment' | 'analysis'>('overview');

  const isManager = user.role === "manager" || user.role === "hr";
  const twinPath = isManager && selectedUid ? `/twin/${selectedUid}` : "/twin/me";

  const { d: team } = useLoad<TeamMember[]>(isManager ? "/team" : "/health");
  const { d: twinData, e: twinErr } = useLoad<TwinData>(twinPath, selectedUid);

  const skills: SkillEntry[] = twinData?.skills ?? [];
  const evidence: EvidenceItem[] = twinData?.evidence ?? [];
  const sortedEvidence = [...evidence].sort((a, b) => {
    const ta = new Date(a.at ?? a.created_at ?? 0).getTime();
    const tb = new Date(b.at ?? b.created_at ?? 0).getTime();
    return tb - ta;
  });

  const gaps = skills.filter((s) => s.evaluated === true && s.level < 60);
  const categorised = assignToCategory(skills);

  const getLevel = (name: string) =>
    skills.find((s) => s.skill.toLowerCase() === name.toLowerCase())?.level ?? 0;

  const techSkills = skills.filter((s) => {
    const n = s.skill.toLowerCase();
    return !["communication", "leadership", "collaboration", "problem solving"].includes(n);
  });
  const avgTech = techSkills.length
    ? Math.round(techSkills.reduce((acc, s) => acc + s.level, 0) / techSkills.length)
    : 0;

  // Overall readiness percentage
  const allEvaluated = skills.filter((s) => s.evaluated);
  const overallReadiness = allEvaluated.length
    ? Math.round(allEvaluated.reduce((acc, s) => acc + s.level, 0) / allEvaluated.length)
    : 0;

  const radarData = [
    { skill: "Problem Solving", value: getLevel("Problem Solving") },
    { skill: "Technical Skills", value: avgTech },
    { skill: "Communication", value: getLevel("Communication") },
    { skill: "Adaptability", value: 50 },
    { skill: "Collaboration", value: getLevel("Collaboration") },
    { skill: "Learning", value: 50 },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Manager/HR dropdown */}
      {isManager && (
        <div style={{ ...CARD_SM_STYLE, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <Users size={16} style={{ color: "#27C7D9" }} />
          <span style={{ fontSize: "0.875rem", color: "#A8B5CA" }}>View twin for:</span>
          <select
            style={{ ...INPUT_STYLE, maxWidth: 280 }}
            value={selectedUid ?? ""}
            onChange={(e) => setSelectedUid(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">My Twin</option>
            {team?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {twinErr && (
        <p style={{ color: "#F43F5E", fontSize: "0.875rem" }}>{twinErr}</p>
      )}

      {/* Twin sub-tabs */}
      <div style={{ display: 'flex', gap: '0.35rem', borderBottom: '1px solid #263B5B', paddingBottom: '0' }}>
        {(['overview', 'self-assessment', 'analysis'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setTwinTab(tab)}
            style={{
              padding: '0.45rem 1rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              borderRadius: '7px 7px 0 0',
              background: twinTab === tab ? '#142440' : 'transparent',
              color: twinTab === tab ? '#F8FAFC' : '#A8B5CA',
              borderBottom: twinTab === tab ? '2px solid #4169F5' : '2px solid transparent',
              transition: 'all 0.15s',
              textTransform: 'capitalize',
            }}
          >
            {tab === 'overview' ? 'Overview' : tab === 'self-assessment' ? 'Self Assessment' : 'Twin Analysis'}
          </button>
        ))}
      </div>

      {twinTab === 'self-assessment' && (
        <TwinSelfAssessment onAnalysisComplete={() => setTwinTab('analysis')} />
      )}

      {twinTab === 'analysis' && (
        <TwinAnalysisReport onGoToAssessment={() => setTwinTab('self-assessment')} />
      )}

      {twinTab === 'overview' && (
      <>

      {/* Readiness header */}
      {skills.length > 0 && (
        <div style={{ ...CARD_STYLE, display: "flex", alignItems: "center", gap: "2rem", flexWrap: "wrap" }}>
          <div style={{ position: "relative", width: 100, height: 100, flexShrink: 0 }}>
            <svg width="100" height="100" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#263B5B" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="#27C7D9"
                strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 42}`}
                strokeDashoffset={`${2 * Math.PI * 42 * (1 - overallReadiness / 100)}`}
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
                style={{ transition: "stroke-dashoffset 0.7s ease" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "#F8FAFC", lineHeight: 1 }}>{overallReadiness}%</span>
            </div>
          </div>
          <div>
            <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#A8B5CA", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 4px" }}>
              Overall Readiness
            </p>
            <p style={{ fontSize: "1.5rem", fontWeight: 700, color: "#F8FAFC", margin: "0 0 4px" }}>
              {overallReadiness >= 75 ? "Strong" : overallReadiness >= 50 ? "Developing" : "Needs Work"}
            </p>
            <p style={{ fontSize: "0.875rem", color: "#A8B5CA", margin: 0 }}>
              {allEvaluated.length} of {skills.length} skills assessed
            </p>
          </div>
        </div>
      )}

      {/* Skill gaps */}
      {gaps.length > 0 && (
        <div
          style={{
            backgroundColor: "rgba(245,158,11,0.08)",
            border: "1px solid rgba(245,158,11,0.2)",
            borderRadius: 12,
            padding: "1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <AlertTriangle size={16} style={{ color: "#F59E0B" }} />
            <span style={{ fontWeight: 600, color: "#F59E0B", fontSize: "0.875rem" }}>
              Skill Gaps — Below 60% Threshold
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {gaps.map((s) => (
              <span
                key={s.skill}
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 500,
                  padding: "2px 8px",
                  borderRadius: 999,
                  backgroundColor: "rgba(245,158,11,0.15)",
                  color: "#F59E0B",
                  border: "1px solid rgba(245,158,11,0.3)",
                }}
              >
                {s.skill} · {s.level}%
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Two-column: skills + radar */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "1.5rem" }}>
        {/* Skills by category */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {Object.entries(categorised).map(([cat, catSkills]) => (
            <div key={cat} style={CARD_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid #263B5B" }}>
                <span style={{ color: "#27C7D9" }}>{categoryIcon(cat)}</span>
                <span style={{ fontWeight: 600, color: "#F8FAFC" }}>{cat}</span>
                <span
                  style={{
                    marginLeft: "auto",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    padding: "1px 8px",
                    borderRadius: 999,
                    backgroundColor: "rgba(39,199,217,0.1)",
                    color: "#27C7D9",
                    border: "1px solid rgba(39,199,217,0.2)",
                  }}
                >
                  {catSkills.length}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {catSkills.map((s) => {
                  const isHighEval = s.evaluated && s.level >= 60;
                  const isLowEval = s.evaluated && s.level < 60;
                  const evidenceCount = evidence.filter((e) => e.skill === s.skill).length;
                  return (
                    <div key={s.skill}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, gap: 8 }}>
                        <span style={{ fontWeight: 500, color: "#F8FAFC", fontSize: "0.875rem" }}>
                          {s.skill}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                          {s.evaluated && (
                            <span style={{ fontSize: "0.75rem", color: isLowEval ? "#F59E0B" : "#27C7D9" }}>
                              {s.level}%
                            </span>
                          )}
                          {s.demo ? (
                            <span style={{ fontSize: "0.65rem", padding: "1px 7px", borderRadius: 999, backgroundColor: "rgba(168,181,202,0.1)", color: "#A8B5CA", border: "1px solid rgba(168,181,202,0.2)" }}>Demo</span>
                          ) : !s.evaluated ? (
                            <span style={{ fontSize: "0.65rem", padding: "1px 7px", borderRadius: 999, backgroundColor: "rgba(168,181,202,0.1)", color: "#A8B5CA", border: "1px solid rgba(168,181,202,0.2)" }}>Not assessed</span>
                          ) : isHighEval ? (
                            <span style={{ fontSize: "0.65rem", padding: "1px 7px", borderRadius: 999, backgroundColor: "rgba(39,199,217,0.1)", color: "#27C7D9", border: "1px solid rgba(39,199,217,0.2)" }}>Assessed</span>
                          ) : (
                            <span style={{ fontSize: "0.65rem", padding: "1px 7px", borderRadius: 999, backgroundColor: "rgba(245,158,11,0.1)", color: "#F59E0B", border: "1px solid rgba(245,158,11,0.2)" }}>Needs work</span>
                          )}
                        </div>
                      </div>
                      <div style={{ background: "#263B5B", borderRadius: 4, height: 8 }}>
                        <div
                          style={{
                            height: 8,
                            borderRadius: 4,
                            width: `${s.level}%`,
                            background: isHighEval
                              ? "#27C7D9"
                              : isLowEval
                              ? "#F59E0B"
                              : "#263B5B",
                            transition: "width 0.7s ease",
                          }}
                        />
                      </div>
                      {evidenceCount > 0 && (
                        <p style={{ fontSize: "0.7rem", color: "#A8B5CA", marginTop: 3 }}>
                          {evidenceCount} evidence item{evidenceCount !== 1 ? "s" : ""}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {skills.length === 0 && !twinErr && (
            <div style={{ textAlign: "center", padding: "3rem", color: "#A8B5CA", fontSize: "0.875rem" }}>
              {isManager && !selectedUid
                ? "Select a team member to view their digital twin."
                : "No skill data available yet."}
            </div>
          )}
        </div>

        {/* Right: radar + evidence */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {/* Radar chart */}
          <div style={CARD_STYLE}>
            <h3 style={{ fontWeight: 600, color: "#F8FAFC", fontSize: "0.9rem", marginBottom: 12 }}>
              Competency Overview
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#263B5B" />
                <PolarAngleAxis
                  dataKey="skill"
                  tick={{ fill: "#A8B5CA", fontSize: 10 }}
                />
                <Radar
                  dataKey="value"
                  stroke="#27C7D9"
                  fill="#27C7D9"
                  fillOpacity={0.15}
                />
              </RadarChart>
            </ResponsiveContainer>
            <p style={{ fontSize: "0.75rem", color: "#A8B5CA", textAlign: "center", marginTop: 6 }}>
              Based on your Digital Twin data
            </p>
          </div>

          {/* Evidence timeline */}
          <div style={CARD_STYLE}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid #263B5B" }}>
              <Activity size={16} style={{ color: "#27C7D9" }} />
              <span style={{ fontWeight: 600, color: "#F8FAFC", fontSize: "0.875rem" }}>
                Evidence Timeline
              </span>
            </div>

            {sortedEvidence.length === 0 ? (
              <p style={{ color: "#A8B5CA", fontSize: "0.8rem" }}>
                Complete a simulation to generate evidence.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxHeight: 320, overflowY: "auto" }}>
                {sortedEvidence.map((ev, i) => {
                  const isSimSource = ev.source.toLowerCase().includes("sim");
                  const ts = ev.at ?? ev.created_at;
                  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        gap: 10,
                        paddingBottom: 10,
                        borderBottom: "1px solid rgba(38,59,91,0.5)",
                      }}
                    >
                      <div style={{ marginTop: 2 }}>
                        {isSimSource ? (
                          <Zap size={14} style={{ color: "#27C7D9" }} />
                        ) : (
                          <BookOpen size={14} style={{ color: "#7155E8" }} />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginBottom: 3 }}>
                          <span
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 600,
                              padding: "1px 7px",
                              borderRadius: 999,
                              backgroundColor: "rgba(39,199,217,0.1)",
                              color: "#27C7D9",
                              border: "1px solid rgba(39,199,217,0.2)",
                            }}
                          >
                            {ev.skill}
                          </span>
                          <span
                            style={{
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              color: ev.delta >= 0 ? "#22C55E" : "#F43F5E",
                            }}
                          >
                            {ev.delta >= 0 ? `+${ev.delta}` : `${ev.delta}`}
                          </span>
                          {ts && (
                            <span style={{ fontSize: "0.7rem", color: "#A8B5CA" }}>
                              {relativeTime(ts)}
                            </span>
                          )}
                        </div>
                        {ev.note && (
                          <p style={{ fontSize: "0.75rem", color: "#A8B5CA", lineHeight: 1.4, margin: 0 }}>{ev.note}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {twinData?.note && (
              <p style={{ fontSize: "0.75rem", color: "#A8B5CA", marginTop: 8 }}>{twinData.note}</p>
            )}
          </div>
        </div>
      </div>
      </>
      )}
    </motion.div>
  );
}

// ─── Skills Development ───────────────────────────────────────────────────────

interface TrainingModule {
  id: number;
  skill: string;
  title: string;
  description: string;
  kind: string;
}

interface RecommendationsData {
  gaps: string[];
  modules: TrainingModule[];
}

interface TrainingItem {
  id: number;
  title: string;
  skill: string;
  status: string;
}

function kindBadgeStyle(kind: string): React.CSSProperties {
  const k = (kind ?? "").toLowerCase();
  if (k === "video")
    return { backgroundColor: "rgba(39,199,217,0.1)", color: "#27C7D9", border: "1px solid rgba(39,199,217,0.2)" };
  if (k === "practice")
    return { backgroundColor: "rgba(113,85,232,0.1)", color: "#7155E8", border: "1px solid rgba(113,85,232,0.2)" };
  if (k === "quiz")
    return { backgroundColor: "rgba(65,105,245,0.1)", color: "#4169F5", border: "1px solid rgba(65,105,245,0.2)" };
  return { backgroundColor: "rgba(168,181,202,0.1)", color: "#A8B5CA", border: "1px solid rgba(168,181,202,0.2)" };
}

function statusDotColor(status: string): string {
  if (status === "done") return "#22C55E";
  if (status === "in_progress") return "#F59E0B";
  return "#A8B5CA";
}

export function Skills({ user }: { user: User }) {
  const [reload, setReload] = useState(0);
  const { d: rec } = useLoad<RecommendationsData>("/training/recommendations", reload);
  const { d: mine } = useLoad<TrainingItem[]>("/training/mine", reload);
  const { d: team } = useLoad<TeamMember[]>(user.role === "manager" ? "/team" : "/health");

  const [assignTarget, setAssignTarget] = useState<number>(0);
  const [assignLoading, setAssignLoading] = useState<Record<number, boolean>>({});

  const handleAssign = (moduleId: number) => {
    if (!assignTarget) return;
    setAssignLoading((prev) => ({ ...prev, [moduleId]: true }));
    api("/training/assign", { body: { user_id: assignTarget, module_id: moduleId } })
      .then(() => setReload((n) => n + 1))
      .catch(() => {/* silent fail */})
      .finally(() => setAssignLoading((prev) => ({ ...prev, [moduleId]: false })));
  };

  const handleStatusChange = (tid: number, status: string) => {
    api(`/training/${tid}?status=${status}`, { method: "PATCH" }).then(() =>
      setReload((n) => n + 1)
    );
  };

  // Compute completion percentage for the progress bar
  const completedCount = (mine ?? []).filter((t) => t.status === "done").length;
  const totalCount = (mine ?? []).length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.5rem" }}>
        {/* Left: Recommended modules */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <TrendingUp size={18} style={{ color: "#27C7D9" }} />
            <h2 style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F8FAFC", margin: 0 }}>
              Skill Gap Recommendations
            </h2>
          </div>

          {/* Gap chips */}
          {rec && rec.gaps.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {rec.gaps.map((gap) => (
                <span
                  key={gap}
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 500,
                    padding: "2px 10px",
                    borderRadius: 999,
                    backgroundColor: "rgba(245,158,11,0.1)",
                    color: "#F59E0B",
                    border: "1px solid rgba(245,158,11,0.25)",
                  }}
                >
                  {gap}
                </span>
              ))}
            </div>
          )}

          {!rec ? (
            <Skeleton rows={2} />
          ) : rec.modules.length === 0 ? (
            <div style={{ ...CARD_SM_STYLE, padding: "1.5rem", textAlign: "center" }}>
              <p style={{ color: "#A8B5CA", fontSize: "0.875rem", margin: 0 }}>
                No recommendations — your skills are up to date!
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {rec.modules.map((m) => (
                <div
                  key={m.id}
                  style={{ ...CARD_SM_STYLE, cursor: "default" }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 999,
                        backgroundColor: "rgba(65,105,245,0.1)",
                        color: "#4169F5",
                        border: "1px solid rgba(65,105,245,0.2)",
                      }}
                    >
                      {m.skill}
                    </span>
                    <span
                      style={{
                        ...kindBadgeStyle(m.kind),
                        fontSize: "0.65rem",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 999,
                        textTransform: "capitalize",
                      }}
                    >
                      {m.kind}
                    </span>
                  </div>
                  <p style={{ fontWeight: 700, color: "#F8FAFC", fontSize: "0.9rem", marginBottom: 4 }}>
                    {m.title}
                  </p>
                  <p
                    style={{
                      color: "#A8B5CA",
                      fontSize: "0.8rem",
                      marginBottom: 10,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {m.description}
                  </p>

                  {user.role === "manager" && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                      <select
                        style={{ ...INPUT_STYLE, flex: 1, minWidth: 140 }}
                        value={assignTarget}
                        onChange={(e) => setAssignTarget(Number(e.target.value))}
                      >
                        <option value={0}>Assign to…</option>
                        {team?.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                      <button
                        style={{ ...BTN_PRIMARY_STYLE, opacity: !assignTarget || assignLoading[m.id] ? 0.5 : 1 }}
                        disabled={!assignTarget || assignLoading[m.id]}
                        onClick={() => handleAssign(m.id)}
                      >
                        {assignLoading[m.id] ? (
                          <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
                        ) : null}
                        Assign
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: My Training */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <BookOpen size={18} style={{ color: "#27C7D9" }} />
            <h2 style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F8FAFC", margin: 0 }}>
              My Training
            </h2>
          </div>

          {/* Completion progress bar */}
          {mine && mine.length > 0 && (
            <div style={{ ...CARD_SM_STYLE }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: "0.8rem", color: "#A8B5CA" }}>Completion</span>
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#4169F5" }}>{completionPct}%</span>
              </div>
              <div style={{ background: "#263B5B", borderRadius: 4, height: 8 }}>
                <div
                  style={{
                    height: 8,
                    borderRadius: 4,
                    background: "#4169F5",
                    width: `${completionPct}%`,
                    transition: "width 0.7s ease",
                  }}
                />
              </div>
              <p style={{ fontSize: "0.75rem", color: "#A8B5CA", marginTop: 6 }}>
                {completedCount} of {totalCount} modules completed
              </p>
            </div>
          )}

          {!mine ? (
            <Skeleton rows={2} />
          ) : mine.length === 0 ? (
            <div style={{ ...CARD_SM_STYLE, padding: "1.5rem", textAlign: "center" }}>
              <p style={{ color: "#A8B5CA", fontSize: "0.875rem", margin: 0 }}>No training assigned yet.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {mine.map((t) => (
                <div key={t.id} style={CARD_SM_STYLE}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                    <span style={{ fontWeight: 700, color: "#F8FAFC", fontSize: "0.9rem", flex: 1 }}>
                      {t.title}
                    </span>
                    {/* Completion badge */}
                    {t.status === "done" && (
                      <CheckCircle size={16} style={{ color: "#22C55E", flexShrink: 0 }} />
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 600,
                        padding: "1px 7px",
                        borderRadius: 999,
                        backgroundColor: "rgba(39,199,217,0.1)",
                        color: "#27C7D9",
                        border: "1px solid rgba(39,199,217,0.2)",
                      }}
                    >
                      {t.skill}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: statusDotColor(t.status),
                          flexShrink: 0,
                          display: "inline-block",
                        }}
                      />
                    </div>
                    <select
                      style={{ ...INPUT_STYLE, maxWidth: 160, fontSize: "0.8rem" }}
                      value={t.status}
                      onChange={(e) => handleStatusChange(t.id, e.target.value)}
                    >
                      <option value="assigned">Assigned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "#A8B5CA", fontStyle: "italic", marginTop: 8, marginBottom: 0 }}>
                    Skill levels only update after passing a simulation.
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
