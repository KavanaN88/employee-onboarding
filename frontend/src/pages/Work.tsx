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
            style={{
              background: "#142440",
              border: `1px solid ${t.ok ? "rgba(34,197,94,0.3)" : "rgba(244,63,94,0.3)"}`,
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.6rem 1rem",
              fontSize: "0.875rem",
              color: t.ok ? "#22C55E" : "#F43F5E",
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

// ─── Status badge helpers ─────────────────────────────────────────────────────

function taskStatusStyle(status: string): React.CSSProperties {
  if (status === "done")
    return { backgroundColor: "rgba(34,197,94,0.15)", color: "#22C55E", border: "1px solid rgba(34,197,94,0.3)" };
  if (status === "in_progress")
    return { backgroundColor: "rgba(65,105,245,0.15)", color: "#4169F5", border: "1px solid rgba(65,105,245,0.3)" };
  if (status === "blocked")
    return { backgroundColor: "rgba(244,63,94,0.15)", color: "#F43F5E", border: "1px solid rgba(244,63,94,0.3)" };
  // todo / pending
  return { backgroundColor: "rgba(245,158,11,0.15)", color: "#F59E0B", border: "1px solid rgba(245,158,11,0.3)" };
}

function priorityDotColor(priority: string): string {
  if (priority === "high") return "#F43F5E";
  if (priority === "medium") return "#F59E0B";
  return "#A8B5CA";
}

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

  return (
    <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: "1.25rem" }}>
      {/* LEFT — Tasks panel */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <h2 style={{ fontWeight: 700, fontSize: "1.1rem", color: "#F8FAFC", margin: 0 }}>My Tasks</h2>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 600,
                padding: "1px 8px",
                borderRadius: 999,
                backgroundColor: "rgba(39,199,217,0.1)",
                color: "#27C7D9",
                border: "1px solid rgba(39,199,217,0.2)",
              }}
            >
              {(tasks ?? []).length}
            </span>
          </div>
          {user.role === "manager" && (
            <button style={BTN_PRIMARY_STYLE} onClick={() => setShowNewTask((v) => !v)}>
              <Plus size={14} />
              New Task
            </button>
          )}
        </div>

        {/* Priority filter tabs */}
        <div style={{ display: "flex", gap: "0.25rem", borderBottom: "1px solid #263B5B" }}>
          {PRIORITY_FILTERS.map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              style={{
                padding: "0.4rem 1rem",
                fontSize: "0.8rem",
                fontWeight: 500,
                cursor: "pointer",
                background: "transparent",
                color: priorityFilter === p ? "#27C7D9" : "#A8B5CA",
                borderBottom: priorityFilter === p ? "2px solid #27C7D9" : "2px solid transparent",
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
              style={{ ...CARD_STYLE, overflow: "hidden" } as any}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <input
                  style={INPUT_STYLE}
                  placeholder="Task title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                />
                <select
                  style={INPUT_STYLE}
                  value={newTask.assignee_id}
                  onChange={(e) => setNewTask({ ...newTask, assignee_id: Number(e.target.value) })}
                >
                  <option value={0}>Select assignee…</option>
                  {(team ?? []).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <select
                  style={INPUT_STYLE}
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <input
                  style={INPUT_STYLE}
                  type="date"
                  value={newTask.due}
                  onChange={(e) => setNewTask({ ...newTask, due: e.target.value })}
                />
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    style={{ ...BTN_PRIMARY_STYLE, opacity: !newTask.title || !newTask.assignee_id || creatingTask ? 0.5 : 1 }}
                    disabled={!newTask.title || !newTask.assignee_id || creatingTask}
                    onClick={createTask}
                  >
                    {creatingTask ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Plus size={14} />}
                    Create Task
                  </button>
                  <button style={BTN_GHOST_STYLE} onClick={() => setShowNewTask(false)}>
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
            <Briefcase size={36} style={{ color: "#A8B5CA", opacity: 0.4 }} />
            <p style={{ color: "#A8B5CA", fontSize: "0.875rem", margin: 0 }}>No tasks found</p>
          </div>
        ) : (
          <motion.div variants={listContainer} initial="hidden" animate="show" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {filtered.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                isOverdue={isOverdue(t)}
                onPatch={patchTask}
              />
            ))}
          </motion.div>
        )}
      </div>

      {/* RIGHT — Reports panel */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {/* Submit report */}
        <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <h2 style={{ fontWeight: 700, fontSize: "1rem", color: "#F8FAFC", margin: 0 }}>Daily Report</h2>
          <div>
            <textarea
              style={{ ...INPUT_STYLE, minHeight: "140px", resize: "vertical" }}
              placeholder="Describe what you completed today, any blockers..."
              value={reportText}
              onChange={(e) => { if (e.target.value.length <= 1000) setReportText(e.target.value); }}
            />
            <p style={{ fontSize: "0.75rem", color: "#A8B5CA", textAlign: "right", marginTop: "0.25rem" }}>
              {reportText.length}/1000
            </p>
          </div>
          <button
            style={{ ...BTN_PRIMARY_STYLE, opacity: !reportText.trim() || submittingReport ? 0.5 : 1 }}
            disabled={!reportText.trim() || submittingReport}
            onClick={submitReport}
          >
            {submittingReport ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={14} />}
            {submittingReport ? "Submitting…" : "Submit Report"}
          </button>

          <AnimatePresence>
            {reportResult && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ ...CARD_SM_STYLE, display: "flex", flexDirection: "column", gap: "0.375rem" } as any}
              >
                {(reportResult.completed ?? []).map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.8rem" }}>
                    <CheckCircle size={13} style={{ color: "#22C55E", marginTop: "1px", flexShrink: 0 }} />
                    <span style={{ color: "#F8FAFC" }}>{item}</span>
                  </div>
                ))}
                {(reportResult.blockers ?? []).map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.8rem" }}>
                    <AlertTriangle size={13} style={{ color: "#F59E0B", marginTop: "1px", flexShrink: 0 }} />
                    <span style={{ color: "#F8FAFC" }}>{item}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Report history */}
        <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <h2 style={{ fontWeight: 700, fontSize: "1rem", color: "#F8FAFC", margin: 0, flex: 1 }}>Report History</h2>
            {reps && reps.length > 0 && (
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  padding: "1px 8px",
                  borderRadius: 999,
                  backgroundColor: "rgba(39,199,217,0.1)",
                  color: "#27C7D9",
                  border: "1px solid rgba(39,199,217,0.2)",
                }}
              >
                {Math.min(reps.length, 10)}
              </span>
            )}
          </div>
          {!reps || reps.length === 0 ? (
            <p style={{ color: "#A8B5CA", fontSize: "0.875rem", margin: 0 }}>No reports yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {reps.slice(0, 10).map((r, idx) => {
                const key = r.id != null ? String(r.id) : String(idx);
                const dateStr = (r.at || r.created_at || "").slice(0, 10);
                const author = r.author || r.user;
                const isOpen = !!accordion[key];
                return (
                  <div key={key} style={{ ...CARD_SM_STYLE, overflow: "hidden" }}>
                    <button
                      onClick={() => setAccordion((a) => ({ ...a, [key]: !a[key] }))}
                      style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "transparent", border: "none", cursor: "pointer", padding: 0, gap: "0.5rem" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: "0.8rem", color: "#F8FAFC", fontWeight: 500 }}>{dateStr}</span>
                        {author && <span style={{ fontSize: "0.75rem", color: "#A8B5CA" }}>{author}</span>}
                      </div>
                      {isOpen
                        ? <ChevronUp size={14} style={{ color: "#A8B5CA", flexShrink: 0 }} />
                        : <ChevronDown size={14} style={{ color: "#A8B5CA", flexShrink: 0 }} />}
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
                                <CheckCircle size={12} style={{ color: "#22C55E", marginTop: "1px", flexShrink: 0 }} />
                                <span style={{ color: "#F8FAFC" }}>{item}</span>
                              </div>
                            ))}
                            {(r.summary?.blockers ?? []).map((item, i) => (
                              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.78rem" }}>
                                <AlertTriangle size={12} style={{ color: "#F59E0B", marginTop: "1px", flexShrink: 0 }} />
                                <span style={{ color: "#F59E0B" }}>{item}</span>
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
}: {
  task: WorkTask;
  isOverdue: boolean;
  onPatch: (id: number, body: { status?: string; blocker?: string }) => void;
}) {
  const statusStyle = taskStatusStyle(task.status);
  const dotColor = priorityDotColor(task.priority);

  return (
    <motion.div
      variants={listItem}
      style={{ ...CARD_SM_STYLE, display: "flex", flexDirection: "column", gap: "0.5rem" } as any}
      whileHover={{ translateY: -2, boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
          {/* Priority dot */}
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: dotColor,
              flexShrink: 0,
              display: "inline-block",
            }}
          />
          <span style={{ fontWeight: 500, fontSize: "0.9rem", color: "#F8FAFC" }}>{task.title}</span>
        </div>
        {/* Status badge */}
        <span
          style={{
            ...statusStyle,
            fontSize: "0.65rem",
            fontWeight: 600,
            padding: "2px 8px",
            borderRadius: 999,
            flexShrink: 0,
            textTransform: "capitalize",
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: (statusStyle as { color: string }).color,
              display: "inline-block",
            }}
          />
          {task.status.replace("_", " ")}
        </span>
      </div>

      {task.due && (
        <div style={{ fontSize: "0.75rem", color: isOverdue ? "#F43F5E" : "#A8B5CA", display: "flex", alignItems: "center", gap: 6 }}>
          Due: {task.due}
          {isOverdue && (
            <span
              style={{
                fontSize: "0.65rem",
                fontWeight: 600,
                padding: "1px 6px",
                borderRadius: 999,
                backgroundColor: "rgba(244,63,94,0.15)",
                color: "#F43F5E",
                border: "1px solid rgba(244,63,94,0.3)",
              }}
            >
              Overdue
            </span>
          )}
        </div>
      )}

      <select
        style={{ ...INPUT_STYLE, fontSize: "0.8rem" }}
        value={task.status}
        onChange={(e) => onPatch(task.id, { status: e.target.value })}
      >
        <option value="todo">Todo</option>
        <option value="in_progress">In Progress</option>
        <option value="blocked">Blocked</option>
        <option value="done">Done</option>
      </select>

      {task.blocker && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", backgroundColor: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: "6px", padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}>
          <AlertTriangle size={12} style={{ color: "#F59E0B", marginTop: "1px", flexShrink: 0 }} />
          <span style={{ color: "#F59E0B" }}>{task.blocker}</span>
        </div>
      )}

      <button
        style={{ ...BTN_GHOST_STYLE, alignSelf: "flex-start", fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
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

  function candidateStatusStyle(s: string): React.CSSProperties {
    if (s === "review")
      return { backgroundColor: "rgba(245,158,11,0.15)", color: "#F59E0B", border: "1px solid rgba(245,158,11,0.3)" };
    if (s === "approved")
      return { backgroundColor: "rgba(34,197,94,0.15)", color: "#22C55E", border: "1px solid rgba(34,197,94,0.3)" };
    if (s === "rejected")
      return { backgroundColor: "rgba(244,63,94,0.15)", color: "#F43F5E", border: "1px solid rgba(244,63,94,0.3)" };
    if (s === "interview")
      return { backgroundColor: "rgba(39,199,217,0.15)", color: "#27C7D9", border: "1px solid rgba(39,199,217,0.3)" };
    return { backgroundColor: "rgba(168,181,202,0.1)", color: "#A8B5CA", border: "1px solid rgba(168,181,202,0.2)" };
  }

  const matchColor = (pct: number) => {
    if (pct >= 70) return "#22C55E";
    if (pct >= 50) return "#F59E0B";
    return "#F43F5E";
  };

  // Summary counts
  const totalCandidates = (candidates ?? []).length;
  const reviewCount = (candidates ?? []).filter((c) => c.status === "review").length;
  const approvedCount = (candidates ?? []).filter((c) => c.status === "approved").length;
  const rejectedCount = (candidates ?? []).filter((c) => c.status === "rejected").length;

  const SUMMARY_CARDS = [
    { label: "Total", value: totalCandidates, color: "#27C7D9" },
    { label: "In Review", value: reviewCount, color: "#F59E0B" },
    { label: "Approved", value: approvedCount, color: "#22C55E" },
    { label: "Rejected", value: rejectedCount, color: "#F43F5E" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <ToastStack toasts={toasts} />

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem" }}>
        {SUMMARY_CARDS.map((card) => (
          <div
            key={card.label}
            style={{
              ...CARD_SM_STYLE,
              borderBottom: `2px solid ${card.color}`,
            }}
          >
            <p style={{ fontSize: "0.75rem", color: "#A8B5CA", margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.06em" }}>{card.label}</p>
            <p style={{ fontSize: "1.75rem", fontWeight: 700, color: "#F8FAFC", margin: 0 }}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Upload section */}
      <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: "1rem" }}>
        <h2 style={{ fontWeight: 700, fontSize: "1rem", color: "#F8FAFC", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <Upload size={16} style={{ color: "#27C7D9" }} />
          Upload Resume
        </h2>

        {/* Drag-and-drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
          onClick={() => fileRef.current?.click()}
          style={{
            border: dragging ? "2px solid #27C7D9" : "2px dashed rgba(39,199,217,0.3)",
            backgroundColor: dragging ? "rgba(39,199,217,0.05)" : "transparent",
            borderRadius: "12px",
            padding: "2rem",
            cursor: "pointer",
            textAlign: "center",
            transition: "all 0.2s",
          }}
        >
          <Upload size={48} style={{ color: "#A8B5CA", margin: "0 auto 0.75rem" }} />
          {file ? (
            <p style={{ color: "#27C7D9", fontWeight: 500, margin: 0 }}>{file.name}</p>
          ) : (
            <>
              <p style={{ color: "#F8FAFC", margin: "0 0 4px" }}>Drop resume here or click to browse</p>
              <p style={{ color: "#A8B5CA", fontSize: "0.8rem", margin: 0 }}>PDF, DOCX supported</p>
            </>
          )}
        </div>
        <input ref={fileRef} type="file" accept=".pdf,.docx" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files?.[0])} />

        <input style={INPUT_STYLE} placeholder="Candidate name" value={name} onChange={(e) => setName(e.target.value)} />
        <input style={{ ...INPUT_STYLE }} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />

        <button
          style={{ ...BTN_PRIMARY_STYLE, opacity: !name || !email || !file || uploading ? 0.5 : 1 }}
          disabled={!name || !email || !file || uploading}
          onClick={upload}
        >
          {uploading ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <Upload size={15} />}
          {uploading ? "Analysing…" : "Analyse Resume"}
        </button>

        {uploadError && <p style={{ color: "#F43F5E", fontSize: "0.8rem", margin: 0 }}>{uploadError}</p>}
        {uploadSuccess && <p style={{ color: "#22C55E", fontSize: "0.8rem", margin: 0 }}>{uploadSuccess}</p>}
      </div>

      {/* Candidate list */}
      {candidates && candidates.length === 0 && (
        <p style={{ color: "#A8B5CA", fontSize: "0.875rem" }}>No candidates yet. Upload a resume to begin.</p>
      )}

      {/* Candidate table header */}
      {(candidates ?? []).length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ background: "#0B1530" }}>
                {["Name", "Role", "Status", "Date", "Actions"].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "0.6rem 1rem",
                      color: "#A8B5CA",
                      fontWeight: 600,
                      fontSize: "0.75rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      borderBottom: "1px solid #263B5B",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(candidates ?? []).map((c) => (
                <tr key={c.id} style={{ borderBottom: "1px solid #263B5B", background: "#142440" }}>
                  <td style={{ padding: "0.6rem 1rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", backgroundColor: "rgba(39,199,217,0.2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#27C7D9", fontWeight: 700, fontSize: "0.75rem", flexShrink: 0 }}>
                        {initials(c.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: "#F8FAFC" }}>{c.name}</div>
                        <div style={{ color: "#A8B5CA", fontSize: "0.75rem" }}>{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "0.6rem 1rem", color: "#A8B5CA" }}>
                    {c.recommendations[0]?.role ?? "—"}
                  </td>
                  <td style={{ padding: "0.6rem 1rem" }}>
                    <span
                      style={{
                        ...candidateStatusStyle(c.status),
                        fontSize: "0.7rem",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 999,
                        textTransform: "capitalize",
                      }}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td style={{ padding: "0.6rem 1rem", color: "#A8B5CA", fontSize: "0.8rem" }}>—</td>
                  <td style={{ padding: "0.6rem 1rem" }}>
                    {user.role === "hr" && c.status !== "approved" && (
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          style={{ ...BTN_PRIMARY_STYLE, fontSize: "0.75rem", padding: "3px 10px" }}
                          onClick={() => approve(c.id, deptCodes[`${c.id}`] ?? c.recommendations[0]?.department_code ?? "")}
                        >
                          <CheckCircle size={12} /> Approve
                        </button>
                        <button style={{ ...BTN_GHOST_STYLE, fontSize: "0.75rem", padding: "3px 10px", color: "#F43F5E", borderColor: "rgba(244,63,94,0.3)" }}>
                          <XCircle size={12} /> Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Expanded candidate cards (kept for detailed view) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "1rem" }}>
        {(candidates ?? []).map((c) => {
          const isExpanded = !!expanded[c.id];
          const activeTab = candidateTabs[c.id] ?? "skills";
          const TAB_LIST = ["skills", "education", "experience", "projects"] as const;

          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: "0.75rem" } as any}>
              {/* Header row */}
              <button
                onClick={() => setExpanded((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "transparent", border: "none", cursor: "pointer", padding: 0, textAlign: "left", width: "100%" }}
              >
                <div style={{ width: 40, height: 40, borderRadius: "50%", backgroundColor: "rgba(39,199,217,0.2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#27C7D9", fontWeight: 700, fontSize: "0.85rem", flexShrink: 0 }}>
                  {initials(c.name)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: "#F8FAFC", fontSize: "0.9rem" }}>{c.name}</div>
                  <div style={{ color: "#A8B5CA", fontSize: "0.78rem" }}>{c.email}</div>
                </div>
                <span
                  style={{
                    ...candidateStatusStyle(c.status),
                    fontSize: "0.65rem",
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: 999,
                    textTransform: "capitalize",
                  }}
                >
                  {c.status}
                </span>
                {isExpanded ? <ChevronUp size={14} style={{ color: "#A8B5CA", flexShrink: 0 }} /> : <ChevronDown size={14} style={{ color: "#A8B5CA", flexShrink: 0 }} />}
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
                    <div style={{ display: "flex", gap: "0.25rem", borderBottom: "1px solid #263B5B", marginBottom: "0.75rem" }}>
                      {TAB_LIST.map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setCandidateTabs((prev) => ({ ...prev, [c.id]: tab }))}
                          style={{
                            padding: "0.3rem 0.6rem",
                            fontSize: "0.75rem",
                            fontWeight: 500,
                            cursor: "pointer",
                            background: "transparent",
                            color: activeTab === tab ? "#27C7D9" : "#A8B5CA",
                            borderBottom: activeTab === tab ? "2px solid #27C7D9" : "2px solid transparent",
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
                        {(c.parsed.skills ?? []).map((s, i) => (
                          <span
                            key={i}
                            style={{ fontSize: "0.72rem", fontWeight: 500, padding: "2px 8px", borderRadius: 999, backgroundColor: "rgba(65,105,245,0.1)", color: "#4169F5", border: "1px solid rgba(65,105,245,0.2)" }}
                          >
                            {s}
                          </span>
                        ))}
                        {(c.parsed.skills ?? []).length === 0 && <p style={{ color: "#A8B5CA", fontSize: "0.8rem" }}>No skills extracted.</p>}
                      </div>
                    )}
                    {activeTab === "education" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        {(c.parsed.education ?? []).map((item, i) => <p key={i} style={{ fontSize: "0.82rem", color: "#F8FAFC", margin: 0 }}>{item}</p>)}
                        {(c.parsed.education ?? []).length === 0 && <p style={{ color: "#A8B5CA", fontSize: "0.8rem", margin: 0 }}>No education data.</p>}
                      </div>
                    )}
                    {activeTab === "experience" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        {(c.parsed.experience ?? []).map((item, i) => <p key={i} style={{ fontSize: "0.82rem", color: "#F8FAFC", margin: 0 }}>{item}</p>)}
                        {(c.parsed.experience ?? []).length === 0 && <p style={{ color: "#A8B5CA", fontSize: "0.8rem", margin: 0 }}>No experience data.</p>}
                      </div>
                    )}
                    {activeTab === "projects" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        {(c.parsed.projects ?? []).map((item, i) => <p key={i} style={{ fontSize: "0.82rem", color: "#F8FAFC", margin: 0 }}>{item}</p>)}
                        {(c.parsed.projects ?? []).length === 0 && <p style={{ color: "#A8B5CA", fontSize: "0.8rem", margin: 0 }}>No projects data.</p>}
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
                            <div key={rec.role} style={{ ...CARD_SM_STYLE, padding: "0.75rem" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                                <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "#F8FAFC" }}>{rec.role}</span>
                                {rec.department_code && <span style={{ fontSize: "0.75rem", color: "#A8B5CA" }}>{rec.department_code}</span>}
                              </div>

                              {/* Match bar */}
                              <div style={{ background: "#263B5B", height: "0.5rem", borderRadius: "999px", marginBottom: "0.25rem", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${rec.match}%`, background: matchColor(rec.match), borderRadius: "999px", transition: "width 0.7s ease" }} />
                              </div>
                              <p style={{ fontSize: "0.75rem", color: matchColor(rec.match), marginBottom: "0.5rem" }}>{rec.match}% match</p>

                              {matchedSkills.length > 0 && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", marginBottom: "0.375rem" }}>
                                  {matchedSkills.map((s, i) => (
                                    <span key={i} style={{ fontSize: "0.68rem", fontWeight: 500, padding: "1px 7px", borderRadius: 999, color: "#22C55E", border: "1px solid rgba(34,197,94,0.3)", backgroundColor: "rgba(34,197,94,0.08)" }}>{s}</span>
                                  ))}
                                </div>
                              )}
                              {gapSkills.length > 0 && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", marginBottom: "0.5rem" }}>
                                  {gapSkills.map((s, i) => (
                                    <span key={i} style={{ fontSize: "0.68rem", fontWeight: 500, padding: "1px 7px", borderRadius: 999, color: "#F43F5E", border: "1px solid rgba(244,63,94,0.3)", backgroundColor: "rgba(244,63,94,0.08)" }}>{s}</span>
                                  ))}
                                </div>
                              )}

                              {user.role === "hr" && c.status !== "approved" && (
                                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                                  <input
                                    style={{ ...INPUT_STYLE, fontSize: "0.8rem", flex: 1 }}
                                    placeholder="Dept code"
                                    value={deptCodes[deptKey] ?? rec.department_code ?? ""}
                                    onChange={(e) => setDeptCodes((prev) => ({ ...prev, [deptKey]: e.target.value }))}
                                  />
                                  <button
                                    style={{ ...BTN_PRIMARY_STYLE, fontSize: "0.78rem", padding: "0.3rem 0.75rem" }}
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

  function issueSeverityStyle(s: string): React.CSSProperties {
    if (s === "critical")
      return { backgroundColor: "rgba(244,63,94,0.15)", color: "#F43F5E", border: "1px solid rgba(244,63,94,0.3)" };
    if (s === "high")
      return { backgroundColor: "rgba(244,63,94,0.1)", color: "#F43F5E", border: "1px solid rgba(244,63,94,0.2)" };
    if (s === "medium")
      return { backgroundColor: "rgba(245,158,11,0.15)", color: "#F59E0B", border: "1px solid rgba(245,158,11,0.3)" };
    return { backgroundColor: "rgba(168,181,202,0.1)", color: "#A8B5CA", border: "1px solid rgba(168,181,202,0.2)" };
  }

  const STAT_CARDS = [
    { label: "Total Issues", value: totalIssues, accent: "#27C7D9" },
    { label: "Doc Gaps", value: docGaps, accent: "#7155E8" },
    { label: "Unclear Instructions", value: unclearInstructions, accent: "#4169F5" },
    { label: "Improvement Opportunities", value: improvementOpportunities, accent: "#F59E0B" },
  ];

  // Completion percentage for step checklist
  const completedSteps = issueList.filter((i) => i.status === "resolved").length;
  const completionPct = issueList.length > 0 ? Math.round((completedSteps / issueList.length) * 100) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <ToastStack toasts={toasts} />

      {/* 4 stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem" }}>
        {STAT_CARDS.map((card, i) => (
          <div
            key={i}
            style={{
              ...CARD_SM_STYLE,
              borderBottom: `2px solid ${card.accent}`,
            }}
          >
            <div style={{ fontSize: "0.75rem", color: "#A8B5CA", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>{card.label}</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#F8FAFC" }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Completion progress bar */}
      {issueList.length > 0 && (
        <div style={CARD_SM_STYLE}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: "0.8rem", color: "#A8B5CA" }}>Issue Resolution Progress</span>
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
          <p style={{ fontSize: "0.75rem", color: "#A8B5CA", marginTop: 6, marginBottom: 0 }}>
            {completedSteps} of {issueList.length} issues resolved
          </p>
        </div>
      )}

      {/* Two-column layout */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* LEFT — Feedback form */}
        <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: "0.875rem" }}>
          <h2 style={{ fontWeight: 700, fontSize: "1rem", color: "#F8FAFC", margin: 0 }}>Submit Feedback</h2>

          <select style={INPUT_STYLE} value={category} onChange={(e) => setCategory(e.target.value)}>
            {FEEDBACK_CATEGORIES.map((fc) => (
              <option key={fc.value} value={fc.value}>{fc.label}</option>
            ))}
          </select>

          <input style={INPUT_STYLE} placeholder="Your department" value={department} onChange={(e) => setDepartment(e.target.value)} />
          <input style={INPUT_STYLE} placeholder="Related process or document" value={relatedProcess} onChange={(e) => setRelatedProcess(e.target.value)} />

          <div>
            <textarea
              style={{ ...INPUT_STYLE, minHeight: "100px", resize: "vertical" }}
              placeholder="Describe the issue or suggestion (min 20 chars)..."
              value={description}
              onChange={(e) => { setDescription(e.target.value); if (descError) setDescError(""); }}
            />
            {descError && <p style={{ color: "#F43F5E", fontSize: "0.75rem", marginTop: "0.25rem" }}>{descError}</p>}
          </div>

          <select style={INPUT_STYLE} value={impactLevel} onChange={(e) => setImpactLevel(e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <button
            style={{ ...BTN_PRIMARY_STYLE, opacity: !description.trim() || submittingFb ? 0.5 : 1 }}
            disabled={!description.trim() || submittingFb}
            onClick={submitFeedback}
          >
            {submittingFb ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={14} />}
            {submittingFb ? "Submitting…" : "Submit Feedback"}
          </button>

          <AnimatePresence>
            {fbSuccess && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#22C55E", fontSize: "0.875rem" }}
              >
                <CheckCircle size={15} />
                Feedback submitted — thank you.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT — AI Analysis Preview */}
        <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: "0.875rem" }}>
          <h2 style={{ fontWeight: 700, fontSize: "1rem", color: "#F8FAFC", margin: 0 }}>AI Analysis Preview</h2>

          {!aiPreview ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", gap: "0.75rem", textAlign: "center" }}>
              <Bot size={36} style={{ color: "#A8B5CA" }} />
              <p style={{ color: "#A8B5CA", fontSize: "0.875rem", margin: 0 }}>Submit feedback to see AI analysis</p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ ...CARD_SM_STYLE, display: "flex", flexDirection: "column", gap: "0.75rem" } as any}
            >
              <p style={{ color: "#A8B5CA", fontSize: "0.75rem", margin: 0 }}>Analysis Preview (rule-based)</p>
              <div>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: 999,
                    backgroundColor: "rgba(39,199,217,0.1)",
                    color: "#27C7D9",
                    border: "1px solid rgba(39,199,217,0.2)",
                  }}
                >
                  {aiPreview.detectedCategory}
                </span>
              </div>
              <div>
                <p style={{ fontSize: "0.75rem", color: "#A8B5CA", marginBottom: "0.25rem" }}>Summary</p>
                <p style={{ fontSize: "0.85rem", color: "#F8FAFC", margin: 0 }}>{aiPreview.summary}</p>
              </div>
              <div>
                <p style={{ fontSize: "0.75rem", color: "#F59E0B", marginBottom: "0.25rem" }}>Possible Root Cause</p>
                <p style={{ fontSize: "0.85rem", color: "#F8FAFC", margin: 0 }}>{aiPreview.possibleRootCause}</p>
              </div>
              <div>
                <p style={{ fontSize: "0.75rem", color: "#27C7D9", marginBottom: "0.25rem" }}>Suggested Improvement</p>
                <p style={{ fontSize: "0.85rem", color: "#F8FAFC", margin: 0 }}>{aiPreview.suggestedImprovement}</p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* HR-only section */}
      {user.role === "hr" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <button
              style={{ ...BTN_PRIMARY_STYLE, opacity: analysing ? 0.5 : 1 }}
              disabled={analysing}
              onClick={analyse}
            >
              {analysing ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : null}
              Analyse Feedback
            </button>
          </div>

          <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h2 style={{ fontWeight: 700, fontSize: "1rem", color: "#F8FAFC", margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
              <AlertTriangle size={15} style={{ display: "inline", color: "#F59E0B" }} />
              Organizational Issues
            </h2>

            {issueList.length === 0 ? (
              <p style={{ color: "#A8B5CA", fontSize: "0.875rem", margin: 0 }}>No issues found.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                  <thead>
                    <tr style={{ background: "#0B1530" }}>
                      {["Title", "Severity", "Process", "Evidence", "Status"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: "0.5rem 0.75rem", color: "#A8B5CA", fontWeight: 600, fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "1px solid #263B5B" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {issueList.map((issue) => (
                      <tr key={issue.id} style={{ borderBottom: "1px solid #263B5B", background: "#142440" }}>
                        <td style={{ padding: "0.5rem 0.75rem", color: "#F8FAFC" }}>{issue.title}</td>
                        <td style={{ padding: "0.5rem 0.75rem" }}>
                          <span
                            style={{
                              ...issueSeverityStyle(issue.severity),
                              fontSize: "0.65rem",
                              fontWeight: 600,
                              padding: "2px 8px",
                              borderRadius: 999,
                              textTransform: "capitalize",
                            }}
                          >
                            {issue.severity}
                          </span>
                        </td>
                        <td style={{ padding: "0.5rem 0.75rem" }}>
                          <span style={{ fontSize: "0.72rem", fontWeight: 500, padding: "2px 8px", borderRadius: 999, backgroundColor: "rgba(65,105,245,0.1)", color: "#4169F5", border: "1px solid rgba(65,105,245,0.2)" }}>
                            {issue.process}
                          </span>
                        </td>
                        <td style={{ padding: "0.5rem 0.75rem", color: "#A8B5CA", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {issue.evidence}
                        </td>
                        <td style={{ padding: "0.5rem 0.75rem" }}>
                          <select
                            style={{ ...INPUT_STYLE, fontSize: "0.78rem" }}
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
  const [aiError, setAiError] = useState("");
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
    setAiError("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    try {
      const r = await api<{ answer: string; sources?: string[] }>("/assistant/ask", { body: { question: text } });
      setMessages((prev) => [...prev, { role: "assistant", text: r.answer, sources: r.sources ?? [] }]);
    } catch (err) {
      setAiError((err as Error).message || "AI assistant unavailable. Please try again.");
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
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 160px)",
        minHeight: 500,
        background: "#142440",
        border: "1px solid #263B5B",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <style>{BOUNCE_KEYFRAMES}</style>

      {/* Messages area */}
      <div
        ref={messagesRef}
        style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.75rem", padding: "1.25rem" }}
      >
        {messages.length === 0 && !loading && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1rem", textAlign: "center", padding: "2rem" }}>
            <Bot size={48} style={{ color: "#27C7D9" }} />
            <p style={{ color: "#A8B5CA", fontSize: "0.9rem", margin: 0 }}>Ask me anything about your workplace</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => { setInput(q); send(q); }}
                  style={{
                    padding: "0.375rem 0.875rem",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    background: "#0D1933",
                    border: "1px solid #263B5B",
                    borderRadius: 8,
                    color: "#27C7D9",
                    transition: "all 0.15s",
                  }}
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
                  background: "#4169F5",
                  color: "#F8FAFC",
                  borderRadius: "12px 12px 4px 12px",
                  padding: "0.5rem 0.875rem",
                  maxWidth: "80%",
                  fontSize: "0.9rem",
                }}
              >
                {msg.text}
              </div>
            </div>
          ) : (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignSelf: "flex-start", maxWidth: "85%", gap: "0.375rem" }}>
              <div
                style={{
                  background: "#0D1933",
                  border: "1px solid #263B5B",
                  borderRadius: "4px 12px 12px 12px",
                  padding: "0.75rem 1rem",
                  fontSize: "0.9rem",
                  color: "#F8FAFC",
                }}
              >
                {msg.text}
              </div>
              {msg.sources && msg.sources.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                  {msg.sources.map((s, si) => (
                    <span
                      key={si}
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 500,
                        padding: "1px 7px",
                        borderRadius: 999,
                        backgroundColor: "rgba(168,181,202,0.1)",
                        color: "#A8B5CA",
                        border: "1px solid rgba(168,181,202,0.2)",
                      }}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        )}

        {/* Typing indicator */}
        {loading && (
          <div
            style={{
              alignSelf: "flex-start",
              display: "flex",
              gap: "0.375rem",
              padding: "0.75rem 1rem",
              background: "#0D1933",
              border: "1px solid #263B5B",
              borderRadius: "4px 12px 12px 12px",
            }}
          >
            {([0, 0.2, 0.4] as const).map((delay, i) => (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  width: "7px",
                  height: "7px",
                  borderRadius: "50%",
                  background: "#27C7D9",
                  margin: "0 2px",
                  animation: "bounce 1.2s infinite",
                  animationDelay: `${delay}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Error state */}
        {aiError && (
          <div
            style={{
              alignSelf: "flex-start",
              display: "flex",
              alignItems: "center",
              gap: 8,
              backgroundColor: "rgba(244,63,94,0.1)",
              border: "1px solid rgba(244,63,94,0.3)",
              borderRadius: 8,
              padding: "0.5rem 0.875rem",
              fontSize: "0.875rem",
              color: "#F43F5E",
            }}
          >
            <XCircle size={14} />
            {aiError}
            <button
              style={{ marginLeft: 8, ...BTN_GHOST_STYLE, fontSize: "0.75rem", padding: "2px 8px", color: "#F43F5E", borderColor: "rgba(244,63,94,0.3)" }}
              onClick={() => setAiError("")}
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Input area */}
      <div
        style={{
          borderTop: "1px solid #263B5B",
          padding: "0.75rem 1rem",
          display: "flex",
          gap: "0.5rem",
          alignItems: "flex-end",
          background: "#0D1933",
        }}
      >
        <button
          style={{ ...BTN_GHOST_STYLE, flexShrink: 0 }}
          onClick={() => setMessages([])}
          title="Clear conversation"
        >
          <Trash2 size={14} />
          Clear
        </button>
        <div style={{ flex: 1, position: "relative" }}>
          <textarea
            style={{ ...INPUT_STYLE, resize: "none" }}
            rows={1}
            placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
          />
          <p style={{ fontSize: "0.7rem", color: "#A8B5CA", textAlign: "right", marginTop: "0.2rem" }}>{input.length}/500</p>
        </div>
        <button
          style={{ ...BTN_PRIMARY_STYLE, flexShrink: 0, opacity: !input.trim() || loading ? 0.5 : 1 }}
          disabled={!input.trim() || loading}
          onClick={() => send()}
        >
          <Send size={14} />
          Send
        </button>
      </div>
    </div>
  );
}
