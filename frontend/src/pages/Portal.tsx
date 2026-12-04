import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, AlertTriangle, CheckCircle, ChevronDown, ChevronUp,
  Plus, X, BookOpen, ClipboardList,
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

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, accentColor, icon }: { label: string; value: number | string; accentColor: string; icon: React.ReactNode }) {
  return (
    <div style={{
      background: 'rgba(17,30,48,0.8)',
      border: '1px solid #26384B',
      borderRadius: 12,
      padding: 20,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      borderBottom: `2px solid ${accentColor}`,
    }}>
      <div style={{ color: accentColor, flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#F4F7FB' }}>{value}</div>
        <div style={{ fontSize: '0.75rem', color: '#9BAABD' }}>{label}</div>
      </div>
    </div>
  );
}

// ─── Team Overview ────────────────────────────────────────────────────────────

function TeamOverview({ team, tasks }: { team: TeamMember[]; tasks: Task[] | null }) {
  return (
    <div className="space-y-4">
      {/* Stat row */}
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <StatCard label="Headcount" value={team.length} accentColor="#32DCEB" icon={<Users size={20} />} />
        <StatCard label="Tasks Assigned" value={tasks?.length ?? 0} accentColor="#F5B942" icon={<ClipboardList size={20} />} />
        <StatCard label="Blockers Reported" value={tasks?.filter(t => t.blocker).length ?? 0} accentColor="#F06472" icon={<AlertTriangle size={20} />} />
        <StatCard label="Training in Progress" value={0} accentColor="#438BFF" icon={<BookOpen size={20} />} />
      </div>

      {/* Team member grid */}
      {team.length === 0 ? (
        <p style={{ fontSize: '0.875rem', color: '#9BAABD' }}>No team members loaded.</p>
      ) : (
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
          {team.map((m) => (
            <div key={m.id} style={{
              background: 'rgba(17,30,48,0.8)',
              border: '1px solid #26384B',
              borderRadius: 12,
              padding: 16,
            }}>
              <div className="flex items-center gap-3">
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: 'rgba(50,220,235,0.2)',
                  color: '#32DCEB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  flexShrink: 0,
                }}>
                  {initials(m.name)}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ color: '#F4F7FB', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.name}
                  </div>
                  {m.employee_code && (
                    <span className="badge-slate">{m.employee_code}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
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
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div className="flex" style={{ gap: 4, flexWrap: 'wrap' }}>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              style={filter === tab.key
                ? { background: 'rgba(50,220,235,0.1)', color: '#32DCEB', borderBottom: '2px solid #32DCEB', border: '1px solid rgba(50,220,235,0.3)', borderRadius: 8, padding: '6px 12px', fontSize: '0.75rem', fontWeight: 500, cursor: 'pointer' }
                : { background: 'transparent', color: '#9BAABD', borderBottom: '2px solid transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '6px 12px', fontSize: '0.75rem', fontWeight: 500, cursor: 'pointer' }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button className="btn" onClick={() => setCreating((v) => !v)}>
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
            style={{ overflow: 'hidden', background: 'rgba(17,30,48,0.9)', border: '1px solid #26384B', borderRadius: 12, padding: 16 }}
          >
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#9BAABD', marginBottom: 8 }}>Create Task</div>
            <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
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
            {err && <p style={{ fontSize: '0.75rem', color: '#F06472', marginTop: 6 }}>{err}</p>}
            <button
              className="btn"
              style={{ marginTop: 10 }}
              disabled={submitting || !form.title.trim() || !form.assignee_id}
              onClick={submit}
            >
              {submitting ? "Creating…" : "Create Task"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tasks table */}
      <div className="overflow-x-auto" style={{ background: 'rgba(17,30,48,0.8)', border: '1px solid #26384B', borderRadius: 12 }}>
        {visible.length === 0 ? (
          <p style={{ padding: 20, fontSize: '0.875rem', color: '#9BAABD' }}>No tasks match this filter.</p>
        ) : (
          <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #26384B' }}>
                {["Assignee", "Task", "Priority", "Status", "Due", "Blocker"].map((h) => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.7rem', color: '#9BAABD', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((t, idx) => {
                const assignee = memberById(t.assignee_id);
                return (
                  <tr key={t.id} style={{ borderBottom: idx < visible.length - 1 ? '1px solid rgba(38,56,75,0.5)' : 'none' }}>
                    <td style={{ padding: '10px 16px', color: '#9BAABD' }}>
                      {assignee ? assignee.name : t.assignee_id ? `#${t.assignee_id}` : "—"}
                    </td>
                    <td style={{ padding: '10px 16px', color: '#F4F7FB', fontWeight: 500 }}>{t.title}</td>
                    <td style={{ padding: '10px 16px' }}>
                      {t.priority === "high"
                        ? <span className="badge-danger">High</span>
                        : t.priority === "medium"
                        ? <span className="badge-warning">Medium</span>
                        : <span className="badge-slate">Low</span>}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      {t.status === "done"
                        ? <span className="badge-success">done</span>
                        : t.status === "blocked"
                        ? <span className="badge-danger">blocked</span>
                        : t.status === "in_progress"
                        ? <span className="badge-cy">in_progress</span>
                        : <span className="badge-slate">pending</span>}
                    </td>
                    <td style={{ padding: '10px 16px', color: '#9BAABD' }}>{fmtDate(t.due)}</td>
                    <td style={{ padding: '10px 16px' }}>
                      {t.blocker ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#F5B942', fontSize: '0.75rem' }}>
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
        )}
      </div>
    </div>
  );
}

// ─── Training Assignments ─────────────────────────────────────────────────────

function TrainingAssignments({ training }: { training: TrainingItem[] | null }) {
  if (training === null) {
    return (
      <div style={{ background: 'rgba(17,30,48,0.8)', border: '1px solid #26384B', borderRadius: 12, padding: 20 }}>
        <p style={{ fontSize: '0.875rem', color: '#9BAABD' }}>Training module management coming soon</p>
      </div>
    );
  }

  return (
    <div style={{ background: 'rgba(17,30,48,0.8)', border: '1px solid #26384B', borderRadius: 12, padding: 20 }}>
      {training.length === 0 ? (
        <p style={{ fontSize: '0.875rem', color: '#9BAABD' }}>No training assignments found.</p>
      ) : (
        <div className="space-y-4">
          {training.map((t) => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid rgba(38,56,75,0.5)' }}>
              <div>
                <div style={{ color: '#F4F7FB', fontSize: '0.875rem', fontWeight: 500 }}>{t.name}</div>
                {(t.assignee_name || t.assignee_id) && (
                  <div style={{ color: '#9BAABD', fontSize: '0.75rem', marginTop: 2 }}>
                    {t.assignee_name ?? `User #${t.assignee_id}`}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: t.status === 'completed' ? '#32D583' : t.status === 'in_progress' ? '#32DCEB' : '#9BAABD',
                  flexShrink: 0,
                }} />
                <span style={{ fontSize: '0.75rem', color: '#9BAABD' }}>{t.status}</span>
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
      <div style={{ background: 'rgba(17,30,48,0.8)', border: '1px solid #26384B', borderRadius: 12, padding: 20 }}>
        <p style={{ fontSize: '0.875rem', color: '#9BAABD' }}>No reports submitted yet.</p>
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
          <div key={key} style={{ background: 'rgba(17,30,48,0.8)', border: '1px solid #26384B', borderRadius: 12, overflow: 'hidden' }}>
            <button
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', cursor: 'pointer', background: 'transparent', border: 'none', textAlign: 'left' }}
              onClick={() => setOpenKey(isOpen ? null : key)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'rgba(50,220,235,0.2)',
                  color: '#32DCEB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  flexShrink: 0,
                }}>
                  {initials(displayName)}
                </div>
                <span style={{ fontWeight: 500, color: '#F4F7FB', fontSize: '0.875rem' }}>{displayName}</span>
                <span style={{ fontSize: '0.75rem', color: '#9BAABD' }}>{fmtDate(r.at)}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.75rem', color: '#32D583' }}>{r.summary.completed.length} done</span>
                {r.summary.blockers.length > 0 && (
                  <span style={{ fontSize: '0.75rem', color: '#F5B942' }}>{r.summary.blockers.length} blocker{r.summary.blockers.length !== 1 ? "s" : ""}</span>
                )}
                {isOpen ? <ChevronUp size={14} style={{ color: '#9BAABD' }} /> : <ChevronDown size={14} style={{ color: '#9BAABD' }} />}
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
                  style={{ overflow: 'hidden', borderTop: '1px solid #26384B' }}
                >
                  <div style={{ padding: '12px 16px' }} className="space-y-4">
                    {r.summary.completed.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9BAABD', marginBottom: 6 }}>Completed</div>
                        <ul className="space-y-1">
                          {r.summary.completed.map((c, i) => (
                            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.875rem', color: '#F4F7FB' }}>
                              <CheckCircle size={14} style={{ color: '#32D583', marginTop: 2, flexShrink: 0 }} />
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {r.summary.blockers.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9BAABD', marginBottom: 6 }}>Blockers</div>
                        <ul className="space-y-1">
                          {r.summary.blockers.map((b, i) => (
                            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.875rem' }}>
                              <AlertTriangle size={14} style={{ color: '#F5B942', marginTop: 2, flexShrink: 0 }} />
                              <span style={{ color: '#F5B942' }}>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {r.summary.completed.length === 0 && r.summary.blockers.length === 0 && (
                      <p style={{ fontSize: '0.875rem', color: '#9BAABD' }}>No details in this report.</p>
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

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "team",     label: "Team Overview" },
  { key: "tasks",    label: "Task Management" },
  { key: "training", label: "Training Assignments" },
  { key: "reports",  label: "Recent Reports" },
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Page header */}
      <div style={{ background: 'rgba(17,30,48,0.8)', border: '1px solid #26384B', borderRadius: 12, padding: 20 }}>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#F4F7FB' }}>Manager Portal</h1>
        <p style={{ marginTop: 4, fontSize: '0.875rem', color: '#9BAABD' }}>
          Signed in as{" "}
          <span style={{ color: '#32DCEB' }}>{user.name}</span>
          {" · "}
          <span className="badge-indigo" style={{ textTransform: 'capitalize' }}>{user.role}</span>
        </p>
      </div>

      {/* Section tabs */}
      <div className="flex" style={{ gap: 4, flexWrap: 'wrap' }}>
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSection(s.key)}
            style={section === s.key
              ? { background: 'rgba(50,220,235,0.1)', color: '#32DCEB', border: '1px solid rgba(50,220,235,0.3)', borderRadius: 8, padding: '8px 16px', fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer' }
              : { background: 'rgba(255,255,255,0.03)', color: '#9BAABD', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 16px', fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer' }
            }
          >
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
