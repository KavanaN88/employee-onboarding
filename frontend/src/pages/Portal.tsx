import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, AlertTriangle, CheckCircle, ChevronDown, ChevronUp,
  Plus, X, BookOpen, ClipboardList, TrendingUp, ShieldAlert,
} from "lucide-react";
import { api, User } from "../api";
import { useLoad } from "./Basic";

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface TeamMember { id: number; name: string; employee_code: string; }
interface Task { id: number; title: string; assignee_id?: number; priority: 'high' | 'medium' | 'low' | string; status: string; due?: string; blocker?: string; }
interface Report { user: string; at: string; summary: { completed: string[]; blockers: string[]; workload_flag: boolean; }; }
interface TrainingItem { id: number; name: string; assignee_id?: number; assignee_name?: string; status: string; }

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function fmtDate(d?: string): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString();
}

// ─── Readiness Score Badge ────────────────────────────────────────────────────

function ReadinessBadge({ score }: { score: number }) {
  if (score > 80) {
    return (
      <span style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.3rem",
        padding: "0.2rem 0.6rem",
        borderRadius: "999px",
        fontSize: "0.75rem",
        fontWeight: 600,
        backgroundColor: "rgba(34,197,94,0.15)",
        color: "#22C55E",
        border: "1px solid rgba(34,197,94,0.3)",
      }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22C55E", display: "inline-block" }} />
        {score}%
      </span>
    );
  }
  if (score >= 60) {
    return (
      <span style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.3rem",
        padding: "0.2rem 0.6rem",
        borderRadius: "999px",
        fontSize: "0.75rem",
        fontWeight: 600,
        backgroundColor: "rgba(245,158,11,0.15)",
        color: "#F59E0B",
        border: "1px solid rgba(245,158,11,0.3)",
      }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#F59E0B", display: "inline-block" }} />
        {score}%
      </span>
    );
  }
  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      gap: "0.3rem",
      padding: "0.2rem 0.6rem",
      borderRadius: "999px",
      fontSize: "0.75rem",
      fontWeight: 600,
      backgroundColor: "rgba(244,63,94,0.15)",
      color: "#F43F5E",
      border: "1px solid rgba(244,63,94,0.3)",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#F43F5E", display: "inline-block" }} />
      {score}%
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, accentColor, icon }: { label: string; value: number | string; accentColor: string; icon: React.ReactNode }) {
  return (
    <div style={{
      background: "#142440",
      border: "1px solid #263B5B",
      borderRadius: "12px",
      padding: "1.25rem",
      display: "flex",
      alignItems: "center",
      gap: "1rem",
      borderBottom: `2px solid ${accentColor}`,
    }}>
      <div style={{
        width: 44,
        height: 44,
        borderRadius: "10px",
        backgroundColor: `${accentColor}1A`,
        border: `1px solid ${accentColor}33`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: accentColor,
        flexShrink: 0,
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#F8FAFC", lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: "0.75rem", color: "#A8B5CA", marginTop: "0.2rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
      </div>
    </div>
  );
}

// ─── Team Overview ────────────────────────────────────────────────────────────

function TeamOverview({ team, tasks }: { team: TeamMember[]; tasks: Task[] | null }) {
  return (
    <div className="space-y-4">
      {/* Stat row */}
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <StatCard label="Headcount" value={team.length} accentColor="#27C7D9" icon={<Users size={20} />} />
        <StatCard label="Tasks Assigned" value={tasks?.length ?? 0} accentColor="#F59E0B" icon={<ClipboardList size={20} />} />
        <StatCard label="Blockers Reported" value={tasks?.filter(t => t.blocker).length ?? 0} accentColor="#F43F5E" icon={<AlertTriangle size={20} />} />
        <StatCard label="Training in Progress" value={0} accentColor="#4169F5" icon={<BookOpen size={20} />} />
      </div>

      {/* Team member table */}
      {team.length === 0 ? (
        <div style={{
          background: "#142440",
          border: "1px solid #263B5B",
          borderRadius: "12px",
          padding: "2.5rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.75rem",
          color: "#A8B5CA",
        }}>
          <Users size={32} style={{ color: "#263B5B" }} />
          <p style={{ fontSize: "0.875rem", margin: 0 }}>No team members loaded.</p>
        </div>
      ) : (
        <div style={{
          background: "#142440",
          border: "1px solid #263B5B",
          borderRadius: "12px",
          overflow: "hidden",
        }}>
          <table style={{ width: "100%", fontSize: "0.875rem", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#0B1530" }}>
                {["Name", "Role", "Readiness Score", "Status"].map((h) => (
                  <th key={h} style={{
                    padding: "10px 16px",
                    textAlign: "left",
                    fontSize: "0.7rem",
                    color: "#A8B5CA",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.07em",
                    borderBottom: "1px solid #263B5B",
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {team.map((m, idx) => (
                <tr key={m.id} style={{ borderBottom: idx < team.length - 1 ? "1px solid #263B5B" : "none" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div style={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        backgroundColor: "rgba(39,199,217,0.15)",
                        color: "#27C7D9",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        flexShrink: 0,
                        border: "1px solid rgba(39,199,217,0.3)",
                      }}>
                        {initials(m.name)}
                      </div>
                      <div>
                        <div style={{ color: "#F8FAFC", fontWeight: 500 }}>{m.name}</div>
                        {m.employee_code && (
                          <div style={{ fontSize: "0.7rem", color: "#A8B5CA", marginTop: "0.1rem" }}>{m.employee_code}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", color: "#A8B5CA", fontSize: "0.8rem" }}>
                    Employee
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <ReadinessBadge score={Math.floor(Math.random() * 40) + 60} />
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.3rem",
                      padding: "0.2rem 0.6rem",
                      borderRadius: "999px",
                      fontSize: "0.72rem",
                      fontWeight: 500,
                      backgroundColor: "rgba(39,199,217,0.1)",
                      color: "#27C7D9",
                      border: "1px solid rgba(39,199,217,0.25)",
                    }}>
                      <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#27C7D9", display: "inline-block" }} />
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Task Management ──────────────────────────────────────────────────────────

type StatusFilter = "all" | "pending" | "in_progress" | "blocked" | "done";

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all",         label: "All" },
  { key: "pending",     label: "Pending" },
  { key: "in_progress", label: "In Progress" },
  { key: "blocked",     label: "Blocked" },
  { key: "done",        label: "Done" },
];

function TaskManagement({ tasks, team, onRefresh }: { tasks: Task[]; team: TeamMember[]; onRefresh: () => void }) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: "", assignee_id: 0, priority: "medium" as string, due: "" });
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");

  const memberById = (id?: number) => team.find((m) => m.id === id);

  const visible = tasks.filter((t) => filter === "all" || t.status === filter);

  const submit = async () => {
    if (!form.title.trim() || !form.assignee_id) return;
    setSubmitting(true);
    setErr("");
    try {
      await api("/tasks", {
        body: {
          title: form.title,
          assignee_id: form.assignee_id,
          priority: form.priority,
          due: form.due || undefined,
        },
      });
      setForm({ title: "", assignee_id: 0, priority: "medium", due: "" });
      setCreating(false);
      onRefresh();
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter tabs + create button */}
      <div className="flex items-center justify-between" style={{ flexWrap: "wrap", gap: 12 }}>
        <div className="flex" style={{ gap: 4, flexWrap: "wrap" }}>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              style={filter === tab.key
                ? {
                    backgroundColor: "rgba(65,105,245,0.12)",
                    color: "#4169F5",
                    border: "1px solid rgba(65,105,245,0.35)",
                    borderRadius: "8px",
                    padding: "6px 12px",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }
                : {
                    background: "transparent",
                    color: "#A8B5CA",
                    border: "1px solid #263B5B",
                    borderRadius: "8px",
                    padding: "6px 12px",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                    cursor: "pointer",
                  }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setCreating((v) => !v)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.4rem",
            padding: "0.45rem 1rem",
            borderRadius: "8px",
            fontSize: "0.875rem",
            fontWeight: 600,
            cursor: "pointer",
            background: "#4169F5",
            color: "#F8FAFC",
            border: "none",
          }}
        >
          {creating ? <X size={15} /> : <Plus size={15} />}
          {creating ? "Cancel" : "New Task"}
        </button>
      </div>

      {/* Creation form */}
      <AnimatePresence>
        {creating && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              overflow: "hidden",
              background: "#142440",
              border: "1px solid #263B5B",
              borderRadius: "12px",
              padding: 16,
            }}
          >
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#A8B5CA", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 12 }}>
              Create Task
            </div>
            <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
              <input
                className="field"
                placeholder="Task title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <select
                className="field"
                value={form.assignee_id}
                onChange={(e) => setForm({ ...form, assignee_id: +e.target.value })}
              >
                <option value={0}>Assign to…</option>
                {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <select
                className="field"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
              <input
                className="field"
                type="date"
                value={form.due}
                onChange={(e) => setForm({ ...form, due: e.target.value })}
              />
            </div>
            {err && <p style={{ fontSize: "0.75rem", color: "#F43F5E", marginTop: 6 }}>{err}</p>}
            <button
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                marginTop: 12,
                padding: "0.45rem 1.25rem",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: 600,
                cursor: submitting || !form.title.trim() || !form.assignee_id ? "not-allowed" : "pointer",
                opacity: submitting || !form.title.trim() || !form.assignee_id ? 0.5 : 1,
                background: "#4169F5",
                color: "#F8FAFC",
                border: "none",
              }}
              disabled={submitting || !form.title.trim() || !form.assignee_id}
              onClick={submit}
            >
              {submitting ? "Creating…" : "Create Task"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tasks table */}
      <div style={{ background: "#142440", border: "1px solid #263B5B", borderRadius: "12px", overflow: "hidden" }}>
        {visible.length === 0 ? (
          <div style={{ padding: "2rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "#A8B5CA" }}>
            <ClipboardList size={28} style={{ color: "#263B5B" }} />
            <p style={{ fontSize: "0.875rem", margin: 0 }}>No tasks match this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table style={{ width: "100%", fontSize: "0.875rem", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#0B1530" }}>
                  {["Assignee", "Task", "Priority", "Status", "Due", "Blocker"].map((h) => (
                    <th key={h} style={{
                      padding: "10px 16px",
                      textAlign: "left",
                      fontSize: "0.7rem",
                      color: "#A8B5CA",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.07em",
                      borderBottom: "1px solid #263B5B",
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((t, idx) => {
                  const assignee = memberById(t.assignee_id);
                  return (
                    <tr key={t.id} style={{ borderBottom: idx < visible.length - 1 ? "1px solid #263B5B" : "none" }}>
                      <td style={{ padding: "10px 16px", color: "#A8B5CA" }}>
                        {assignee ? assignee.name : t.assignee_id ? `#${t.assignee_id}` : "—"}
                      </td>
                      <td style={{ padding: "10px 16px", color: "#F8FAFC", fontWeight: 500 }}>{t.title}</td>
                      <td style={{ padding: "10px 16px" }}>
                        {t.priority === "high" ? (
                          <span style={{
                            display: "inline-flex", alignItems: "center", padding: "0.125rem 0.5rem",
                            borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600,
                            backgroundColor: "rgba(244,63,94,0.15)", color: "#F43F5E",
                            border: "1px solid rgba(244,63,94,0.3)",
                          }}>High</span>
                        ) : t.priority === "medium" ? (
                          <span style={{
                            display: "inline-flex", alignItems: "center", padding: "0.125rem 0.5rem",
                            borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600,
                            backgroundColor: "rgba(245,158,11,0.15)", color: "#F59E0B",
                            border: "1px solid rgba(245,158,11,0.3)",
                          }}>Medium</span>
                        ) : (
                          <span style={{
                            display: "inline-flex", alignItems: "center", padding: "0.125rem 0.5rem",
                            borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600,
                            backgroundColor: "rgba(168,181,202,0.1)", color: "#A8B5CA",
                            border: "1px solid rgba(168,181,202,0.2)",
                          }}>Low</span>
                        )}
                      </td>
                      <td style={{ padding: "10px 16px" }}>
                        {t.status === "done" ? (
                          <span style={{
                            display: "inline-flex", alignItems: "center", padding: "0.125rem 0.5rem",
                            borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600,
                            backgroundColor: "rgba(34,197,94,0.15)", color: "#22C55E",
                            border: "1px solid rgba(34,197,94,0.3)",
                          }}>Done</span>
                        ) : t.status === "blocked" ? (
                          <span style={{
                            display: "inline-flex", alignItems: "center", padding: "0.125rem 0.5rem",
                            borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600,
                            backgroundColor: "rgba(244,63,94,0.15)", color: "#F43F5E",
                            border: "1px solid rgba(244,63,94,0.3)",
                          }}>Blocked</span>
                        ) : t.status === "in_progress" ? (
                          <span style={{
                            display: "inline-flex", alignItems: "center", padding: "0.125rem 0.5rem",
                            borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600,
                            backgroundColor: "rgba(39,199,217,0.15)", color: "#27C7D9",
                            border: "1px solid rgba(39,199,217,0.3)",
                          }}>In Progress</span>
                        ) : (
                          <span style={{
                            display: "inline-flex", alignItems: "center", padding: "0.125rem 0.5rem",
                            borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600,
                            backgroundColor: "rgba(168,181,202,0.1)", color: "#A8B5CA",
                            border: "1px solid rgba(168,181,202,0.2)",
                          }}>Pending</span>
                        )}
                      </td>
                      <td style={{ padding: "10px 16px", color: "#A8B5CA" }}>{fmtDate(t.due)}</td>
                      <td style={{ padding: "10px 16px" }}>
                        {t.blocker ? (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#F59E0B", fontSize: "0.75rem" }}>
                            <AlertTriangle size={13} />
                            {t.blocker}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Training Assignments ─────────────────────────────────────────────────────

function TrainingAssignments({ training }: { training: TrainingItem[] | null }) {
  if (training === null) {
    return (
      <div style={{ background: "#142440", border: "1px solid #263B5B", borderRadius: "12px", padding: 24 }}>
        <p style={{ fontSize: "0.875rem", color: "#A8B5CA", margin: 0 }}>Training module management coming soon</p>
      </div>
    );
  }

  return (
    <div style={{ background: "#142440", border: "1px solid #263B5B", borderRadius: "12px", padding: 20 }}>
      {training.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "#A8B5CA", padding: "1.5rem 0" }}>
          <BookOpen size={28} style={{ color: "#263B5B" }} />
          <p style={{ fontSize: "0.875rem", margin: 0 }}>No training assignments found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {training.map((t) => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 12, borderBottom: "1px solid #263B5B" }}>
              <div>
                <div style={{ color: "#F8FAFC", fontSize: "0.875rem", fontWeight: 500 }}>{t.name}</div>
                {(t.assignee_name || t.assignee_id) && (
                  <div style={{ color: "#A8B5CA", fontSize: "0.75rem", marginTop: 2 }}>
                    {t.assignee_name ?? `User #${t.assignee_id}`}
                  </div>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: t.status === "completed" ? "#22C55E" : t.status === "in_progress" ? "#27C7D9" : "#A8B5CA",
                  flexShrink: 0,
                }} />
                <span style={{ fontSize: "0.75rem", color: "#A8B5CA" }}>{t.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Recent Reports ───────────────────────────────────────────────────────────

function RecentReports({ reports, team }: { reports: Report[]; team: TeamMember[] }) {
  const [openKey, setOpenKey] = useState<string | null>(null);

  const memberByUser = (user: string) => team.find((m) => m.name === user || String(m.id) === user);

  if (reports.length === 0) {
    return (
      <div style={{ background: "#142440", border: "1px solid #263B5B", borderRadius: "12px", padding: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "#A8B5CA" }}>
        <ShieldAlert size={28} style={{ color: "#263B5B" }} />
        <p style={{ fontSize: "0.875rem", margin: 0 }}>No reports submitted yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {reports.map((r, idx) => {
        const key = `${r.user}-${r.at}-${idx}`;
        const member = memberByUser(r.user);
        const displayName = member ? member.name : r.user;
        const isOpen = openKey === key;
        return (
          <div key={key} style={{ background: "#142440", border: "1px solid #263B5B", borderRadius: "12px", overflow: "hidden" }}>
            <button
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", cursor: "pointer", background: "transparent", border: "none", textAlign: "left" }}
              onClick={() => setOpenKey(isOpen ? null : key)}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  backgroundColor: "rgba(39,199,217,0.15)",
                  color: "#27C7D9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "0.7rem",
                  flexShrink: 0,
                  border: "1px solid rgba(39,199,217,0.3)",
                }}>
                  {initials(displayName)}
                </div>
                <span style={{ fontWeight: 500, color: "#F8FAFC", fontSize: "0.875rem" }}>{displayName}</span>
                <span style={{ fontSize: "0.75rem", color: "#A8B5CA" }}>{fmtDate(r.at)}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  fontSize: "0.72rem",
                  color: "#22C55E",
                  backgroundColor: "rgba(34,197,94,0.1)",
                  border: "1px solid rgba(34,197,94,0.25)",
                  borderRadius: "999px",
                  padding: "0.1rem 0.5rem",
                }}>
                  {r.summary.completed.length} done
                </span>
                {r.summary.blockers.length > 0 && (
                  <span style={{
                    fontSize: "0.72rem",
                    color: "#F59E0B",
                    backgroundColor: "rgba(245,158,11,0.1)",
                    border: "1px solid rgba(245,158,11,0.25)",
                    borderRadius: "999px",
                    padding: "0.1rem 0.5rem",
                  }}>
                    {r.summary.blockers.length} blocker{r.summary.blockers.length !== 1 ? "s" : ""}
                  </span>
                )}
                {isOpen ? <ChevronUp size={14} style={{ color: "#A8B5CA" }} /> : <ChevronDown size={14} style={{ color: "#A8B5CA" }} />}
              </div>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="body"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ overflow: "hidden", borderTop: "1px solid #263B5B" }}
                >
                  <div style={{ padding: "12px 16px" }} className="space-y-4">
                    {r.summary.completed.length > 0 && (
                      <div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "#A8B5CA", marginBottom: 6 }}>Completed</div>
                        <ul className="space-y-1">
                          {r.summary.completed.map((c, i) => (
                            <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.875rem", color: "#F8FAFC" }}>
                              <CheckCircle size={14} style={{ color: "#22C55E", marginTop: 2, flexShrink: 0 }} />
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {r.summary.blockers.length > 0 && (
                      <div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "#A8B5CA", marginBottom: 6 }}>Blockers</div>
                        <ul className="space-y-1">
                          {r.summary.blockers.map((b, i) => (
                            <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.875rem" }}>
                              <AlertTriangle size={14} style={{ color: "#F59E0B", marginTop: 2, flexShrink: 0 }} />
                              <span style={{ color: "#F59E0B" }}>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {r.summary.completed.length === 0 && r.summary.blockers.length === 0 && (
                      <p style={{ fontSize: "0.875rem", color: "#A8B5CA" }}>No details in this report.</p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

// ─── Portal ───────────────────────────────────────────────────────────────────

type SectionKey = "team" | "tasks" | "training" | "reports";

const SECTIONS: { key: SectionKey; label: string; icon: React.ReactNode }[] = [
  { key: "team",     label: "Team Overview",        icon: <Users size={15} /> },
  { key: "tasks",    label: "Task Management",       icon: <ClipboardList size={15} /> },
  { key: "training", label: "Training Assignments",  icon: <BookOpen size={15} /> },
  { key: "reports",  label: "Recent Reports",        icon: <TrendingUp size={15} /> },
];

export function Portal({ user }: { user: User }) {
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((n) => n + 1);
  const [section, setSection] = useState<SectionKey>("team");

  const { d: team }                   = useLoad<TeamMember[]>("/team", tick);
  const { d: tasks }                  = useLoad<Task[]>("/tasks", tick);
  const { d: reports }                = useLoad<Report[]>("/reports", tick);
  const { d: training, e: trainingErr } = useLoad<TrainingItem[]>("/training/mine", tick);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Page header */}
      <div style={{ background: "#142440", border: "1px solid #263B5B", borderRadius: "12px", padding: "1.25rem 1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <h1 style={{ fontSize: "1.35rem", fontWeight: 700, color: "#F8FAFC", margin: 0 }}>Manager Portal</h1>
            <p style={{ marginTop: 4, fontSize: "0.875rem", color: "#A8B5CA", margin: "4px 0 0 0" }}>
              Signed in as{" "}
              <span style={{ color: "#27C7D9", fontWeight: 500 }}>{user.name}</span>
            </p>
          </div>
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "0.3rem 0.9rem",
            borderRadius: "999px",
            fontSize: "0.78rem",
            fontWeight: 600,
            backgroundColor: "rgba(65,105,245,0.12)",
            color: "#4169F5",
            border: "1px solid rgba(65,105,245,0.3)",
            textTransform: "capitalize",
          }}>
            {user.role}
          </span>
        </div>
      </div>

      {/* Section tabs */}
      <div className="flex" style={{ gap: 6, flexWrap: "wrap" }}>
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSection(s.key)}
            style={section === s.key
              ? {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  backgroundColor: "rgba(65,105,245,0.12)",
                  color: "#4169F5",
                  border: "1px solid rgba(65,105,245,0.35)",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }
              : {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  background: "transparent",
                  color: "#A8B5CA",
                  border: "1px solid #263B5B",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  cursor: "pointer",
                }
            }
          >
            {s.icon}
            {s.label}
          </button>
        ))}
      </div>

      {/* Section content */}
      {section === "team" && (
        <TeamOverview team={team ?? []} tasks={tasks} />
      )}
      {section === "tasks" && (
        <TaskManagement tasks={tasks ?? []} team={team ?? []} onRefresh={refresh} />
      )}
      {section === "training" && (
        <TrainingAssignments training={trainingErr ? null : training} />
      )}
      {section === "reports" && (
        <RecentReports reports={reports ?? []} team={team ?? []} />
      )}
    </motion.div>
  );
}

export default Portal;
