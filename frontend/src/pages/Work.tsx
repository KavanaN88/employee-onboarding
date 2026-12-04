import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Trash2,
  Bot,
  Upload,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Plus,
  Briefcase,
  Loader2,
} from "lucide-react";
import { api, User } from "../api";
import { useLoad, Skeleton } from "./Basic";

// ─── Shared interfaces ─────────────────────────────────────────────────────────

interface WorkTask {
  id: number;
  title: string;
  priority: "high" | "medium" | "low" | string;
  status: "todo" | "in_progress" | "blocked" | "done" | string;
  due?: string;
  blocker?: string;
  assignee_id?: number;
}

interface ReportSummary {
  completed: string[];
  blockers: string[];
  workload_flag?: boolean;
}

interface ReportEntry {
  user?: string;
  at?: string;
  created_at?: string;
  author?: string;
  summary: ReportSummary;
  id?: number;
}

interface TeamMember {
  id: number;
  name: string;
  employee_code?: string;
}

interface ParsedCV {
  skills?: string[];
  education?: string[];
  experience?: string[];
  projects?: string[];
}

interface RoleRecommendation {
  role: string;
  match: number;
  department_code?: string;
  matched_skills?: string[];
  gap_skills?: string[];
  gaps?: string[];
}

interface Candidate {
  id: number;
  name: string;
  email: string;
  status: "review" | "approved" | "rejected" | "interview" | string;
  parsed: ParsedCV;
  recommendations: RoleRecommendation[];
}

interface OrgIssue {
  id: number;
  title: string;
  severity: "critical" | "high" | "medium" | "low" | string;
  process: string;
  evidence: string;
  status: "open" | "investigating" | "resolved" | string;
}

// ─── Toast helper ──────────────────────────────────────────────────────────────

interface Toast {
  id: number;
  msg: string;
  ok: boolean;
}

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = (msg: string, ok = true) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, msg, ok }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  };
  return { toasts, show };
}

function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <div style={{ position: "fixed", bottom: "1.5rem", right: "1.5rem", zIndex: 50, display: "flex", flexDirection: "column", gap: "0.5rem", pointerEvents: "none" }}>
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            className="glass-sm"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.6rem 1rem",
              fontSize: "0.875rem",
              color: t.ok ? "#32D583" : "#F06472",
              borderColor: t.ok ? "rgba(50,213,131,0.3)" : "rgba(240,100,114,0.3)",
            }}
          >
            {t.ok ? <CheckCircle size={14} /> : <XCircle size={14} />}
            {t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ─── Motion variants ───────────────────────────────────────────────────────────

const listContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const listItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

// ─── Work ─────────────────────────────────────────────────────────────────────

type Priority = "all" | "high" | "medium" | "low";
const PRIORITY_FILTERS: Priority[] = ["all", "high", "medium", "low"];

export function Work({ user }: { user: User }) {
  const [n, setN] = useState(0);
  const { d: tasks, e: tasksErr } = useLoad<WorkTask[]>("/tasks", n);
  const { d: reps } = useLoad<ReportEntry[]>("/reports", n);
  const { d: team } = useLoad<TeamMember[]>(
    user.role === "manager" ? "/team" : null as unknown as string,
    n
  );

  const [priorityFilter, setPriorityFilter] = useState<Priority>("all");
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", assignee_id: 0, priority: "medium", due: "" });
  const [creatingTask, setCreatingTask] = useState(false);

  const [reportText, setReportText] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportResult, setReportResult] = useState<ReportSummary | null>(null);

  const [accordion, setAccordion] = useState<Record<string, boolean>>({});

  if (!tasks && !tasksErr) return <Skeleton />;

  const isOverdue = (t: WorkTask) =>
    !!t.due && new Date(t.due) < new Date() && t.status !== "done";

  const filtered =
    priorityFilter === "all"
      ? (tasks ?? [])
      : (tasks ?? []).filter((t) => t.priority === priorityFilter);

  const patchTask = async (id: number, body: { status?: string; blocker?: string }) => {
    await api(`/tasks/${id}`, { method: "PATCH", body });
    setN((v) => v + 1);
  };

  const createTask = async () => {
    if (!newTask.title || !newTask.assignee_id) return;
    setCreatingTask(true);
    try {
      const payload: Record<string, unknown> = {
        title: newTask.title,
        assignee_id: newTask.assignee_id,
        priority: newTask.priority,
      };
      if (newTask.due) payload.due = newTask.due;
      await api("/tasks", { body: payload });
      setNewTask({ title: "", assignee_id: 0, priority: "medium", due: "" });
      setShowNewTask(false);
      setN((v) => v + 1);
    } finally {
      setCreatingTask(false);
    }
  };

  const submitReport = async () => {
    if (!reportText.trim()) return;
    setSubmittingReport(true);
    try {
      const r = await api<ReportSummary>("/reports", { body: { text: reportText } });
      setReportResult(r);
      setReportText("");
      setN((v) => v + 1);
    } finally {
      setSubmittingReport(false);
    }
  };

  const priorityBadge = (p: string) => {
    if (p === "high") return "badge-danger";
    if (p === "medium") return "badge-warning";
    return "badge-slate";
  };

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {/* LEFT — Tasks panel */}
      <div className="lg:col-span-3 space-y-4">
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <h2 className="section-title">My Tasks</h2>
            <span className="badge-cy" style={{ color: "#32DCEB" }}>
              {(tasks ?? []).length}
            </span>
          </div>
          {user.role === "manager" && (
            <button className="btn" onClick={() => setShowNewTask((v) => !v)}>
              <Plus size={14} />
              New Task
            </button>
          )}
        </div>

        {/* Priority filter tabs */}
        <div style={{ display: "flex", gap: "0.25rem", borderBottom: "1px solid #26384B" }}>
          {PRIORITY_FILTERS.map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              style={{
                padding: "0.4rem 1rem",
                fontSize: "0.8rem",
                fontWeight: 500,
                cursor: "pointer",
                background: priorityFilter === p ? "rgba(50,220,235,0.1)" : "transparent",
                color: priorityFilter === p ? "#32DCEB" : "#9BAABD",
                borderBottom: priorityFilter === p ? "2px solid #32DCEB" : "2px solid transparent",
                border: "none",
                outline: "none",
                transition: "all 0.15s",
              }}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>

        {/* New task form (manager only) */}
        <AnimatePresence>
          {showNewTask && (
            <motion.div
              key="new-task-form"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="card"
              style={{ overflow: "hidden" }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <input
                  className="field"
                  placeholder="Task title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                />
                <select
                  className="field"
                  value={newTask.assignee_id}
                  onChange={(e) => setNewTask({ ...newTask, assignee_id: Number(e.target.value) })}
                >
                  <option value={0}>Select assignee…</option>
                  {(team ?? []).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <select
                  className="field"
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <input
                  className="field"
                  type="date"
                  value={newTask.due}
                  onChange={(e) => setNewTask({ ...newTask, due: e.target.value })}
                />
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    className="btn"
                    disabled={!newTask.title || !newTask.assignee_id || creatingTask}
                    onClick={createTask}
                  >
                    {creatingTask ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                    Create Task
                  </button>
                  <button className="btn-ghost" onClick={() => setShowNewTask(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Task list */}
        {filtered.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "3rem", gap: "0.75rem" }}>
            <Briefcase size={36} style={{ color: "#9BAABD", opacity: 0.4 }} />
            <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>No tasks found</p>
          </div>
        ) : (
          <motion.div variants={listContainer} initial="hidden" animate="show" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {filtered.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                isOverdue={isOverdue(t)}
                onPatch={patchTask}
                priorityBadge={priorityBadge}
              />
            ))}
          </motion.div>
        )}
      </div>

      {/* RIGHT — Reports panel */}
      <div className="lg:col-span-2 space-y-5">
        {/* Submit report (employee) */}
        <div className="card space-y-3">
          <h2 className="section-title" style={{ fontSize: "1rem" }}>Daily Report</h2>
          <div>
            <textarea
              className="field"
              placeholder="Describe what you completed today, any blockers..."
              style={{ minHeight: "140px", resize: "vertical" }}
              value={reportText}
              onChange={(e) => { if (e.target.value.length <= 1000) setReportText(e.target.value); }}
            />
            <p style={{ fontSize: "0.75rem", color: "#9BAABD", textAlign: "right", marginTop: "0.25rem" }}>
              {reportText.length}/1000
            </p>
          </div>
          <button className="btn" disabled={!reportText.trim() || submittingReport} onClick={submitReport}>
            {submittingReport ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {submittingReport ? "Submitting…" : "Submit Report"}
          </button>

          <AnimatePresence>
            {reportResult && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="card-sm"
                style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}
              >
                {(reportResult.completed ?? []).map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.8rem" }}>
                    <CheckCircle size={13} style={{ color: "#32D583", marginTop: "1px", flexShrink: 0 }} />
                    <span style={{ color: "#F4F7FB" }}>{item}</span>
                  </div>
                ))}
                {(reportResult.blockers ?? []).map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.8rem" }}>
                    <AlertTriangle size={13} style={{ color: "#F5B942", marginTop: "1px", flexShrink: 0 }} />
                    <span style={{ color: "#F4F7FB" }}>{item}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Report history */}
        <div className="card space-y-3">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <h2 className="section-title" style={{ fontSize: "1rem", flex: 1 }}>Report History</h2>
            {reps && reps.length > 0 && (
              <span className="badge-cy" style={{ color: "#32DCEB" }}>{Math.min(reps.length, 10)}</span>
            )}
          </div>
          {!reps || reps.length === 0 ? (
            <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>No reports yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {reps.slice(0, 10).map((r, idx) => {
                const key = r.id != null ? String(r.id) : String(idx);
                const dateStr = (r.at || r.created_at || "").slice(0, 10);
                const author = r.author || r.user;
                const isOpen = !!accordion[key];
                return (
                  <div key={key} className="card-sm" style={{ overflow: "hidden" }}>
                    <button
                      onClick={() => setAccordion((a) => ({ ...a, [key]: !a[key] }))}
                      style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "transparent", border: "none", cursor: "pointer", padding: 0, gap: "0.5rem" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: "0.8rem", color: "#F4F7FB", fontWeight: 500 }}>{dateStr}</span>
                        {author && <span style={{ fontSize: "0.75rem", color: "#9BAABD" }}>{author}</span>}
                      </div>
                      {isOpen
                        ? <ChevronUp size={14} style={{ color: "#9BAABD", flexShrink: 0 }} />
                        : <ChevronDown size={14} style={{ color: "#9BAABD", flexShrink: 0 }} />}
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          style={{ overflow: "hidden" }}
                        >
                          <div style={{ paddingTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                            {(r.summary?.completed ?? []).map((item, i) => (
                              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.78rem" }}>
                                <CheckCircle size={12} style={{ color: "#32D583", marginTop: "1px", flexShrink: 0 }} />
                                <span style={{ color: "#F4F7FB" }}>{item}</span>
                              </div>
                            ))}
                            {(r.summary?.blockers ?? []).map((item, i) => (
                              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.78rem" }}>
                                <AlertTriangle size={12} style={{ color: "#F5B942", marginTop: "1px", flexShrink: 0 }} />
                                <span style={{ color: "#F5B942" }}>{item}</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskCard({
  task,
  isOverdue,
  onPatch,
  priorityBadge,
}: {
  task: WorkTask;
  isOverdue: boolean;
  onPatch: (id: number, body: { status?: string; blocker?: string }) => void;
  priorityBadge: (p: string) => string;
}) {
  return (
    <motion.div variants={listItem} className="glass-sm card-hover" style={{ padding: "0.875rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem" }}>
        <span style={{ fontWeight: 500, fontSize: "0.9rem", color: "#F4F7FB", flex: 1 }}>{task.title}</span>
        <span className={priorityBadge(task.priority)}>{task.priority}</span>
      </div>

      {task.due && (
        <div style={{ fontSize: "0.75rem", color: isOverdue ? "#F06472" : "#9BAABD" }}>
          Due: {task.due}
          {isOverdue && <span className="badge-danger" style={{ marginLeft: "0.4rem", fontSize: "0.65rem" }}>Overdue</span>}
        </div>
      )}

      <select
        className="field"
        style={{ fontSize: "0.8rem" }}
        value={task.status}
        onChange={(e) => onPatch(task.id, { status: e.target.value })}
      >
        <option value="todo">Todo</option>
        <option value="in_progress">In Progress</option>
        <option value="blocked">Blocked</option>
        <option value="done">Done</option>
      </select>

      {task.blocker && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", background: "rgba(245,185,66,0.08)", border: "1px solid rgba(245,185,66,0.2)", borderRadius: "6px", padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}>
          <AlertTriangle size={12} style={{ color: "#F5B942", marginTop: "1px", flexShrink: 0 }} />
          <span style={{ color: "#F5B942" }}>{task.blocker}</span>
        </div>
      )}

      <button
        className="btn-ghost"
        style={{ alignSelf: "flex-start", fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
        onClick={() => {
          const result = window.prompt("Describe the blocker:");
          if (result) onPatch(task.id, { blocker: result });
        }}
      >
        Report Blocker
      </button>
    </motion.div>
  );
}

// ─── Recruitment ──────────────────────────────────────────────────────────────

export function Recruitment({ user }: { user: User }) {
  const [n, setN] = useState(0);
  const { d: candidates } = useLoad<Candidate[]>("/recruitment/candidates", n);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [candidateTabs, setCandidateTabs] = useState<Record<number, "skills" | "education" | "experience" | "projects">>({});
  const [deptCodes, setDeptCodes] = useState<Record<string, string>>({});

  const { toasts, show: showToast } = useToast();

  const handleFile = (f: File | undefined) => { if (f) setFile(f); };

  const upload = async () => {
    if (!name || !email || !file) return;
    setUploading(true);
    setUploadError("");
    setUploadSuccess("");
    try {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("email", email);
      fd.append("file", file);
      await api("/recruitment/candidates", { form: fd });
      setName("");
      setEmail("");
      setFile(null);
      setN((v) => v + 1);
      setUploadSuccess("Candidate analysed successfully");
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const approve = async (cid: number, deptCode: string) => {
    try {
      const qs = deptCode ? `?department_code=${encodeURIComponent(deptCode)}` : "";
      await api(`/recruitment/candidates/${cid}/approve${qs}`, { method: "POST" });
      showToast("Candidate approved");
      setN((v) => v + 1);
    } catch (err) {
      showToast((err as Error).message, false);
    }
  };

  const initials = (n: string) =>
    n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const statusBadge = (s: string) => {
    if (s === "review") return "badge-warning";
    if (s === "approved") return "badge-success";
    if (s === "rejected") return "badge-danger";
    if (s === "interview") return "badge-cy";
    return "badge-slate";
  };

  const matchColor = (pct: number) => {
    if (pct >= 70) return "#32D583";
    if (pct >= 50) return "#F5B942";
    return "#F06472";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <ToastStack toasts={toasts} />

      {/* Upload section */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <h2 className="section-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Upload size={16} style={{ color: "#32DCEB" }} />
          Upload Resume
        </h2>

        {/* Drag-and-drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
          onClick={() => fileRef.current?.click()}
          style={{
            border: dragging ? "2px solid #32DCEB" : "2px dashed rgba(50,220,235,0.3)",
            background: dragging ? "rgba(50,220,235,0.05)" : "transparent",
            borderRadius: "12px",
            padding: "2rem",
            cursor: "pointer",
            textAlign: "center",
            transition: "all 0.2s",
          }}
        >
          <Upload size={48} style={{ color: "#9BAABD", margin: "0 auto 0.75rem" }} />
          {file ? (
            <p style={{ color: "#32DCEB", fontWeight: 500 }}>{file.name}</p>
          ) : (
            <>
              <p style={{ color: "#F4F7FB" }}>Drop resume here or click to browse</p>
              <p style={{ color: "#9BAABD", fontSize: "0.8rem", marginTop: "0.25rem" }}>PDF, DOCX supported</p>
            </>
          )}
        </div>
        <input ref={fileRef} type="file" accept=".pdf,.docx" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files?.[0])} />

        <input className="field" placeholder="Candidate name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="field" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />

        <button className="btn" disabled={!name || !email || !file || uploading} onClick={upload}>
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          {uploading ? "Analysing…" : "Analyse Resume"}
        </button>

        {uploadError && <p style={{ color: "#F06472", fontSize: "0.8rem" }}>{uploadError}</p>}
        {uploadSuccess && <p style={{ color: "#32D583", fontSize: "0.8rem" }}>{uploadSuccess}</p>}
      </div>

      {/* Candidate list */}
      {candidates && candidates.length === 0 && (
        <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>No candidates yet. Upload a resume to begin.</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(candidates ?? []).map((c) => {
          const isExpanded = !!expanded[c.id];
          const activeTab = candidateTabs[c.id] ?? "skills";
          const TAB_LIST = ["skills", "education", "experience", "projects"] as const;

          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card card-hover" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {/* Header row */}
              <button
                onClick={() => setExpanded((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "transparent", border: "none", cursor: "pointer", padding: 0, textAlign: "left", width: "100%" }}
              >
                <div style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(50,220,235,0.2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#32DCEB", fontWeight: 700, fontSize: "0.85rem", flexShrink: 0 }}>
                  {initials(c.name)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: "#F4F7FB", fontSize: "0.9rem" }}>{c.name}</div>
                  <div style={{ color: "#9BAABD", fontSize: "0.78rem" }}>{c.email}</div>
                </div>
                <span className={statusBadge(c.status)}>{c.status}</span>
                {isExpanded ? <ChevronUp size={14} style={{ color: "#9BAABD", flexShrink: 0 }} /> : <ChevronDown size={14} style={{ color: "#9BAABD", flexShrink: 0 }} />}
              </button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ overflow: "hidden" }}
                  >
                    {/* Tabs */}
                    <div style={{ display: "flex", gap: "0.25rem", borderBottom: "1px solid #26384B", marginBottom: "0.75rem" }}>
                      {TAB_LIST.map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setCandidateTabs((prev) => ({ ...prev, [c.id]: tab }))}
                          style={{
                            padding: "0.3rem 0.6rem",
                            fontSize: "0.75rem",
                            fontWeight: 500,
                            cursor: "pointer",
                            background: activeTab === tab ? "rgba(50,220,235,0.1)" : "transparent",
                            color: activeTab === tab ? "#32DCEB" : "#9BAABD",
                            borderBottom: activeTab === tab ? "2px solid #32DCEB" : "2px solid transparent",
                            border: "none",
                            outline: "none",
                            transition: "all 0.15s",
                          }}
                        >
                          {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                      ))}
                    </div>

                    {/* Tab content */}
                    {activeTab === "skills" && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                        {(c.parsed.skills ?? []).map((s, i) => <span key={i} className="chip">{s}</span>)}
                        {(c.parsed.skills ?? []).length === 0 && <p style={{ color: "#9BAABD", fontSize: "0.8rem" }}>No skills extracted.</p>}
                      </div>
                    )}
                    {activeTab === "education" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        {(c.parsed.education ?? []).map((item, i) => <p key={i} style={{ fontSize: "0.82rem", color: "#F4F7FB" }}>{item}</p>)}
                        {(c.parsed.education ?? []).length === 0 && <p style={{ color: "#9BAABD", fontSize: "0.8rem" }}>No education data.</p>}
                      </div>
                    )}
                    {activeTab === "experience" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        {(c.parsed.experience ?? []).map((item, i) => <p key={i} style={{ fontSize: "0.82rem", color: "#F4F7FB" }}>{item}</p>)}
                        {(c.parsed.experience ?? []).length === 0 && <p style={{ color: "#9BAABD", fontSize: "0.8rem" }}>No experience data.</p>}
                      </div>
                    )}
                    {activeTab === "projects" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        {(c.parsed.projects ?? []).map((item, i) => <p key={i} style={{ fontSize: "0.82rem", color: "#F4F7FB" }}>{item}</p>)}
                        {(c.parsed.projects ?? []).length === 0 && <p style={{ color: "#9BAABD", fontSize: "0.8rem" }}>No projects data.</p>}
                      </div>
                    )}

                    {/* Role recommendations */}
                    {c.recommendations.length > 0 && (
                      <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        {c.recommendations.map((rec) => {
                          const deptKey = `${c.id}-${rec.role}`;
                          const matchedSkills = rec.matched_skills ?? [];
                          const gapSkills = rec.gap_skills ?? rec.gaps ?? [];
                          return (
                            <div key={rec.role} className="card-sm" style={{ padding: "0.75rem" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                                <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "#F4F7FB" }}>{rec.role}</span>
                                {rec.department_code && <span style={{ fontSize: "0.75rem", color: "#9BAABD" }}>{rec.department_code}</span>}
                              </div>

                              {/* Match bar */}
                              <div style={{ background: "rgba(255,255,255,0.08)", height: "0.5rem", borderRadius: "999px", marginBottom: "0.25rem", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${rec.match}%`, background: matchColor(rec.match), borderRadius: "999px", transition: "width 0.7s ease" }} />
                              </div>
                              <p style={{ fontSize: "0.75rem", color: matchColor(rec.match), marginBottom: "0.5rem" }}>{rec.match}% match</p>

                              {matchedSkills.length > 0 && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", marginBottom: "0.375rem" }}>
                                  {matchedSkills.map((s, i) => (
                                    <span key={i} className="tag" style={{ color: "#32D583", border: "1px solid rgba(50,213,131,0.3)", background: "rgba(50,213,131,0.08)" }}>{s}</span>
                                  ))}
                                </div>
                              )}
                              {gapSkills.length > 0 && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", marginBottom: "0.5rem" }}>
                                  {gapSkills.map((s, i) => (
                                    <span key={i} className="tag" style={{ color: "#F06472", border: "1px solid rgba(240,100,114,0.3)", background: "rgba(240,100,114,0.08)" }}>{s}</span>
                                  ))}
                                </div>
                              )}

                              {user.role === "hr" && c.status !== "approved" && (
                                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                                  <input
                                    className="field"
                                    style={{ fontSize: "0.8rem", flex: 1 }}
                                    placeholder="Dept code"
                                    value={deptCodes[deptKey] ?? rec.department_code ?? ""}
                                    onChange={(e) => setDeptCodes((prev) => ({ ...prev, [deptKey]: e.target.value }))}
                                  />
                                  <button
                                    className="btn"
                                    style={{ fontSize: "0.78rem", padding: "0.3rem 0.75rem" }}
                                    onClick={() => approve(c.id, deptCodes[deptKey] ?? rec.department_code ?? "")}
                                  >
                                    <CheckCircle size={12} /> Approve
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Reverse ──────────────────────────────────────────────────────────────────

const FEEDBACK_CATEGORIES = [
  { value: "confusing-instructions", label: "Confusing Instructions" },
  { value: "missing-documentation", label: "Missing Documentation" },
  { value: "contradictory-policies", label: "Contradictory Policies" },
  { value: "unnecessary-approval-steps", label: "Unnecessary Approval Steps" },
  { value: "difficult-process", label: "Difficult Process" },
  { value: "general-feedback", label: "General Feedback" },
];

function deriveCategory(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("doc")) return "Documentation Gap";
  if (t.includes("unclear") || t.includes("confus")) return "Unclear Instructions";
  if (t.includes("policy")) return "Policy Issue";
  return "Process Friction";
}

export function Reverse({ user }: { user: User }) {
  const [n, setN] = useState(0);
  const { d: orgIssues } = useLoad<OrgIssue[]>("/org/issues", n);

  // Stat derivations
  const issueList = orgIssues ?? [];
  const totalIssues = issueList.length;
  const docGaps = issueList.filter((i) => {
    const haystack = (i.title + " " + i.process).toLowerCase();
    return haystack.includes("doc") || haystack.includes("documentation");
  }).length;
  const unclearInstructions = issueList.filter((i) => {
    const haystack = (i.title + " " + i.evidence).toLowerCase();
    return haystack.includes("unclear") || haystack.includes("confusing");
  }).length;
  const improvementOpportunities = issueList.filter((i) => i.status === "open").length;

  // Feedback form
  const [category, setCategory] = useState("confusing-instructions");
  const [department, setDepartment] = useState("");
  const [relatedProcess, setRelatedProcess] = useState("");
  const [description, setDescription] = useState("");
  const [impactLevel, setImpactLevel] = useState("medium");
  const [descError, setDescError] = useState("");
  const [submittingFb, setSubmittingFb] = useState(false);
  const [fbSuccess, setFbSuccess] = useState(false);

  // AI analysis preview
  interface AiPreview { detectedCategory: string; summary: string; possibleRootCause: string; suggestedImprovement: string; }
  const [aiPreview, setAiPreview] = useState<AiPreview | null>(null);

  // HR analyse
  const [analysing, setAnalysing] = useState(false);
  const { toasts, show: showToast } = useToast();

  const submitFeedback = async () => {
    if (description.trim().length < 20) {
      setDescError("Description must be at least 20 characters.");
      return;
    }
    setDescError("");
    setSubmittingFb(true);
    try {
      await api("/org/feedback", { body: { topic: category, text: description } });
      const preview: AiPreview = {
        detectedCategory: deriveCategory(description),
        summary: description.slice(0, 100) + (description.length > 100 ? "..." : ""),
        possibleRootCause: "Manual process without documented owner",
        suggestedImprovement: "Schedule a process review with the relevant team lead",
      };
      setAiPreview(preview);
      setFbSuccess(true);
      setCategory("confusing-instructions");
      setDepartment("");
      setRelatedProcess("");
      setDescription("");
      setImpactLevel("medium");
      setTimeout(() => setFbSuccess(false), 4000);
    } finally {
      setSubmittingFb(false);
    }
  };

  const analyse = async () => {
    setAnalysing(true);
    try {
      const r = await api<{ new_findings?: number }>("/org/analyse", { method: "POST" });
      showToast(`Found ${r.new_findings ?? 0} new findings`);
      setN((v) => v + 1);
    } catch (err) {
      showToast((err as Error).message, false);
    } finally {
      setAnalysing(false);
    }
  };

  const patchIssue = async (id: number, body: { status: string }) => {
    await api(`/org/issues/${id}`, { method: "PATCH", body });
    setN((v) => v + 1);
  };

  const severityBadge = (s: string) => {
    if (s === "critical") return "badge-danger";
    if (s === "high") return "badge-rose";
    if (s === "medium") return "badge-warning";
    return "badge-slate";
  };

  const STAT_CARDS = [
    { label: "Total Issues", value: totalIssues, accent: "#32DCEB" },
    { label: "Doc Gaps", value: docGaps, accent: "#39CDBB" },
    { label: "Unclear Instructions", value: unclearInstructions, accent: "#438BFF" },
    { label: "Improvement Opportunities", value: improvementOpportunities, accent: "#F5B942" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <ToastStack toasts={toasts} />

      {/* 4 stat cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {STAT_CARDS.map((card, i) => (
          <div
            key={i}
            style={{
              background: "rgba(17,30,48,0.8)",
              border: "1px solid #26384B",
              borderRadius: "12px",
              padding: "20px",
              borderBottom: `2px solid ${card.accent}`,
            }}
          >
            <div style={{ fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.5rem" }}>{card.label}</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#F4F7FB" }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* LEFT — Feedback form */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
          <h2 className="section-title" style={{ fontSize: "1rem" }}>Submit Feedback</h2>

          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {FEEDBACK_CATEGORIES.map((fc) => (
              <option key={fc.value} value={fc.value}>{fc.label}</option>
            ))}
          </select>

          <input className="field" placeholder="Your department" value={department} onChange={(e) => setDepartment(e.target.value)} />
          <input className="field" placeholder="Related process or document" value={relatedProcess} onChange={(e) => setRelatedProcess(e.target.value)} />

          <div>
            <textarea
              className="field"
              style={{ minHeight: "100px", resize: "vertical" }}
              placeholder="Describe the issue or suggestion (min 20 chars)..."
              value={description}
              onChange={(e) => { setDescription(e.target.value); if (descError) setDescError(""); }}
            />
            {descError && <p style={{ color: "#F06472", fontSize: "0.75rem", marginTop: "0.25rem" }}>{descError}</p>}
          </div>

          <select className="field" value={impactLevel} onChange={(e) => setImpactLevel(e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <button className="btn" disabled={!description.trim() || submittingFb} onClick={submitFeedback}>
            {submittingFb ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {submittingFb ? "Submitting…" : "Submit Feedback"}
          </button>

          <AnimatePresence>
            {fbSuccess && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#32D583", fontSize: "0.875rem" }}
              >
                <CheckCircle size={15} />
                Feedback submitted — thank you.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT — AI Analysis Preview */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
          <h2 className="section-title" style={{ fontSize: "1rem" }}>AI Analysis Preview</h2>

          {!aiPreview ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", gap: "0.75rem", textAlign: "center" }}>
              <Bot size={36} style={{ color: "#9BAABD" }} />
              <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>Submit feedback to see AI analysis</p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-sm"
              style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}
            >
              <p style={{ color: "#9BAABD", fontSize: "0.75rem" }}>Analysis Preview (rule-based)</p>
              <div>
                <span className="badge-cy" style={{ color: "#32DCEB" }}>{aiPreview.detectedCategory}</span>
              </div>
              <div>
                <p style={{ fontSize: "0.75rem", color: "#9BAABD", marginBottom: "0.25rem" }}>Summary</p>
                <p style={{ fontSize: "0.85rem", color: "#F4F7FB" }}>{aiPreview.summary}</p>
              </div>
              <div>
                <p style={{ fontSize: "0.75rem", color: "#F5B942", marginBottom: "0.25rem" }}>Possible Root Cause</p>
                <p style={{ fontSize: "0.85rem", color: "#F4F7FB" }}>{aiPreview.possibleRootCause}</p>
              </div>
              <div>
                <p style={{ fontSize: "0.75rem", color: "#39CDBB", marginBottom: "0.25rem" }}>Suggested Improvement</p>
                <p style={{ fontSize: "0.85rem", color: "#F4F7FB" }}>{aiPreview.suggestedImprovement}</p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* HR-only section */}
      {user.role === "hr" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <button className="btn" disabled={analysing} onClick={analyse}>
              {analysing ? <Loader2 size={14} className="animate-spin" /> : null}
              Analyse Feedback
            </button>
          </div>

          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h2 className="section-title" style={{ fontSize: "1rem" }}>
              <AlertTriangle size={15} style={{ display: "inline", marginRight: "0.4rem", color: "#F5B942" }} />
              Organizational Issues
            </h2>

            {issueList.length === 0 ? (
              <p style={{ color: "#9BAABD", fontSize: "0.875rem" }}>No issues found.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #26384B" }}>
                      {["Title", "Severity", "Process", "Evidence", "Status"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: "0.5rem 0.75rem", color: "#9BAABD", fontWeight: 600, fontSize: "0.75rem" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {issueList.map((issue) => (
                      <tr key={issue.id} style={{ borderBottom: "1px solid rgba(38,56,75,0.5)" }}>
                        <td style={{ padding: "0.5rem 0.75rem", color: "#F4F7FB" }}>{issue.title}</td>
                        <td style={{ padding: "0.5rem 0.75rem" }}>
                          <span className={severityBadge(issue.severity)}>{issue.severity}</span>
                        </td>
                        <td style={{ padding: "0.5rem 0.75rem" }}>
                          <span className="chip">{issue.process}</span>
                        </td>
                        <td style={{ padding: "0.5rem 0.75rem", color: "#9BAABD", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {issue.evidence}
                        </td>
                        <td style={{ padding: "0.5rem 0.75rem" }}>
                          <select
                            className="field"
                            style={{ fontSize: "0.78rem" }}
                            value={issue.status}
                            onChange={(e) => patchIssue(issue.id, { status: e.target.value })}
                          >
                            <option value="open">Open</option>
                            <option value="investigating">Investigating</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Assistant ────────────────────────────────────────────────────────────────

interface Message {
  role: "user" | "assistant";
  text: string;
  sources?: string[];
}

const SUGGESTED_QUESTIONS = [
  "What's the leave policy?",
  "How do I set up Docker locally?",
  "What are my onboarding tasks?",
  "Who do I contact for IT support?",
];

const BOUNCE_KEYFRAMES = `@keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }`;

export function Assistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);

  // Load history on mount
  useEffect(() => {
    api<Array<{ role: "user" | "assistant"; content?: string; text?: string; answer?: string; sources?: string[] }>>("/assistant/history")
      .then((history) => {
        if (history && history.length > 0) {
          setMessages(
            history.map((h) => ({
              role: h.role,
              text: h.text ?? h.content ?? h.answer ?? "",
              sources: h.sources,
            }))
          );
        }
      })
      .catch(() => {/* ignore */});
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (question?: string) => {
    const text = (question ?? input).trim();
    if (!text || loading) return;
    setInput("");
    setLoading(true);
    setMessages((prev) => [...prev, { role: "user", text }]);
    try {
      const r = await api<{ answer: string; sources?: string[] }>("/assistant/ask", { body: { question: text } });
      setMessages((prev) => [...prev, { role: "assistant", text: r.answer, sources: r.sources ?? [] }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "500px" }}>
      <style>{BOUNCE_KEYFRAMES}</style>

      {/* Messages area */}
      <div
        ref={messagesRef}
        style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.75rem", padding: "1rem" }}
      >
        {messages.length === 0 && !loading && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1rem", textAlign: "center", padding: "2rem" }}>
            <Bot size={48} style={{ color: "#32DCEB" }} />
            <p style={{ color: "#9BAABD", fontSize: "0.9rem" }}>Ask me anything about your workplace</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  className="glass-sm card-hover"
                  onClick={() => { setInput(q); send(q); }}
                  style={{ padding: "0.375rem 0.875rem", fontSize: "0.8rem", cursor: "pointer", border: "none", color: "#32DCEB" }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) =>
          msg.role === "user" ? (
            <div key={i} style={{ display: "flex", justifyContent: "flex-end" }}>
              <div
                style={{
                  background: "rgba(50,220,235,0.12)",
                  color: "#F4F7FB",
                  borderRadius: "12px 12px 4px 12px",
                  padding: "0.5rem 0.875rem",
                  maxWidth: "80%",
                  alignSelf: "flex-end",
                  fontSize: "0.9rem",
                }}
              >
                {msg.text}
              </div>
            </div>
          ) : (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignSelf: "flex-start", maxWidth: "85%", gap: "0.375rem" }}>
              <div className="glass-sm" style={{ padding: "0.75rem 1rem", fontSize: "0.9rem", color: "#F4F7FB" }}>
                {msg.text}
              </div>
              {msg.sources && msg.sources.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                  {msg.sources.map((s, si) => (
                    <span key={si} className="badge-slate" style={{ fontSize: "0.7rem" }}>{s}</span>
                  ))}
                </div>
              )}
            </div>
          )
        )}

        {/* Typing indicator */}
        {loading && (
          <div style={{ alignSelf: "flex-start", display: "flex", gap: "0.375rem", padding: "0.75rem 1rem", background: "rgba(17,30,48,0.8)", border: "1px solid #26384B", borderRadius: "4px 12px 12px 12px" }}>
            {([0, 0.2, 0.4] as const).map((delay, i) => (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  width: "7px",
                  height: "7px",
                  borderRadius: "50%",
                  background: "#32DCEB",
                  margin: "0 2px",
                  animation: "bounce 1.2s infinite",
                  animationDelay: `${delay}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Input area */}
      <div style={{ borderTop: "1px solid #26384B", padding: "0.75rem 1rem", display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
        <button className="btn-ghost" onClick={() => setMessages([])} title="Clear conversation" style={{ flexShrink: 0 }}>
          <Trash2 size={14} />
          Clear
        </button>
        <div style={{ flex: 1, position: "relative" }}>
          <textarea
            className="field"
            rows={1}
            style={{ resize: "none", width: "100%" }}
            placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
          />
          <p style={{ fontSize: "0.7rem", color: "#9BAABD", textAlign: "right", marginTop: "0.2rem" }}>{input.length}/500</p>
        </div>
        <button className="btn" disabled={!input.trim() || loading} onClick={() => send()} style={{ flexShrink: 0 }}>
          <Send size={14} />
          Send
        </button>
      </div>
    </div>
  );
}
