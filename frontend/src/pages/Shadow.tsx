import { useEffect, useRef, useState } from "react";
import {
  Eye, Loader2, Bot, Lightbulb, CheckCircle, XCircle,
  FlaskConical, ChevronDown, ChevronRight,
} from "lucide-react";
import { api } from "../api";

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
  const cls =
    d === "easy" ? "badge-success" : d === "medium" ? "badge-warning" : "badge-danger";
  return (
    <span className={`badge ${cls} capitalize`}>{d}</span>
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

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0.75rem 0" }}>
      <div
        style={{
          fontSize: "3rem",
          fontWeight: 700,
          color: "#32DCEB",
          textShadow: "0 0 24px rgba(50,220,235,0.4)",
          lineHeight: 1.1,
        }}
      >
        {display}
      </div>
      <div style={{ color: "#9BAABD", fontSize: "0.85rem" }}>/ 100</div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

interface ShadowProps {
  user?: { id: number; name: string; role: string };
}

export function Shadow({ user: _user }: ShadowProps) {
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

  return (
    <div
      className="flex gap-0"
      style={{ height: "calc(100vh - 128px)", overflow: "hidden" }}
    >
      {/* ── LEFT PANEL ───────────────────────────────────────────────────── */}
      <aside
        style={{
          width: "25%",
          minWidth: "16rem",
          background: "#0B1423",
          borderRight: "1px solid #26384B",
          padding: "1rem",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: "0.25rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
            <Eye size={16} style={{ color: "#32DCEB" }} />
            <span style={{ fontWeight: 700, fontSize: "0.95rem", color: "#F4F7FB" }}>
              Project Shadow
            </span>
          </div>
          <p style={{ fontSize: "0.75rem", color: "#9BAABD", margin: 0 }}>
            Virtual workplace challenges
          </p>
        </div>

        {/* Error */}
        {loadErr && (
          <p style={{ fontSize: "0.75rem", color: "#F06472" }}>{loadErr}</p>
        )}

        {/* Skeleton */}
        {!challenges && !loadErr && (
          <>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="animate-pulse"
                style={{
                  background: "rgba(17,30,48,0.6)",
                  border: "1px solid #26384B",
                  borderRadius: "8px",
                  padding: "0.75rem",
                  height: "72px",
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
              background:
                selected?.id === c.id
                  ? "rgba(50,220,235,0.08)"
                  : "rgba(17,30,48,0.6)",
              border:
                selected?.id === c.id
                  ? "1px solid rgba(50,220,235,0.4)"
                  : "1px solid #26384B",
              borderRadius: "8px",
              padding: "0.75rem",
              marginBottom: "0.5rem",
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "0.35rem",
                gap: "0.5rem",
              }}
            >
              <span
                style={{
                  fontWeight: 500,
                  fontSize: "0.85rem",
                  color: "#F4F7FB",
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
                color: "#9BAABD",
                margin: 0,
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              } as React.CSSProperties}
            >
              {c.description}
            </p>
          </div>
        ))}

        {challenges?.length === 0 && (
          <p style={{ fontSize: "0.75rem", color: "#9BAABD" }}>No challenges available.</p>
        )}
      </aside>

      {/* ── CENTER PANEL ─────────────────────────────────────────────────── */}
      <div
        style={{
          width: "50%",
          background: "#0D1626",
          borderRight: "1px solid #26384B",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* File tab bar */}
        <div
          style={{
            height: "40px",
            background: "#080E1B",
            borderBottom: "1px solid #26384B",
            display: "flex",
            alignItems: "center",
            padding: "0 1rem",
            gap: "0.5rem",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              background: "rgba(50,220,235,0.1)",
              color: "#32DCEB",
              padding: "0.25rem 0.75rem",
              borderRadius: "4px 4px 0 0",
              fontSize: "0.8rem",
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
                background: "#0D1626",
              }}
            >
              {/* Line numbers */}
              <div
                style={{
                  background: "#080E1B",
                  color: "#9BAABD",
                  fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
                  fontSize: "0.8rem",
                  lineHeight: "1.6",
                  padding: "1rem 0.75rem",
                  textAlign: "right",
                  minWidth: "40px",
                  userSelect: "none",
                  borderRight: "1px solid #26384B",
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
                  color: "#32D583",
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
                color: "#9BAABD",
              }}
            >
              <Eye size={36} style={{ color: "#26384B" }} />
              <p style={{ fontSize: "0.9rem", margin: 0 }}>
                Select a challenge from the left to begin
              </p>
            </div>
          )}

          {/* Action bar */}
          <div
            style={{
              height: "40px",
              background: "#080E1B",
              borderTop: "1px solid #26384B",
              padding: "0.5rem 1rem",
              display: "flex",
              gap: "0.75rem",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <button
              className="btn"
              style={{ fontSize: "0.8rem", padding: "0.25rem 0.9rem" }}
              disabled={running || !selected}
              onClick={runCode}
            >
              {running ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <span>▶</span>
              )}
              Run Code
            </button>
            <button
              className="btn-ghost"
              style={{ fontSize: "0.8rem", padding: "0.25rem 0.9rem" }}
              disabled={submitting || !selected}
              onClick={submit}
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : null}
              Submit
            </button>
            <button
              style={{
                marginLeft: "auto",
                fontSize: "0.75rem",
                color: "#9BAABD",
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
              background: "#080E1B",
              borderTop: "2px solid #26384B",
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
              <span style={{ fontSize: "0.75rem", color: "#9BAABD" }}>Terminal</span>
              <button
                style={{
                  fontSize: "0.75rem",
                  color: "#9BAABD",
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
              <span style={{ color: "#9BAABD", fontStyle: "italic" }}>
                Run your code to see output here
              </span>
            )}
            {output?.timed_out && (
              <div style={{ color: "#F5B942" }}>⏱ Execution timed out</div>
            )}
            {output?.stdout && (
              <pre style={{ color: "#32D583", whiteSpace: "pre-wrap", margin: 0 }}>
                {output.stdout}
              </pre>
            )}
            {output?.stderr && (
              <pre style={{ color: "#F06472", whiteSpace: "pre-wrap", margin: 0 }}>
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
          background: "#0D1626",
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
              color: "#9BAABD",
              gap: "0.5rem",
              textAlign: "center",
            }}
          >
            <Eye size={32} style={{ color: "#26384B" }} />
            <p style={{ fontSize: "0.85rem", margin: 0 }}>
              Challenge details will appear here
            </p>
          </div>
        ) : (
          <>
            {/* Task instructions */}
            <section>
              <h3
                style={{
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  color: "#F4F7FB",
                  marginBottom: "0.5rem",
                }}
              >
                {selected.title}
              </h3>
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "#9BAABD",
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
                  marginTop: "0.5rem",
                  fontSize: "0.75rem",
                  color: "#32DCEB",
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
                    background: "#080E1B",
                    border: "1px solid #26384B",
                    borderRadius: "6px",
                    padding: "0.75rem",
                    fontSize: "0.75rem",
                    color: "#32D583",
                    fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    overflowX: "auto",
                  }}
                >
                  {selected.starter_code}
                </pre>
              )}
            </section>

            {/* Tests */}
            <section>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  marginBottom: "0.5rem",
                }}
              >
                <FlaskConical size={14} style={{ color: "#32DCEB" }} />
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#F4F7FB" }}>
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
                            color: "#9BAABD",
                            flexShrink: 0,
                            marginTop: "1px",
                          }}
                        >
                          ⬜
                        </span>
                      ) : result.passed ? (
                        <CheckCircle
                          size={13}
                          style={{ color: "#32D583", flexShrink: 0, marginTop: "2px" }}
                        />
                      ) : (
                        <XCircle
                          size={13}
                          style={{ color: "#F06472", flexShrink: 0, marginTop: "2px" }}
                        />
                      )}
                      <span
                        style={{
                          fontSize: "0.78rem",
                          color:
                            result === undefined
                              ? "#9BAABD"
                              : result.passed
                              ? "#32D583"
                              : "#F06472",
                        }}
                      >
                        {t.description}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Score */}
            {score !== null && (
              <section>
                <div
                  style={{
                    background: "rgba(17,30,48,0.7)",
                    border: "1px solid #26384B",
                    borderRadius: "8px",
                    padding: "0.75rem",
                    textAlign: "center",
                  }}
                >
                  <AnimatedScore score={score} />
                  {revealedHints.size > 0 && (
                    <p style={{ fontSize: "0.75rem", color: "#9BAABD", margin: 0 }}>
                      −{revealedHints.size * 5} pts for{" "}
                      {revealedHints.size} hint{revealedHints.size !== 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* Hints */}
            <section>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  marginBottom: "0.5rem",
                }}
              >
                <Lightbulb size={14} style={{ color: "#F5B942" }} />
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#F4F7FB" }}>
                  Hints
                </span>
              </div>
              <p style={{ fontSize: "0.72rem", color: "#9BAABD", fontStyle: "italic", margin: "0 0 0.5rem 0" }}>
                Each hint deducts 5 points from your score
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {selected.hints.map((hint, i) => (
                  <div
                    key={i}
                    style={{
                      background: "rgba(17,30,48,0.6)",
                      border: "1px solid #26384B",
                      borderRadius: "6px",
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
                              color: "#F5B942",
                            }}
                          >
                            Hint {i + 1}
                          </span>
                        </div>
                        <p style={{ fontSize: "0.78rem", color: "#F5B942", margin: 0 }}>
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
                        <span style={{ fontSize: "0.78rem", color: "#F4F7FB" }}>
                          Hint {i + 1}
                        </span>
                        <span
                          style={{
                            fontSize: "0.7rem",
                            color: "#F06472",
                            background: "rgba(240,100,114,0.1)",
                            border: "1px solid rgba(240,100,114,0.25)",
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
            </section>

            {/* AI Ask */}
            <section>
              <hr style={{ border: "none", borderTop: "1px solid #26384B", marginBottom: "0.75rem" }} />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  marginBottom: "0.5rem",
                }}
              >
                <Bot size={14} style={{ color: "#438BFF" }} />
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#F4F7FB" }}>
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
                className="btn"
                style={{ width: "100%", fontSize: "0.8rem", justifyContent: "center" }}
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
                    background: "rgba(67,139,255,0.08)",
                    border: "1px solid rgba(67,139,255,0.2)",
                    borderRadius: "8px",
                    padding: "0.75rem",
                    fontSize: "0.8rem",
                    color: "#F4F7FB",
                    lineHeight: 1.6,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {aiAnswer}
                </div>
              )}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}

export default Shadow;
