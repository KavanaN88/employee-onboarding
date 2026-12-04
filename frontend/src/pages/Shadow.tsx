import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Eye, Loader2, Bot, Lightbulb, CheckCircle, XCircle,
  FlaskConical, ChevronDown, ChevronRight, Play, Send, Sparkles,
} from "lucide-react";
import { api } from "../api";
import { ShadowDashboard } from "./shadow/ShadowDashboard";
import { SimulationWorkspace } from "./shadow/SimulationWorkspace";
import { SimulationReport } from "./shadow/SimulationReport";
import { AdminShadow } from "./shadow/AdminShadow";
import { ShadowOnboarding } from "./shadow/ShadowOnboarding";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Challenge {
  id: number;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  description: string;
  instructions: string;
  starter_code: string;
  hints: string[];
  tests: Array<{ description: string; check: string; value: string }>;
  simulation_id: number;
}

interface SandboxResult {
  stdout: string;
  stderr: string;
  exit_code: number;
  timed_out?: boolean;
}

interface TestResult {
  description: string;
  passed: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function difficultyBadge(d: Challenge["difficulty"]) {
  if (d === "easy") {
    return (
      <span style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "0.125rem 0.5rem",
        borderRadius: "999px",
        fontSize: "0.7rem",
        fontWeight: 600,
        backgroundColor: "rgba(34,197,94,0.15)",
        color: "#22C55E",
        border: "1px solid rgba(34,197,94,0.3)",
        textTransform: "capitalize",
      }}>
        {d}
      </span>
    );
  }
  if (d === "medium") {
    return (
      <span style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "0.125rem 0.5rem",
        borderRadius: "999px",
        fontSize: "0.7rem",
        fontWeight: 600,
        backgroundColor: "rgba(245,158,11,0.15)",
        color: "#F59E0B",
        border: "1px solid rgba(245,158,11,0.3)",
        textTransform: "capitalize",
      }}>
        {d}
      </span>
    );
  }
  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "0.125rem 0.5rem",
      borderRadius: "999px",
      fontSize: "0.7rem",
      fontWeight: 600,
      backgroundColor: "rgba(244,63,94,0.15)",
      color: "#F43F5E",
      border: "1px solid rgba(244,63,94,0.3)",
      textTransform: "capitalize",
    }}>
      {d}
    </span>
  );
}

function detectFilename(code: string): string {
  if (/^\s*(def |import |print\()/m.test(code)) return "solution.py";
  if (/^\s*(function |const |let |var |require\()/m.test(code)) return "solution.js";
  if (/^\s*(public class|import java)/m.test(code)) return "Solution.java";
  if (/^\s*(#include|int main)/m.test(code)) return "solution.cpp";
  return "solution.py";
}

function evaluateTests(
  tests: Challenge["tests"],
  stdout: string,
  code: string,
): TestResult[] {
  return tests.map((t) => {
    let passed = false;
    if (t.check === "output_contains") {
      passed = stdout.includes(t.value);
    } else if (t.check === "output_not_contains") {
      passed = !stdout.includes(t.value);
    } else if (t.check === "code_contains") {
      passed = code.includes(t.value);
    }
    return { description: t.description, passed };
  });
}

// ─── Animated score ───────────────────────────────────────────────────────────

function AnimatedScore({ score }: { score: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    setDisplay(0);
    let frame = 0;
    const total = 60;
    const id = setInterval(() => {
      frame++;
      setDisplay(Math.round((score * frame) / total));
      if (frame >= total) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [score]);

  const color = score >= 80 ? "#22C55E" : score >= 60 ? "#F59E0B" : "#F43F5E";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0.75rem 0" }}>
      <div style={{ fontSize: "3rem", fontWeight: 700, color, lineHeight: 1.1 }}>
        {display}
      </div>
      <div style={{ color: "#A8B5CA", fontSize: "0.85rem" }}>/ 100</div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

interface ShadowProps {
  user?: { id: number; name: string; role: string };
}

type ShadowTab = 'challenges' | 'my-simulations' | 'workspace' | 'report' | 'admin' | 'onboarding';

export function Shadow({ user: _user }: ShadowProps) {
  // Shadow Mode tab navigation
  const [activeTab, setActiveTab] = useState<ShadowTab>(
    _user?.role === 'hr' ? 'admin' : 'my-simulations'
  );
  const [activeAssignmentId, setActiveAssignmentId] = useState<number | null>(null);

  // Challenge list
  const [challenges, setChallenges] = useState<Challenge[] | null>(null);
  const [loadErr, setLoadErr] = useState("");

  // Selected challenge
  const [selected, setSelected] = useState<Challenge | null>(null);

  // Editor
  const [code, setCode] = useState("");
  const [showStarter, setShowStarter] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sandbox output
  const [output, setOutput] = useState<SandboxResult | null>(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const terminalBottomRef = useRef<HTMLDivElement>(null);

  // Test results + score
  const [testResults, setTestResults] = useState<TestResult[] | null>(null);
  const [score, setScore] = useState<number | null>(null);

  // Hints
  const [revealedHints, setRevealedHints] = useState<Set<number>>(new Set());

  // AI
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // Fetch challenges on mount
  useEffect(() => {
    api<Challenge[]>("/shadow/challenges")
      .then(setChallenges)
      .catch((err: Error) => setLoadErr(err.message));
  }, []);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalBottomRef.current) {
      terminalBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [output]);

  // Tab key handling cursor restore
  const pendingCursor = useRef<number | null>(null);
  useEffect(() => {
    if (pendingCursor.current !== null && textareaRef.current) {
      const pos = pendingCursor.current;
      pendingCursor.current = null;
      textareaRef.current.selectionStart = pos;
      textareaRef.current.selectionEnd = pos;
    }
  }, [code]);

  const selectChallenge = (c: Challenge) => {
    setSelected(c);
    setCode(c.starter_code);
    setOutput(null);
    setTestResults(null);
    setScore(null);
    setRevealedHints(new Set());
    setShowStarter(false);
    setAiQuestion("");
    setAiAnswer("");
  };

  // Run code
  const runCode = async (): Promise<SandboxResult | null> => {
    setRunning(true);
    try {
      const res = await api<SandboxResult>("/sandbox/run", { body: { code } });
      setOutput(res);
      return res;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Run failed";
      setOutput({ stdout: "", stderr: msg, exit_code: 1 });
      return null;
    } finally {
      setRunning(false);
    }
  };

  // Submit
  const submit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await runCode();
      const stdout = res?.stdout ?? "";
      const results = evaluateTests(selected.tests, stdout, code);
      setTestResults(results);

      const passed = results.filter((r) => r.passed).length;
      const total = results.length;
      const hintPenalty = revealedHints.size * 5;
      const raw = total > 0 ? Math.round((passed / total) * 100) : 0;
      const finalScore = Math.max(0, raw - hintPenalty);
      setScore(finalScore);

      if (selected.simulation_id) {
        await api(`/simulations/${selected.simulation_id}/attempt`, {
          body: {
            fix: code,
            explanation: `Shadow challenge: ${selected.title}`,
            hints_used: revealedHints.size,
          },
        }).catch(() => null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Ask AI
  const askAI = async () => {
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    setAiAnswer("");
    try {
      const res = await api<{ answer?: string; response?: string; message?: string }>(
        "/assistant/ask",
        {
          body: {
            question: selected
              ? `${aiQuestion} (Context: ${selected.title})`
              : aiQuestion,
          },
        },
      );
      setAiAnswer(res.answer ?? res.response ?? res.message ?? "No response.");
    } catch (err: unknown) {
      setAiAnswer(err instanceof Error ? err.message : "Failed to reach assistant.");
    } finally {
      setAiLoading(false);
    }
  };

  const filename = selected ? detectFilename(selected.starter_code) : "solution.py";
  const lineCount = code.split("\n").length;

  // ── Render ────────────────────────────────────────────────────────────────

  // Shadow Mode tab definitions
  type TabDef = { key: ShadowTab; label: string; show: boolean };
  const shadowTabs: TabDef[] = [
    { key: 'my-simulations', label: '🎯 My Simulations', show: true },
    { key: 'onboarding', label: '✨ AI Onboarding', show: true },
    { key: 'workspace', label: '💻 Workspace', show: activeAssignmentId !== null },
    { key: 'report', label: '📄 Report', show: activeAssignmentId !== null },
    { key: 'challenges', label: '⚡ Legacy Challenges', show: true },
    { key: 'admin', label: '⚙️ Admin', show: _user?.role === 'hr' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)', overflow: 'hidden' }}>
      {/* Tab bar */}
      <div style={{
        display: 'flex', gap: '0.25rem', padding: '0.5rem 1rem 0',
        backgroundColor: '#0A1429', borderBottom: '1px solid #263B5B',
        flexShrink: 0, flexWrap: 'wrap',
      }}>
        {shadowTabs.filter(t => t.show).map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={{
              padding: '0.45rem 0.9rem', fontSize: '0.82rem', fontWeight: 600,
              cursor: 'pointer', border: 'none', borderRadius: '7px 7px 0 0',
              backgroundColor: activeTab === t.key ? '#142440' : 'transparent',
              color: activeTab === t.key ? '#F8FAFC' : '#A8B5CA',
              borderBottom: activeTab === t.key ? '2px solid #4169F5' : '2px solid transparent',
              transition: 'all 0.15s',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'my-simulations' && _user && (
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <ShadowDashboard
            user={_user}
            onStartWorkspace={(id) => { setActiveAssignmentId(id); setActiveTab('workspace'); }}
            onViewReport={(id) => { setActiveAssignmentId(id); setActiveTab('report'); }}
          />
        </div>
      )}

      {activeTab === 'workspace' && activeAssignmentId !== null && _user && (
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <SimulationWorkspace assignmentId={activeAssignmentId} user={_user} />
        </div>
      )}

      {activeTab === 'report' && activeAssignmentId !== null && _user && (
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <SimulationReport
            assignmentId={activeAssignmentId}
            user={_user}
            onBack={() => setActiveTab('my-simulations')}
          />
        </div>
      )}

      {activeTab === 'admin' && _user?.role === 'hr' && (
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <AdminShadow user={_user} />
        </div>
      )}

      {activeTab === 'onboarding' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <ShadowOnboarding />
        </div>
      )}

      {activeTab === 'challenges' && (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex gap-0"
      style={{ height: "calc(100vh - 128px)", overflow: "hidden" }}
    >
      {/* ── LEFT PANEL ───────────────────────────────────────────────────── */}
      <aside
        style={{
          width: "25%",
          minWidth: "16rem",
          background: "#0B1530",
          borderRight: "1px solid #263B5B",
          padding: "1rem",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
            <Eye size={18} style={{ color: "#27C7D9" }} />
            <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F8FAFC" }}>
              Project Shadow
            </span>
          </div>
          <p style={{ fontSize: "0.75rem", color: "#A8B5CA", margin: 0, textTransform: "uppercase", letterSpacing: "0.06em" }}>
            Virtual workplace challenges
          </p>
        </div>

        {/* Error */}
        {loadErr && (
          <div style={{
            backgroundColor: "rgba(244,63,94,0.1)",
            border: "1px solid rgba(244,63,94,0.3)",
            borderRadius: "8px",
            padding: "0.6rem 0.75rem",
            fontSize: "0.75rem",
            color: "#F43F5E",
          }}>
            {loadErr}
          </div>
        )}

        {/* Skeleton */}
        {!challenges && !loadErr && (
          <>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="animate-pulse"
                style={{
                  background: "#142440",
                  border: "1px solid #263B5B",
                  borderRadius: "12px",
                  padding: "0.75rem",
                  height: "80px",
                }}
              />
            ))}
          </>
        )}

        {/* Challenge cards */}
        {challenges?.map((c) => (
          <div
            key={c.id}
            onClick={() => selectChallenge(c)}
            style={{
              background: selected?.id === c.id ? "rgba(65,105,245,0.12)" : "#142440",
              border: selected?.id === c.id
                ? "1px solid rgba(65,105,245,0.5)"
                : "1px solid #263B5B",
              borderRadius: "12px",
              padding: "0.85rem 1rem",
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "0.4rem",
                gap: "0.5rem",
              }}
            >
              <span
                style={{
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  color: "#F8FAFC",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  flex: 1,
                }}
              >
                {c.title}
              </span>
              {difficultyBadge(c.difficulty)}
            </div>
            <p
              style={{
                fontSize: "0.75rem",
                color: "#A8B5CA",
                margin: 0,
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              } as React.CSSProperties}
            >
              {c.description}
            </p>

            {/* Progress indicator for selected/active challenge */}
            {selected?.id === c.id && testResults && (
              <div style={{ marginTop: "0.6rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                  <span style={{ fontSize: "0.68rem", color: "#A8B5CA" }}>Progress</span>
                  <span style={{ fontSize: "0.68rem", color: "#27C7D9" }}>
                    {testResults.filter(r => r.passed).length}/{testResults.length} tests
                  </span>
                </div>
                <div style={{ background: "#0B1530", borderRadius: "999px", height: "4px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    borderRadius: "999px",
                    background: "#27C7D9",
                    width: `${testResults.length > 0 ? (testResults.filter(r => r.passed).length / testResults.length) * 100 : 0}%`,
                    transition: "width 0.4s",
                  }} />
                </div>
              </div>
            )}

            {/* Completed indicator */}
            {selected?.id === c.id && score !== null && score >= 100 && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", marginTop: "0.5rem" }}>
                <CheckCircle size={13} style={{ color: "#22C55E" }} />
                <span style={{ fontSize: "0.72rem", color: "#22C55E", fontWeight: 600 }}>Completed</span>
              </div>
            )}
          </div>
        ))}

        {challenges?.length === 0 && (
          <div style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            padding: "2rem",
            color: "#A8B5CA",
            textAlign: "center",
          }}>
            <Eye size={28} style={{ color: "#263B5B" }} />
            <p style={{ fontSize: "0.8rem", margin: 0 }}>No challenges available.</p>
          </div>
        )}
      </aside>

      {/* ── CENTER PANEL ─────────────────────────────────────────────────── */}
      <div
        style={{
          width: "50%",
          background: "#0D1933",
          borderRight: "1px solid #263B5B",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* File tab bar */}
        <div
          style={{
            height: "40px",
            background: "#0B1530",
            borderBottom: "1px solid #263B5B",
            display: "flex",
            alignItems: "center",
            padding: "0 1rem",
            gap: "0.5rem",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              backgroundColor: "rgba(39,199,217,0.1)",
              color: "#27C7D9",
              padding: "0.25rem 0.75rem",
              borderRadius: "4px 4px 0 0",
              fontSize: "0.8rem",
              border: "1px solid rgba(39,199,217,0.25)",
              borderBottom: "none",
            }}
          >
            {filename}
          </span>
        </div>

        {/* Editor area */}
        <div
          style={{
            display: "flex",
            flex: 1,
            minHeight: 0,
            overflow: "hidden",
            flexDirection: "column",
          }}
        >
          {selected ? (
            <div
              style={{
                display: "flex",
                flex: 1,
                minHeight: 0,
                background: "#0D1933",
              }}
            >
              {/* Line numbers */}
              <div
                style={{
                  background: "#0B1530",
                  color: "#A8B5CA",
                  fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
                  fontSize: "0.8rem",
                  lineHeight: "1.6",
                  padding: "1rem 0.75rem",
                  textAlign: "right",
                  minWidth: "40px",
                  userSelect: "none",
                  borderRight: "1px solid #263B5B",
                  overflowY: "hidden",
                }}
              >
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>

              {/* Textarea */}
              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Tab") {
                    e.preventDefault();
                    const start = e.currentTarget.selectionStart;
                    const end = e.currentTarget.selectionEnd;
                    const next =
                      code.substring(0, start) + "    " + code.substring(end);
                    pendingCursor.current = start + 4;
                    setCode(next);
                  }
                }}
                spellCheck={false}
                style={{
                  flex: 1,
                  background: "transparent",
                  color: "#22C55E",
                  fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
                  fontSize: "0.8rem",
                  lineHeight: "1.6",
                  padding: "1rem",
                  resize: "none",
                  border: "none",
                  outline: "none",
                  overflowY: "auto",
                }}
              />
            </div>
          ) : (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.75rem",
                color: "#A8B5CA",
              }}
            >
              <Eye size={36} style={{ color: "#263B5B" }} />
              <p style={{ fontSize: "0.9rem", margin: 0 }}>
                Select a challenge from the left to begin
              </p>
            </div>
          )}

          {/* Action bar */}
          <div
            style={{
              height: "48px",
              background: "#0B1530",
              borderTop: "1px solid #263B5B",
              padding: "0.5rem 1rem",
              display: "flex",
              gap: "0.75rem",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <button
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.3rem 0.9rem",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 600,
                cursor: running || !selected ? "not-allowed" : "pointer",
                opacity: running || !selected ? 0.5 : 1,
                background: "#4169F5",
                color: "#F8FAFC",
                border: "none",
                transition: "all 0.2s",
              }}
              disabled={running || !selected}
              onClick={runCode}
            >
              {running ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Play size={13} />
              )}
              Run
            </button>
            <button
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.3rem 0.9rem",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 600,
                cursor: submitting || !selected ? "not-allowed" : "pointer",
                opacity: submitting || !selected ? 0.5 : 1,
                background: "transparent",
                color: "#F8FAFC",
                border: "1px solid #263B5B",
                transition: "all 0.2s",
              }}
              disabled={submitting || !selected}
              onClick={submit}
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              Submit
            </button>
            <button
              style={{
                marginLeft: "auto",
                fontSize: "0.75rem",
                color: "#A8B5CA",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
              onClick={() => setOutput(null)}
            >
              Clear
            </button>
          </div>

          {/* Terminal */}
          <div
            style={{
              background: "#0B1530",
              borderTop: "2px solid #263B5B",
              fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
              fontSize: "0.8rem",
              padding: "1rem",
              overflowY: "auto",
              maxHeight: "220px",
              minHeight: "160px",
              flexShrink: 0,
            }}
          >
            {/* Terminal header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "0.5rem",
              }}
            >
              <span style={{ fontSize: "0.7rem", color: "#A8B5CA", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>Terminal</span>
              <button
                style={{
                  fontSize: "0.72rem",
                  color: "#A8B5CA",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
                onClick={() => setOutput(null)}
              >
                clear
              </button>
            </div>

            {/* Output */}
            {!output && (
              <span style={{ color: "#A8B5CA", fontStyle: "italic" }}>
                Run your code to see output here
              </span>
            )}
            {output?.timed_out && (
              <div style={{ color: "#F59E0B" }}>⏱ Execution timed out</div>
            )}
            {output?.stdout && (
              <pre style={{ color: "#22C55E", whiteSpace: "pre-wrap", margin: 0 }}>
                {output.stdout}
              </pre>
            )}
            {output?.stderr && (
              <pre style={{ color: "#F43F5E", whiteSpace: "pre-wrap", margin: 0 }}>
                {output.stderr}
              </pre>
            )}
            <div ref={terminalBottomRef} />
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL ──────────────────────────────────────────────────── */}
      <aside
        style={{
          width: "25%",
          background: "#0D1933",
          padding: "1rem",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
        }}
      >
        {!selected ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "#A8B5CA",
              gap: "0.5rem",
              textAlign: "center",
            }}
          >
            <Eye size={32} style={{ color: "#263B5B" }} />
            <p style={{ fontSize: "0.85rem", margin: 0 }}>
              Challenge details will appear here
            </p>
          </div>
        ) : (
          <>
            {/* Task instructions */}
            <section>
              <div style={{
                background: "#142440",
                border: "1px solid #263B5B",
                borderRadius: "12px",
                padding: "1rem",
              }}>
                <h3
                  style={{
                    fontWeight: 700,
                    fontSize: "0.95rem",
                    color: "#F8FAFC",
                    marginBottom: "0.5rem",
                    margin: "0 0 0.5rem 0",
                  }}
                >
                  {selected.title}
                </h3>
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: "#A8B5CA",
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {selected.instructions}
                </p>

                {/* Starter code toggle */}
                <button
                  style={{
                    marginTop: "0.6rem",
                    fontSize: "0.75rem",
                    color: "#27C7D9",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    padding: 0,
                  }}
                  onClick={() => setShowStarter((s) => !s)}
                >
                  {showStarter ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  {showStarter ? "Hide starter code" : "Show starter code"}
                </button>
                {showStarter && (
                  <pre
                    style={{
                      marginTop: "0.5rem",
                      background: "#0B1530",
                      border: "1px solid #263B5B",
                      borderRadius: "8px",
                      padding: "0.75rem",
                      fontSize: "0.75rem",
                      color: "#22C55E",
                      fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                      overflowX: "auto",
                    }}
                  >
                    {selected.starter_code}
                  </pre>
                )}
              </div>
            </section>

            {/* Tests */}
            <section>
              <div style={{
                background: "#142440",
                border: "1px solid #263B5B",
                borderRadius: "12px",
                padding: "1rem",
              }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    marginBottom: "0.75rem",
                  }}
                >
                  <FlaskConical size={14} style={{ color: "#27C7D9" }} />
                  <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#F8FAFC" }}>
                    Tests
                  </span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {selected.tests.map((t, i) => {
                    const result = testResults?.[i];
                    return (
                      <div
                        key={i}
                        style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem" }}
                      >
                        {result === undefined ? (
                          <span
                            style={{
                              fontSize: "0.75rem",
                              color: "#A8B5CA",
                              flexShrink: 0,
                              marginTop: "1px",
                            }}
                          >
                            ⬜
                          </span>
                        ) : result.passed ? (
                          <CheckCircle
                            size={13}
                            style={{ color: "#22C55E", flexShrink: 0, marginTop: "2px" }}
                          />
                        ) : (
                          <XCircle
                            size={13}
                            style={{ color: "#F43F5E", flexShrink: 0, marginTop: "2px" }}
                          />
                        )}
                        <span
                          style={{
                            fontSize: "0.78rem",
                            color:
                              result === undefined
                                ? "#A8B5CA"
                                : result.passed
                                ? "#22C55E"
                                : "#F43F5E",
                          }}
                        >
                          {t.description}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Score */}
            {score !== null && (
              <section>
                <div
                  style={{
                    background: "#142440",
                    border: "1px solid #263B5B",
                    borderRadius: "12px",
                    padding: "0.75rem",
                    textAlign: "center",
                  }}
                >
                  <p style={{ fontSize: "0.7rem", color: "#A8B5CA", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 0.25rem 0", fontWeight: 600 }}>
                    Score
                  </p>
                  <AnimatedScore score={score} />
                  {revealedHints.size > 0 && (
                    <p style={{ fontSize: "0.75rem", color: "#A8B5CA", margin: 0 }}>
                      −{revealedHints.size * 5} pts for{" "}
                      {revealedHints.size} hint{revealedHints.size !== 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* Hints */}
            <section>
              <div style={{
                background: "#142440",
                border: "1px solid #263B5B",
                borderRadius: "12px",
                padding: "1rem",
              }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    marginBottom: "0.4rem",
                  }}
                >
                  <Lightbulb size={14} style={{ color: "#F59E0B" }} />
                  <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#F8FAFC" }}>
                    Hints
                  </span>
                </div>
                <p style={{ fontSize: "0.72rem", color: "#A8B5CA", fontStyle: "italic", margin: "0 0 0.5rem 0" }}>
                  Each hint deducts 5 points from your score
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {selected.hints.map((hint, i) => (
                    <div
                      key={i}
                      style={{
                        background: "#0D1933",
                        border: "1px solid #263B5B",
                        borderRadius: "8px",
                        padding: "0.6rem 0.75rem",
                      }}
                    >
                      {revealedHints.has(i) ? (
                        <div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.4rem",
                              marginBottom: "0.35rem",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "0.72rem",
                                fontWeight: 600,
                                color: "#F59E0B",
                              }}
                            >
                              Hint {i + 1}
                            </span>
                          </div>
                          <p style={{ fontSize: "0.78rem", color: "#F59E0B", margin: 0 }}>
                            {hint}
                          </p>
                        </div>
                      ) : (
                        <button
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            width: "100%",
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            padding: 0,
                          }}
                          onClick={() =>
                            setRevealedHints((prev) => new Set([...prev, i]))
                          }
                        >
                          <span style={{ fontSize: "0.78rem", color: "#F8FAFC" }}>
                            Hint {i + 1}
                          </span>
                          <span
                            style={{
                              fontSize: "0.7rem",
                              color: "#F43F5E",
                              backgroundColor: "rgba(244,63,94,0.1)",
                              border: "1px solid rgba(244,63,94,0.25)",
                              borderRadius: "4px",
                              padding: "0.1rem 0.4rem",
                            }}
                          >
                            −5 pts
                          </span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* AI Ask */}
            <section>
              <div style={{
                background: "#142440",
                border: "1px solid #263B5B",
                borderRadius: "12px",
                padding: "1rem",
              }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    marginBottom: "0.75rem",
                  }}
                >
                  <Bot size={14} style={{ color: "#4169F5" }} />
                  <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#F8FAFC" }}>
                    Ask AI
                  </span>
                </div>
                <textarea
                  className="field"
                  rows={3}
                  placeholder="Ask a question about this challenge..."
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  style={{ fontSize: "0.8rem", marginBottom: "0.5rem" }}
                />
                <button
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.4rem",
                    width: "100%",
                    padding: "0.45rem 1rem",
                    borderRadius: "8px",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: aiLoading || !aiQuestion.trim() ? "not-allowed" : "pointer",
                    opacity: aiLoading || !aiQuestion.trim() ? 0.5 : 1,
                    background: "#4169F5",
                    color: "#F8FAFC",
                    border: "none",
                    transition: "all 0.2s",
                  }}
                  disabled={aiLoading || !aiQuestion.trim()}
                  onClick={askAI}
                >
                  {aiLoading ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Bot size={13} />
                  )}
                  Ask AI
                </button>
                {aiAnswer && (
                  <div
                    style={{
                      marginTop: "0.75rem",
                      backgroundColor: "rgba(65,105,245,0.08)",
                      border: "1px solid rgba(65,105,245,0.2)",
                      borderRadius: "8px",
                      padding: "0.75rem",
                      fontSize: "0.8rem",
                      color: "#F8FAFC",
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {aiAnswer}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </aside>
    </motion.div>
      )}
    </div>
  );
}

export default Shadow;
