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

function difficultyBadge(difficulty: string): string {
  const d = (difficulty ?? "").toLowerCase();
  if (d === "easy" || d === "low") return "badge-success";
  if (d === "hard" || d === "high") return "badge-danger";
  return "badge-warning";
}

function severityBadge(severity: string): string {
  const s = (severity ?? "").toLowerCase();
  if (s === "critical") return "badge-danger";
  if (s === "high") return "badge-warning";
  return "badge-cy";
}

function colorLogLine(line: string): string {
  if (/ERROR|FAIL/i.test(line)) return "#F06472";
  if (/WARN/i.test(line)) return "#F5B942";
  if (/INFO/.test(line) || /^\d{4}-\d{2}-\d{2}/.test(line)) return "#32D583";
  return "#9BAABD";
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
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "rgba(240,100,114,0.12)",
                border: "1px solid rgba(240,100,114,0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Terminal size={20} style={{ color: "#F06472" }} />
            </div>
            <div>
              <h2 style={{ fontWeight: 700, fontSize: "1.25rem", color: "#F4F7FB" }}>
                Failure Simulator
              </h2>
              <p style={{ fontSize: "0.875rem", color: "#9BAABD" }}>
                Investigate workplace incidents, diagnose the root cause, and submit your fix.
              </p>
            </div>
          </div>
        </div>

        {list.length === 0 ? (
          <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>No scenarios available yet.</p>
        ) : (
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
            {list.map((s) => (
              <div key={s.id} className="card-sm card-hover" style={{ cursor: "pointer" }} onClick={() => startSim(s)}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                  <span style={{ fontWeight: 700, color: "#F4F7FB", fontSize: "0.9rem", lineHeight: 1.3 }}>
                    {s.title}
                  </span>
                  <span className={difficultyBadge(s.difficulty)} style={{ flexShrink: 0 }}>
                    {s.difficulty}
                  </span>
                </div>
                <p
                  style={{
                    color: "#9BAABD",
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
                  <p style={{ color: "#9BAABD", fontSize: "0.75rem", marginBottom: 8 }}>
                    {s.attempts} previous attempt{s.attempts !== 1 ? "s" : ""}
                  </p>
                )}
                <button className="btn" style={{ width: "100%", justifyContent: "center" }}>
                  Start Simulation
                </button>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    );
  }

  // ── Loading detail ────────────────────────────────────────────────────────
  if (detailLoading || !simDetail) {
    return (
      <div className="space-y-4">
        <button className="btn-ghost" onClick={back}>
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

  // ── Active simulation workspace ───────────────────────────────────────────
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <button className="btn-ghost" onClick={back}>
        <ArrowLeft size={16} /> Back to scenarios
      </button>

      <div
        className="grid gap-6"
        style={{ gridTemplateColumns: "3fr 2fr", alignItems: "start" }}
      >
        {/* LEFT: Incident briefing + logs + files */}
        <div className="space-y-4" style={{ minWidth: 0 }}>
          {/* Incident briefing */}
          <div className="card space-y-3">
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span className={severityBadge(simDetail.severity ?? simDetail.difficulty)}>
                {simDetail.severity ?? simDetail.difficulty}
              </span>
            </div>
            <h2 style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F4F7FB" }}>{simDetail.title}</h2>
            <p style={{ color: "#9BAABD", fontSize: "0.875rem", lineHeight: 1.6 }}>
              {simDetail.description ?? simDetail.incident ?? ""}
            </p>
          </div>

          {/* Terminal logs */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <Terminal size={15} style={{ color: "#32DCEB" }} />
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9BAABD", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Incident Logs
              </span>
            </div>
            {/* Terminal chrome bar */}
            <div
              style={{
                borderRadius: "8px 8px 0 0",
                background: "rgba(255,255,255,0.06)",
                padding: "6px 12px",
                display: "flex",
                alignItems: "center",
                gap: 6,
                borderTop: "1px solid #26384B",
                borderLeft: "1px solid #26384B",
                borderRight: "1px solid #26384B",
              }}
            >
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(240,100,114,0.7)", display: "inline-block" }} />
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(245,185,66,0.7)", display: "inline-block" }} />
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(50,213,131,0.7)", display: "inline-block" }} />
              <span style={{ marginLeft: 8, fontSize: "0.75rem", color: "#9BAABD", fontFamily: "monospace" }}>
                incident.log
              </span>
            </div>
            <div
              style={{
                background: "#0D1626",
                border: "1px solid #26384B",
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
                <span style={{ color: "#9BAABD" }}>No log entries.</span>
              )}
            </div>
          </div>

          {/* Files panel */}
          {files.length > 0 && (
            <div className="card" style={{ padding: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <FileCode size={15} style={{ color: "#32DCEB" }} />
                <span style={{ fontSize: "0.875rem", fontWeight: 500, color: "#9BAABD" }}>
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
                      border: "1px solid #26384B",
                      background: activeFileIdx === idx ? "rgba(50,220,235,0.1)" : "transparent",
                      color: activeFileIdx === idx ? "#32DCEB" : "#9BAABD",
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
                    background: "#0D1626",
                    border: "1px solid #26384B",
                    borderRadius: 8,
                    padding: "1rem",
                    fontFamily: "monospace",
                    fontSize: "0.8rem",
                    color: "#32D583",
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
        <div className="space-y-4" style={{ minWidth: 0 }}>
          <AnimatePresence mode="wait">
            {!attemptResult ? (
              <motion.div
                key="editor"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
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
                      color: "#9BAABD",
                      marginBottom: 6,
                    }}
                  >
                    <Code2 size={14} style={{ color: "#32DCEB" }} />
                    Your Fix
                  </label>
                  <textarea
                    value={fix}
                    onChange={(e) => setFix(e.target.value)}
                    placeholder="Paste your corrected code here…"
                    style={{
                      background: "#0D1626",
                      color: "#F4F7FB",
                      fontFamily: "monospace",
                      minHeight: 180,
                      border: "1px solid #26384B",
                      borderRadius: 8,
                      padding: "1rem",
                      width: "100%",
                      resize: "vertical",
                      fontSize: "0.8rem",
                      lineHeight: 1.6,
                      boxSizing: "border-box",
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
                      color: "#9BAABD",
                      marginBottom: 6,
                    }}
                  >
                    Explanation
                  </label>
                  <textarea
                    className="field"
                    rows={4}
                    style={{ minHeight: 100 }}
                    placeholder="Explain what was wrong and how you found it…"
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                  />
                </div>

                {/* Hints section */}
                <div
                  className="card-sm"
                  style={{ padding: "1rem" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                    <Lightbulb size={15} style={{ color: "#F5B942" }} />
                    <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "#F4F7FB" }}>Hints</span>
                    <span style={{ marginLeft: "auto", fontSize: "0.75rem", color: "#9BAABD" }}>
                      {hintsUsed}/{maxHints} used
                    </span>
                  </div>

                  <div className="space-y-2">
                    {/* Revealed hints */}
                    {hintsRevealed.map((hint, i) => (
                      <div
                        key={i}
                        style={{
                          background: "rgba(245,185,66,0.08)",
                          border: "1px solid rgba(245,185,66,0.2)",
                          borderRadius: 6,
                          padding: "10px 12px",
                        }}
                      >
                        <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#F5B942", marginBottom: 4 }}>
                          Hint {i + 1}
                        </div>
                        <p style={{ fontSize: "0.8rem", color: "#F5B942", lineHeight: 1.5 }}>{hint}</p>
                      </div>
                    ))}

                    {/* Unrevealed hint slots */}
                    {Array.from({ length: maxHints - hintsUsed }).map((_, i) => (
                      <div
                        key={`unrevealed-${i}`}
                        style={{
                          border: "1px solid #26384B",
                          borderRadius: 6,
                          padding: "8px 12px",
                          fontSize: "0.8rem",
                          color: "#9BAABD",
                        }}
                      >
                        Hint {hintsUsed + i + 1} — costs −5 pts
                      </div>
                    ))}
                  </div>

                  {hintsUsed < maxHints && (
                    <button
                      className="btn-ghost"
                      style={{ marginTop: 10, width: "100%", justifyContent: "center" }}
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
                  <p style={{ color: "#F06472", fontSize: "0.8rem" }}>{err}</p>
                )}

                <button
                  className="btn"
                  style={{ width: "100%", justifyContent: "center" }}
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
                className="space-y-4"
              >
                {/* Test checklist */}
                {tests.length > 0 && (
                  <div className="card-sm" style={{ padding: "1rem" }}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9BAABD", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                      Test Results
                    </p>
                    <div className="space-y-2">
                      {tests.map((t, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.875rem" }}>
                          {t.passed ? (
                            <CheckCircle size={15} style={{ color: "#32D583", flexShrink: 0 }} />
                          ) : (
                            <XCircle size={15} style={{ color: "#F06472", flexShrink: 0 }} />
                          )}
                          <span style={{ color: t.passed ? "#F4F7FB" : "#9BAABD" }}>
                            {t.description ?? t.name ?? `Test ${i + 1}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Score bars */}
                {(scoreEntries.length > 0 || attemptResult.overall_score !== undefined) && (
                  <div className="card-sm" style={{ padding: "1rem" }}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9BAABD", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                      Scores
                    </p>
                    {attemptResult.overall_score !== undefined && (
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                          <span style={{ fontSize: "0.875rem", color: "#F4F7FB", fontWeight: 500 }}>Overall</span>
                          <span style={{ fontSize: "0.875rem", color: "#32DCEB", fontWeight: 600 }}>
                            {attemptResult.overall_score}%
                          </span>
                        </div>
                        <div style={{ background: "#26384B", borderRadius: 4, height: 8 }}>
                          <div
                            style={{
                              height: 8,
                              borderRadius: 4,
                              background: "linear-gradient(90deg, #32DCEB, #39CDBB)",
                              width: `${attemptResult.overall_score}%`,
                              boxShadow: "0 0 8px rgba(50,220,235,0.3)",
                              transition: "width 0.7s ease",
                            }}
                          />
                        </div>
                      </div>
                    )}
                    {scoreEntries.slice(0, 6).map(([k, v]) => (
                      <div key={k} style={{ marginBottom: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                          <span style={{ fontSize: "0.75rem", color: "#9BAABD", textTransform: "capitalize" }}>
                            {k.replace(/_/g, " ")}
                          </span>
                          <span style={{ fontSize: "0.75rem", color: "#F4F7FB" }}>{v}%</span>
                        </div>
                        <div style={{ background: "#26384B", borderRadius: 4, height: 6 }}>
                          <div
                            style={{
                              height: 6,
                              borderRadius: 4,
                              background: "linear-gradient(90deg, #32DCEB, #39CDBB)",
                              width: `${v}%`,
                              boxShadow: "0 0 8px rgba(50,220,235,0.3)",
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
                  <div className="card-sm" style={{ padding: "1rem" }}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#32D583", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                      What you did well
                    </p>
                    <div className="space-y-2">
                      {strengths.map((s, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.875rem" }}>
                          <CheckCircle size={14} style={{ color: "#32D583", flexShrink: 0, marginTop: 2 }} />
                          <span style={{ color: "#F4F7FB" }}>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* What to improve */}
                {improvements.length > 0 && (
                  <div className="card-sm" style={{ padding: "1rem" }}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#F5B942", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                      What to improve
                    </p>
                    <div className="space-y-2">
                      {improvements.map((s, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.875rem" }}>
                          <AlertTriangle size={14} style={{ color: "#F5B942", flexShrink: 0, marginTop: 2 }} />
                          <span style={{ color: "#F4F7FB" }}>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Digital Twin badge */}
                {attemptResult.twin_updated === true && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="badge-cy">
                      <Zap size={12} style={{ marginRight: 4, display: "inline" }} />
                      Digital Twin Updated
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn-ghost" onClick={() => setAttemptResult(null)}>
                    Try Again
                  </button>
                  <button className="btn" onClick={back}>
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

  const radarData = [
    { skill: "Problem Solving", value: getLevel("Problem Solving") },
    { skill: "Technical Skills", value: avgTech },
    { skill: "Communication", value: getLevel("Communication") },
    { skill: "Adaptability", value: 50 },
    { skill: "Collaboration", value: getLevel("Collaboration") },
    { skill: "Learning", value: 50 },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Manager/HR dropdown */}
      {isManager && (
        <div className="card-sm" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <Users size={16} style={{ color: "#32DCEB" }} />
          <span style={{ fontSize: "0.875rem", color: "#9BAABD" }}>View twin for:</span>
          <select
            className="field"
            style={{ maxWidth: 280 }}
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
        <p style={{ color: "#F06472", fontSize: "0.875rem" }}>{twinErr}</p>
      )}

      {/* Skill gaps */}
      {gaps.length > 0 && (
        <div
          style={{
            background: "rgba(245,185,66,0.08)",
            border: "1px solid rgba(245,185,66,0.2)",
            borderRadius: 8,
            padding: "1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <AlertTriangle size={16} style={{ color: "#F5B942" }} />
            <span style={{ fontWeight: 600, color: "#F5B942", fontSize: "0.875rem" }}>
              Skill Gaps Identified
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {gaps.map((s) => (
              <span key={s.skill} className="badge-warning">{s.skill}</span>
            ))}
          </div>
        </div>
      )}

      {/* Two-column: skills + radar */}
      <div className="grid gap-6" style={{ gridTemplateColumns: "1fr 340px" }}>
        {/* Skills by category */}
        <div className="space-y-5">
          {Object.entries(categorised).map(([cat, catSkills]) => (
            <div key={cat} className="card" style={{ padding: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid #26384B" }}>
                <span style={{ color: "#32DCEB" }}>{categoryIcon(cat)}</span>
                <span style={{ fontWeight: 600, color: "#F4F7FB" }}>{cat}</span>
                <span className="badge-slate" style={{ marginLeft: "auto" }}>{catSkills.length}</span>
              </div>
              <div className="space-y-4">
                {catSkills.map((s) => {
                  const isHighEval = s.evaluated && s.level >= 60;
                  const isLowEval = s.evaluated && s.level < 60;
                  const evidenceCount = evidence.filter((e) => e.skill === s.skill).length;
                  return (
                    <div key={s.skill}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, gap: 8 }}>
                        <span style={{ fontWeight: 500, color: "#F4F7FB", fontSize: "0.875rem" }}>
                          {s.skill}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                          {s.evaluated && (
                            <span style={{ fontSize: "0.75rem", color: isLowEval ? "#F5B942" : "#32DCEB" }}>
                              {s.level}%
                            </span>
                          )}
                          {s.demo ? (
                            <span className="badge-slate">Demo</span>
                          ) : !s.evaluated ? (
                            <span className="badge-slate">Not assessed</span>
                          ) : isHighEval ? (
                            <span className="badge-cy">Assessed</span>
                          ) : (
                            <span className="badge-warning">Needs work</span>
                          )}
                        </div>
                      </div>
                      <div style={{ background: "#26384B", borderRadius: 4, height: 8 }}>
                        <div
                          style={{
                            height: 8,
                            borderRadius: 4,
                            width: `${s.level}%`,
                            background: isHighEval
                              ? "linear-gradient(90deg, #32DCEB, #39CDBB)"
                              : isLowEval
                              ? "#F5B942"
                              : "#26384B",
                            transition: "width 0.7s ease",
                          }}
                        />
                      </div>
                      {evidenceCount > 0 && (
                        <p style={{ fontSize: "0.7rem", color: "#9BAABD", marginTop: 3 }}>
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
            <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>
              {isManager && !selectedUid
                ? "Select a team member to view their digital twin."
                : "No skill data available yet."}
            </p>
          )}
        </div>

        {/* Right: radar + evidence */}
        <div className="space-y-5">
          {/* Radar chart */}
          <div className="card" style={{ padding: "1.25rem" }}>
            <h3 style={{ fontWeight: 600, color: "#F4F7FB", fontSize: "0.9rem", marginBottom: 12 }}>
              Competency Overview
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#26384B" />
                <PolarAngleAxis
                  dataKey="skill"
                  tick={{ fill: "#9BAABD", fontSize: 10 }}
                />
                <Radar
                  dataKey="value"
                  stroke="#32DCEB"
                  fill="#32DCEB"
                  fillOpacity={0.15}
                />
              </RadarChart>
            </ResponsiveContainer>
            <p style={{ fontSize: "0.75rem", color: "#9BAABD", textAlign: "center", marginTop: 6 }}>
              Based on your Digital Twin data
            </p>
          </div>

          {/* Evidence timeline */}
          <div className="card" style={{ padding: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid #26384B" }}>
              <Activity size={16} style={{ color: "#32DCEB" }} />
              <span style={{ fontWeight: 600, color: "#F4F7FB", fontSize: "0.875rem" }}>
                Evidence Timeline
              </span>
            </div>

            {sortedEvidence.length === 0 ? (
              <p style={{ color: "#9BAABD", fontSize: "0.8rem" }}>
                Complete a simulation to generate evidence.
              </p>
            ) : (
              <div className="space-y-3" style={{ maxHeight: 320, overflowY: "auto" }}>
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
                        borderBottom: "1px solid rgba(38,56,75,0.5)",
                      }}
                    >
                      <div style={{ marginTop: 2 }}>
                        {isSimSource ? (
                          <Zap size={14} style={{ color: "#32DCEB" }} />
                        ) : (
                          <BookOpen size={14} style={{ color: "#39CDBB" }} />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginBottom: 3 }}>
                          <span className="badge-cy" style={{ fontSize: "0.7rem" }}>{ev.skill}</span>
                          <span
                            style={{
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              color: ev.delta >= 0 ? "#32D583" : "#F06472",
                            }}
                          >
                            {ev.delta >= 0 ? `+${ev.delta}` : `${ev.delta}`}
                          </span>
                          {ts && (
                            <span style={{ fontSize: "0.7rem", color: "#9BAABD" }}>
                              {relativeTime(ts)}
                            </span>
                          )}
                        </div>
                        {ev.note && (
                          <p style={{ fontSize: "0.75rem", color: "#9BAABD", lineHeight: 1.4 }}>{ev.note}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {twinData?.note && (
              <p style={{ fontSize: "0.75rem", color: "#9BAABD", marginTop: 8 }}>{twinData.note}</p>
            )}
          </div>
        </div>
      </div>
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

function kindBadge(kind: string): string {
  const k = (kind ?? "").toLowerCase();
  if (k === "video") return "badge-cy";
  if (k === "practice") return "badge-teal";
  if (k === "quiz") return "badge-electric";
  return "badge-slate";
}

function statusColor(status: string): string {
  if (status === "done") return "rgba(50,213,131,1)";
  if (status === "in_progress") return "rgba(245,185,66,1)";
  return "#9BAABD";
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

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="grid gap-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        {/* Left: Recommended modules */}
        <div className="space-y-4">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <TrendingUp size={18} style={{ color: "#32DCEB" }} />
            <h2 style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F4F7FB" }}>
              Skill Gap Recommendations
            </h2>
          </div>

          {/* Gap chips */}
          {rec && rec.gaps.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
              {rec.gaps.map((gap) => (
                <span
                  key={gap}
                  className="chip"
                  style={{
                    background: "rgba(245,185,66,0.1)",
                    color: "#F5B942",
                    border: "1px solid rgba(245,185,66,0.25)",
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
            <div className="card-sm" style={{ padding: "1.5rem", textAlign: "center" }}>
              <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>
                No recommendations — your skills are up to date!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {rec.modules.map((m) => (
                <div key={m.id} className="card-sm card-hover" style={{ padding: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                    <span className="tag">{m.skill}</span>
                    <span className={kindBadge(m.kind)}>{m.kind}</span>
                  </div>
                  <p style={{ fontWeight: 700, color: "#F4F7FB", fontSize: "0.9rem", marginBottom: 4 }}>
                    {m.title}
                  </p>
                  <p
                    style={{
                      color: "#9BAABD",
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
                        className="field"
                        style={{ flex: 1, minWidth: 140 }}
                        value={assignTarget}
                        onChange={(e) => setAssignTarget(Number(e.target.value))}
                      >
                        <option value={0}>Assign to…</option>
                        {team?.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                      <button
                        className="btn"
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
        <div className="space-y-4">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <BookOpen size={18} style={{ color: "#32DCEB" }} />
            <h2 style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F4F7FB" }}>
              My Training
            </h2>
          </div>

          {!mine ? (
            <Skeleton rows={2} />
          ) : mine.length === 0 ? (
            <div className="card-sm" style={{ padding: "1.5rem", textAlign: "center" }}>
              <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>No training assigned yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {mine.map((t) => (
                <div key={t.id} className="card-sm" style={{ padding: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                    <span style={{ fontWeight: 700, color: "#F4F7FB", fontSize: "0.9rem", flex: 1 }}>
                      {t.title}
                    </span>
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: statusColor(t.status),
                        flexShrink: 0,
                        marginTop: 6,
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="badge-cy" style={{ fontSize: "0.7rem" }}>{t.skill}</span>
                    <select
                      className="field"
                      style={{ maxWidth: 160, fontSize: "0.8rem" }}
                      value={t.status}
                      onChange={(e) => handleStatusChange(t.id, e.target.value)}
                    >
                      <option value="assigned">Assigned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "#9BAABD", fontStyle: "italic", marginTop: 8 }}>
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
