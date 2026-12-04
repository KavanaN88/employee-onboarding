import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp, Zap, BookOpen, CheckSquare, Clock, Bell, ClipboardList,
  Users, AlertTriangle, CheckCircle, ChevronDown, ChevronUp,
} from "lucide-react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip,
} from "recharts";
import { api, User } from "../api";

// ─── Re-exported helpers ─────────────────────────────────────────────────────

export const useLoad = <T,>(path: string, dep: unknown = 0) => {
  const [d, setD] = useState<T | null>(null);
  const [e, setE] = useState("");
  useEffect(() => {
    api<T>(path).then(setD).catch((x: Error) => setE(x.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, dep]);
  return { d, e };
};

export const Skeleton = ({ rows = 1 }: { rows?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="glass h-24 animate-pulse" />
    ))}
  </div>
);

// ─── Types ───────────────────────────────────────────────────────────────────

interface EmployeeAnalytics {
  onboarding_pct?: number;
  my_attempts?: number;
  my_open_tasks?: number;
  [key: string]: number | undefined;
}

interface ManagerAnalytics {
  tasks_done?: number;
  tasks_blocked?: number;
  sim_attempts?: number;
  [key: string]: number | undefined;
}

interface HRAnalytics {
  candidates?: number;
  approved?: number;
  employees?: number;
  open_issues?: number;
  tasks_done?: number;
  tasks_blocked?: number;
  sim_attempts?: number;
  [key: string]: number | undefined;
}

interface NotificationItem {
  id: number;
  title: string;
  body: string;
  read: boolean;
  created_at?: string;
  at?: string;
}

interface OnboardingTask {
  id: number;
  title: string;
  day: number;
  done: boolean;
}

interface OnboardingData {
  employee_code: string;
  tasks: OnboardingTask[];
}

interface TeamMember {
  id: number;
  name: string;
  role?: string;
  email?: string;
}

interface TaskItem {
  id: number;
  title: string;
  status: string;
  priority?: string;
  assignee?: string;
  due_date?: string;
}

interface ReportItem {
  id: number;
  title: string;
  completed?: string;
  blockers?: string;
  created_at?: string;
}

interface CandidateItem {
  id: number;
  name: string;
  email?: string;
  status: string;
  role?: string;
}

interface RecommendationData {
  gaps?: string[];
  modules?: { title: string; description?: string; skill?: string; kind?: string }[];
}

// ─── Motion variants ──────────────────────────────────────────────────────────

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const item = {
  hidden: { opacity: 0, y: 18 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function relativeTime(dateStr?: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString();
}

function isPastDue(dateStr?: string): boolean {
  if (!dateStr) return false;
  return new Date(dateStr).getTime() < Date.now();
}

// ─── Honeycomb SVG decoration ─────────────────────────────────────────────────

function HoneycombSVG() {
  return (
    <svg
      width="200"
      height="200"
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="hidden lg:block"
      style={{ animation: "honeycombPulse 3s ease-in-out infinite" }}
    >
      <style>{`
        @keyframes honeycombPulse {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.6; }
        }
      `}</style>
      {/* Honeycomb: 6 hexagons arranged around a center */}
      {[
        [100, 60],
        [134, 80],
        [134, 120],
        [100, 140],
        [66, 120],
        [66, 80],
      ].map(([cx, cy], i) => {
        const r = 22;
        const pts = Array.from({ length: 6 }, (_, k) => {
          const a = (Math.PI / 3) * k - Math.PI / 6;
          return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
        }).join(" ");
        return (
          <polygon
            key={i}
            points={pts}
            stroke="rgba(50,220,235,0.3)"
            strokeWidth="1.5"
            fill="none"
          />
        );
      })}
    </svg>
  );
}

// ─── Circular readiness ring ──────────────────────────────────────────────────

function ReadinessRing({ score }: { score: number }) {
  const r = 65;
  const circumference = 2 * Math.PI * r;
  const [mounted, setMounted] = useState(false);
  const offset = mounted ? circumference - (score / 100) * circumference : circumference;

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <svg width="160" height="160" viewBox="0 0 160 160" className="mx-auto">
      {/* Background track */}
      <circle
        cx="80"
        cy="80"
        r={r}
        stroke="rgba(50,220,235,0.1)"
        strokeWidth="10"
        fill="none"
      />
      {/* Progress arc */}
      <circle
        cx="80"
        cy="80"
        r={r}
        stroke="#32DCEB"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 80 80)"
        style={{
          transition: "stroke-dashoffset 1s ease-out",
          filter: "drop-shadow(0 0 6px #32DCEB)",
        }}
      />
      {/* Center label */}
      <text
        x="80"
        y="74"
        textAnchor="middle"
        fill="#32DCEB"
        fontSize="22"
        fontWeight="700"
      >
        {score}%
      </text>
      <text
        x="80"
        y="94"
        textAnchor="middle"
        fill="#9BAABD"
        fontSize="11"
      >
        Readiness
      </text>
    </svg>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  borderColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  borderColor: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <motion.div
      variants={item}
      style={{
        background: '#142440',
        border: '1px solid #263B5B',
        borderRadius: 12,
        padding: 20,
        borderBottom: `2px solid ${borderColor}`,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        transition: 'transform 0.2s, box-shadow 0.2s',
        transform: hovered ? 'translateY(-2px)' : 'translateY(0)',
        boxShadow: hovered ? '0 8px 24px rgba(0,0,0,0.5)' : 'none',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        style={{
          position: 'absolute',
          top: 16,
          right: 16,
          width: 40,
          height: 40,
          borderRadius: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: `rgba(${
            borderColor === '#27C7D9' ? '39,199,217' :
            borderColor === '#7155E8' ? '113,85,232' :
            borderColor === '#4169F5' ? '65,105,245' :
            borderColor === '#22C55E' ? '34,197,94' :
            borderColor === '#F43F5E' ? '244,63,94' :
            borderColor === '#F59E0B' ? '245,158,11' :
            '65,105,245'
          },0.15)`,
          color: borderColor,
        }}
      >
        {icon}
      </div>
      <div style={{ fontSize: '2rem', fontWeight: 700, color: '#F8FAFC' }}>
        {value}
      </div>
      <div style={{ fontSize: '0.8rem', color: '#A8B5CA' }}>
        {label}
      </div>
    </motion.div>
  );
}

// ─── Skill radar chart data ───────────────────────────────────────────────────

const skillData = [
  { skill: "Problem Solving", value: 65 },
  { skill: "Technical Skills", value: 72 },
  { skill: "Communication", value: 58 },
  { skill: "Adaptability", value: 80 },
  { skill: "Collaboration", value: 70 },
  { skill: "Learning", value: 75 },
];

// ─── Employee Dashboard ───────────────────────────────────────────────────────

function EmployeeDashboard({
  user,
  setPage,
}: {
  user: User;
  setPage?: (p: string) => void;
}) {
  const { d: analytics } = useLoad<EmployeeAnalytics>("/analytics");
  const { d: notifications } = useLoad<NotificationItem[]>("/notifications");
  const { d: onboarding } = useLoad<OnboardingData>("/onboarding");
  const { d: recommendations } = useLoad<RecommendationData>("/training/recommendations");

  const onboardingPct = analytics?.onboarding_pct ?? 0;
  const myAttempts = analytics?.my_attempts ?? 0;
  const myOpenTasks = analytics?.my_open_tasks ?? 0;

  const recentActivity = notifications ? notifications.slice(0, 5) : [];

  const onboardDone = onboarding?.tasks.filter((t) => t.done).length ?? 0;
  const onboardTotal = onboarding?.tasks.length ?? 0;
  const onboardBarPct = onboardTotal > 0 ? Math.round((onboardDone / onboardTotal) * 100) : 0;

  const gaps = recommendations?.gaps ?? [];
  const modules = recommendations?.modules ? recommendations.modules.slice(0, 3) : [];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Hero section */}
      <motion.div
        variants={item}
        style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: 12, padding: 24, display: 'flex', flexDirection: 'column', gap: 8 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
      >
        <div className="space-y-2">
          <div style={{ color: "#A8B5CA", fontSize: "0.875rem" }}>{greeting()}</div>
          <h1 className="page-title" style={{ fontSize: '1.5rem', color: '#F8FAFC' }}>{greeting()}, {user.name}</h1>
          <div style={{ color: '#A8B5CA', fontSize: '0.875rem' }}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: 'rgba(39,199,217,0.15)', color: '#27C7D9', fontWeight: 500 }}>employee</span>
            {user.employee_code && (
              <span style={{ color: "#A8B5CA", fontSize: "0.8rem" }}>
                ID: {user.employee_code}
              </span>
            )}
          </div>
        </div>
        <HoneycombSVG />
      </motion.div>

      {/* 4 stat cards */}
      <motion.div variants={container} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<TrendingUp size={20} />}
          label="Readiness Score"
          value={`${onboardingPct}%`}
          borderColor="#27C7D9"
        />
        <StatCard
          icon={<Zap size={20} />}
          label="Simulations"
          value={myAttempts}
          borderColor="#7155E8"
        />
        <StatCard
          icon={<BookOpen size={20} />}
          label="Training Modules"
          value="—"
          borderColor="#4169F5"
        />
        <StatCard
          icon={<CheckSquare size={20} />}
          label="Open Tasks"
          value={myOpenTasks}
          borderColor="#22C55E"
        />
      </motion.div>

      {/* Middle row: readiness ring + recent activity */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Readiness ring card */}
        <motion.div variants={item} style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: 12 }} className="p-6 flex flex-col items-center gap-4 lg:col-span-3">
          <ReadinessRing score={onboardingPct} />
          <div className="text-center">
            <div className="font-semibold" style={{ color: "#F4F7FB" }}>
              Employee Readiness Score
            </div>
            <div className="text-sm mt-1" style={{ color: "#9BAABD" }}>
              Based on completed onboarding tasks
            </div>
          </div>
        </motion.div>

        {/* Recent activity */}
        <motion.div variants={item} style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: 12 }} className="p-5 flex flex-col gap-3 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Clock size={15} style={{ color: "#32DCEB" }} />
            <span className="font-semibold text-sm" style={{ color: "#F4F7FB" }}>
              Recent Activity
            </span>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-sm" style={{ color: "#9BAABD" }}>
              No recent activity
            </p>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((n) => (
                <div key={n.id} className="flex items-start gap-3">
                  <div
                    className="mt-1.5 h-2 w-2 rounded-full shrink-0"
                    style={{
                      background: n.read ? "#9BAABD" : "#32DCEB",
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-sm font-medium truncate"
                      style={{ color: "#F4F7FB" }}
                    >
                      {n.title}
                    </div>
                    <div
                      className="text-xs truncate"
                      style={{ color: "#9BAABD" }}
                    >
                      {n.body}
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: "#9BAABD" }}>
                      {relativeTime(n.created_at || n.at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Skill overview radar chart */}
      <motion.div variants={item} style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: 12 }} className="p-6">
        <div className="font-semibold mb-4" style={{ color: "#F4F7FB" }}>
          Skill Overview
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={skillData}>
            <PolarGrid stroke="rgba(50,220,235,0.15)" />
            <PolarAngleAxis
              dataKey="skill"
              tick={{ fill: "#9BAABD", fontSize: 12 }}
            />
            <Radar
              name="Skills"
              dataKey="value"
              stroke="#32DCEB"
              fill="rgba(50,220,235,0.2)"
              fillOpacity={1}
            />
          </RadarChart>
        </ResponsiveContainer>
        <div className="text-center mt-2">
          <span className="text-xs italic" style={{ color: "#9BAABD" }}>
            Demo data — complete simulations to update your skill profile
          </span>
        </div>
      </motion.div>

      {/* Recommended next steps */}
      <motion.div variants={item} className="glass p-6">
        <div className="font-semibold mb-4" style={{ color: "#F4F7FB" }}>
          Recommended Next Steps
        </div>
        {gaps.length === 0 && modules.length === 0 ? (
          <div className="flex items-center gap-3" style={{ color: "#32D583" }}>
            <CheckCircle size={18} />
            <span className="text-sm">Your skill profile is up to date</span>
          </div>
        ) : (
          <div className="space-y-4">
            {gaps.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {gaps.map((g) => (
                  <span key={g} className="badge-warning">
                    {g}
                  </span>
                ))}
              </div>
            )}
            {modules.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-3">
                {modules.map((m, i) => (
                  <div key={i} className="card-sm flex flex-col gap-2">
                    {m.skill && <span className="badge-cy self-start">{m.skill}</span>}
                    <div className="font-medium text-sm" style={{ color: "#F4F7FB" }}>
                      {m.title}
                    </div>
                    {m.description && (
                      <div className="text-xs" style={{ color: "#9BAABD" }}>
                        {m.description}
                      </div>
                    )}
                    {m.kind && (
                      <span className="badge-slate self-start">{m.kind}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* Onboarding progress bar */}
      {onboardTotal > 0 && (
        <motion.div variants={item} className="glass p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-sm" style={{ color: "#F4F7FB" }}>
              Onboarding Progress
            </span>
            <span className="text-sm" style={{ color: "#32DCEB" }}>
              {onboardBarPct}%
            </span>
          </div>
          <div
            style={{
              height: "8px",
              background: "#26384B",
              borderRadius: "4px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${onboardBarPct}%`,
                height: "100%",
                background: "linear-gradient(90deg, #32DCEB, #39CDBB)",
                borderRadius: "4px",
                transition: "width 0.7s ease",
              }}
            />
          </div>
          <button
            className="btn-ghost mt-3 text-sm"
            onClick={() => setPage?.("onboarding")}
          >
            View Tasks →
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}

// ─── Manager Dashboard ────────────────────────────────────────────────────────

function ManagerDashboard({ user }: { user: User }) {
  const { d: analytics } = useLoad<ManagerAnalytics>("/analytics");
  const { d: team } = useLoad<TeamMember[]>("/team");
  const { d: tasks } = useLoad<TaskItem[]>("/tasks");
  const [expandedReport, setExpandedReport] = useState<number | null>(null);
  const { d: reports } = useLoad<ReportItem[]>("/reports");

  const tasksDone = analytics?.tasks_done ?? 0;
  const tasksBlocked = analytics?.tasks_blocked ?? 0;
  const simAttempts = analytics?.sim_attempts ?? 0;
  const headcount = team ? team.length : 0;

  const teamMap: Record<string, string> = {};
  if (team) {
    for (const m of team) {
      teamMap[String(m.id)] = m.name;
    }
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="glass p-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="page-title">
              {greeting()}, {user.name}
            </h1>
            <p className="text-sm mt-1" style={{ color: "#9BAABD" }}>
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <span className="badge-indigo">Manager</span>
        </div>
      </motion.div>

      {/* 4 stat cards */}
      <motion.div variants={container} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={20} />} label="Headcount" value={headcount} borderColor="#32DCEB" />
        <StatCard icon={<CheckSquare size={20} />} label="Tasks Done" value={tasksDone} borderColor="#32D583" />
        <StatCard icon={<AlertTriangle size={20} />} label="Blockers" value={tasksBlocked} borderColor="#F06472" />
        <StatCard icon={<Zap size={20} />} label="Sim Attempts" value={simAttempts} borderColor="#39CDBB" />
      </motion.div>

      {/* Team task table */}
      <motion.div variants={item} className="glass p-5 overflow-x-auto">
        <div className="font-semibold text-sm mb-3" style={{ color: "#F4F7FB" }}>
          Team Tasks
        </div>
        {!tasks || tasks.length === 0 ? (
          <p className="text-sm" style={{ color: "#9BAABD" }}>
            No tasks loaded.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr
                className="border-b"
                style={{ borderColor: "#26384B", color: "#9BAABD" }}
              >
                <th className="pb-2 text-left font-medium text-xs uppercase tracking-wide">Task</th>
                <th className="pb-2 text-left font-medium text-xs uppercase tracking-wide">Assignee</th>
                <th className="pb-2 text-left font-medium text-xs uppercase tracking-wide">Priority</th>
                <th className="pb-2 text-left font-medium text-xs uppercase tracking-wide">Status</th>
                <th className="pb-2 text-left font-medium text-xs uppercase tracking-wide">Due</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const overdue = isPastDue(t.due_date);
                const assigneeName = t.assignee
                  ? (teamMap[t.assignee] ?? t.assignee)
                  : "—";
                return (
                  <tr
                    key={t.id}
                    className="border-b last:border-0"
                    style={{ borderColor: "rgba(38,56,75,0.5)" }}
                  >
                    <td className="py-2" style={{ color: "#F4F7FB" }}>
                      {t.title}
                    </td>
                    <td className="py-2" style={{ color: "#9BAABD" }}>
                      {assigneeName}
                    </td>
                    <td className="py-2">
                      {t.priority === "high" ? (
                        <span className="badge-danger">high</span>
                      ) : t.priority === "medium" ? (
                        <span className="badge-warning">medium</span>
                      ) : (
                        <span className="badge-slate">{t.priority ?? "—"}</span>
                      )}
                    </td>
                    <td className="py-2">
                      <span className="badge-slate">{t.status}</span>
                    </td>
                    <td
                      className="py-2 text-xs"
                      style={{ color: overdue ? "#F06472" : "#9BAABD" }}
                    >
                      {t.due_date
                        ? new Date(t.due_date).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </motion.div>

      {/* Recent reports accordion */}
      <motion.div variants={item} className="glass p-5">
        <div className="font-semibold text-sm mb-3" style={{ color: "#F4F7FB" }}>
          Recent Reports
        </div>
        {!reports || reports.length === 0 ? (
          <p className="text-sm" style={{ color: "#9BAABD" }}>
            No reports available.
          </p>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => (
              <div
                key={r.id}
                className="glass-sm overflow-hidden"
              >
                <button
                  className="w-full flex items-center justify-between p-3 text-sm"
                  style={{ color: "#F4F7FB" }}
                  onClick={() =>
                    setExpandedReport(expandedReport === r.id ? null : r.id)
                  }
                >
                  <span className="font-medium">{r.title}</span>
                  {expandedReport === r.id ? (
                    <ChevronUp size={15} style={{ color: "#9BAABD" }} />
                  ) : (
                    <ChevronDown size={15} style={{ color: "#9BAABD" }} />
                  )}
                </button>
                {expandedReport === r.id && (
                  <div className="px-3 pb-3 space-y-1 text-sm" style={{ color: "#9BAABD" }}>
                    {r.completed && (
                      <div>
                        <span className="font-medium" style={{ color: "#32D583" }}>
                          Completed:{" "}
                        </span>
                        {r.completed}
                      </div>
                    )}
                    {r.blockers && (
                      <div>
                        <span className="font-medium" style={{ color: "#F06472" }}>
                          Blockers:{" "}
                        </span>
                        {r.blockers}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ─── HR Dashboard ─────────────────────────────────────────────────────────────

function HRDashboard({
  user,
  setPage,
}: {
  user: User;
  setPage?: (p: string) => void;
}) {
  const { d: analytics } = useLoad<HRAnalytics>("/analytics");
  const { d: rawCandidates } = useLoad<CandidateItem[]>("/recruitment/candidates");

  const totalCandidates = analytics?.candidates ?? 0;
  const approved = analytics?.approved ?? 0;
  const employees = analytics?.employees ?? 0;
  const openIssues = analytics?.open_issues ?? 0;

  const candidates = rawCandidates ?? [];

  const pipelineStatuses = ["review", "approved", "rejected", "interview"] as const;
  const pipeline = pipelineStatuses.map((s) => ({
    name: s,
    count: candidates.filter((c) => c.status === s).length,
  }));

  const recentCandidates = candidates.slice(0, 5);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="glass p-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="page-title">
              {greeting()}, {user.name}
            </h1>
            <p className="text-sm mt-1" style={{ color: "#9BAABD" }}>
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <span className="badge-teal">HR</span>
        </div>
      </motion.div>

      {/* 4 stat cards */}
      <motion.div variants={container} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={20} />} label="Total Candidates" value={totalCandidates} borderColor="#32DCEB" />
        <StatCard icon={<CheckCircle size={20} />} label="Approved" value={approved} borderColor="#32D583" />
        <StatCard icon={<Users size={20} />} label="Employees" value={employees} borderColor="#39CDBB" />
        <StatCard icon={<AlertTriangle size={20} />} label="Open Issues" value={openIssues} borderColor="#F5B942" />
      </motion.div>

      {/* Recruitment pipeline bar chart */}
      <motion.div variants={item} className="glass p-6">
        <div className="font-semibold text-sm mb-4" style={{ color: "#F4F7FB" }}>
          Recruitment Pipeline
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={pipeline}>
            <XAxis dataKey="name" tick={{ fill: "#9BAABD", fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#9BAABD", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                background: "#111E30",
                border: "1px solid #26384B",
                color: "#F4F7FB",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="count" fill="#32DCEB" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <p className="text-xs text-center mt-2" style={{ color: "#9BAABD" }}>
          Live database data
        </p>
      </motion.div>

      {/* Recent candidates */}
      <motion.div variants={item} className="glass p-5">
        <div className="font-semibold text-sm mb-3" style={{ color: "#F4F7FB" }}>
          Recent Candidates
        </div>
        {recentCandidates.length === 0 ? (
          <p className="text-sm" style={{ color: "#9BAABD" }}>
            No candidates yet.
          </p>
        ) : (
          <div className="space-y-2">
            {recentCandidates.map((c) => {
              const initials = c.name
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <div
                  key={c.id}
                  className="flex items-center gap-3 py-2 border-b last:border-0"
                  style={{ borderColor: "rgba(38,56,75,0.5)" }}
                >
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold shrink-0"
                    style={{ background: "rgba(50,220,235,0.15)", color: "#32DCEB" }}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium" style={{ color: "#F4F7FB" }}>
                      {c.name}
                    </div>
                    {c.email && (
                      <div className="text-xs truncate" style={{ color: "#9BAABD" }}>
                        {c.email}
                      </div>
                    )}
                  </div>
                  <span
                    className={
                      c.status === "approved"
                        ? "badge-success"
                        : c.status === "rejected"
                        ? "badge-danger"
                        : c.status === "interview"
                        ? "badge-indigo"
                        : "badge-slate"
                    }
                  >
                    {c.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Quick links */}
      <motion.div variants={item} className="grid gap-4 sm:grid-cols-2">
        <div
          className="glass card-hover p-5 flex items-center gap-4 cursor-pointer"
          onClick={() => setPage?.("recruit")}
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
            style={{ background: "rgba(50,220,235,0.1)", color: "#32DCEB" }}
          >
            <Users size={20} />
          </div>
          <div>
            <div className="font-medium" style={{ color: "#F4F7FB" }}>
              Recruitment
            </div>
            <div className="text-xs mt-0.5" style={{ color: "#9BAABD" }}>
              Manage candidates and pipeline
            </div>
          </div>
        </div>
        <div
          className="glass card-hover p-5 flex items-center gap-4 cursor-pointer"
          onClick={() => setPage?.("reverse")}
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
            style={{ background: "rgba(57,205,187,0.1)", color: "#39CDBB" }}
          >
            <ClipboardList size={20} />
          </div>
          <div>
            <div className="font-medium" style={{ color: "#F4F7FB" }}>
              Reverse Onboarding
            </div>
            <div className="text-xs mt-0.5" style={{ color: "#9BAABD" }}>
              Review org feedback and issues
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Dashboard (role-branching entry point) ───────────────────────────────────

export function Dashboard({
  user,
  setPage,
}: {
  user: User;
  setPage?: (p: string) => void;
}) {
  if (user.role === "manager") return <ManagerDashboard user={user} />;
  if (user.role === "hr") return <HRDashboard user={user} setPage={setPage} />;
  return <EmployeeDashboard user={user} setPage={setPage} />;
}

// ─── Onboarding ───────────────────────────────────────────────────────────────

export function Onboarding({ user: _user }: { user?: User }) {
  const [rev, setRev] = useState(0);
  const { d } = useLoad<OnboardingData>("/onboarding", rev);

  if (!d) return <Skeleton />;

  const done = d.tasks.filter((t) => t.done).length;
  const total = d.tasks.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  // Group tasks by day
  const byDay: Record<number, OnboardingTask[]> = {};
  for (const t of d.tasks) {
    if (!byDay[t.day]) byDay[t.day] = [];
    byDay[t.day].push(t);
  }
  const days = Object.keys(byDay)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6 max-w-2xl"
    >
      {/* Page title */}
      <motion.div variants={item} className="flex items-center gap-3">
        <ClipboardList size={24} style={{ color: "#32DCEB" }} />
        <h1 className="page-title">Smart Onboarding</h1>
      </motion.div>

      {/* Employee code badge */}
      <motion.div variants={item}>
        <span className="badge-teal">Employee: {d.employee_code}</span>
      </motion.div>

      {/* Overall progress bar */}
      <motion.div variants={item} className="glass p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="font-medium text-sm" style={{ color: "#F4F7FB" }}>
            Onboarding Progress
          </span>
          <span className="text-sm" style={{ color: "#32DCEB" }}>
            {done}/{total} · {pct}%
          </span>
        </div>
        <div
          style={{
            height: "8px",
            background: "#26384B",
            borderRadius: "4px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              background: "linear-gradient(90deg, #32DCEB, #39CDBB)",
              borderRadius: "4px",
              transition: "width 0.7s ease",
            }}
          />
        </div>
      </motion.div>

      {/* Timeline by day */}
      {total === 0 && (
        <motion.div variants={item}>
          <p className="text-sm" style={{ color: "#9BAABD" }}>
            No onboarding tasks assigned yet.
          </p>
        </motion.div>
      )}

      {days.map((day) => (
        <motion.div key={day} variants={item} className="glass p-5">
          {/* Day header */}
          <div className="flex items-center gap-3 mb-4">
            <span className="font-semibold" style={{ color: "#32DCEB" }}>
              Day {day}
            </span>
            <div className="flex-1" style={{ height: "1px", background: "#26384B" }} />
          </div>

          {/* Tasks */}
          <div className="space-y-2">
            {byDay[day].map((t) => (
              <motion.label
                key={t.id}
                layout
                className="flex items-center gap-3 py-1.5 cursor-pointer"
              >
                {/* Custom checkbox */}
                <div
                  className="relative flex h-5 w-5 items-center justify-center rounded shrink-0 cursor-pointer"
                  style={{
                    background: t.done ? "#32DCEB" : "#26384B",
                    border: `1px solid ${t.done ? "#32DCEB" : "#26384B"}`,
                    transition: "background 0.2s",
                  }}
                  onClick={() =>
                    api(`/onboarding/${t.id}/toggle`, { method: "POST" }).then(
                      () => setRev((r) => r + 1)
                    )
                  }
                >
                  {t.done && (
                    <svg
                      viewBox="0 0 10 8"
                      width="10"
                      height="8"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M1 4L3.5 6.5L9 1"
                        stroke="#080E1B"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
                <span
                  className="text-sm"
                  style={{
                    color: t.done ? "#9BAABD" : "#F4F7FB",
                    textDecoration: t.done ? "line-through" : "none",
                  }}
                >
                  {t.title}
                </span>
              </motion.label>
            ))}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}

// ─── Notifications ────────────────────────────────────────────────────────────

export function Notifications({ user: _user }: { user?: User }) {
  const [rev, setRev] = useState(0);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const { d } = useLoad<NotificationItem[]>("/notifications", rev);
  const markingRef = useRef(false);

  const items = d ?? [];
  const unreadCount = items.filter((n) => !n.read).length;

  const filtered =
    filter === "unread"
      ? items.filter((n) => !n.read)
      : filter === "read"
      ? items.filter((n) => n.read)
      : items;

  const markAllRead = async () => {
    if (markingRef.current) return;
    markingRef.current = true;
    const unread = items.filter((n) => !n.read);
    await Promise.all(
      unread.map((n) => api(`/notifications/${n.id}/read`, { method: "POST" }))
    );
    markingRef.current = false;
    setRev((r) => r + 1);
  };

  if (!d) return <Skeleton />;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-5 max-w-2xl"
    >
      {/* Page title row */}
      <motion.div variants={item} className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Bell size={24} style={{ color: "#32DCEB" }} />
          <h1 className="page-title">Notifications</h1>
          {unreadCount > 0 && (
            <span className="badge-cy">{unreadCount}</span>
          )}
        </div>
        {unreadCount > 0 && (
          <button className="btn-ghost text-sm" onClick={markAllRead}>
            Mark all read
          </button>
        )}
      </motion.div>

      {/* Filter tabs */}
      <motion.div variants={item} className="flex gap-2">
        {(["all", "unread", "read"] as const).map((f) => (
          <button
            key={f}
            className={filter === f ? "btn text-sm py-1.5 px-4" : "btn-ghost text-sm py-1.5 px-4"}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </motion.div>

      {/* Notification list */}
      {filtered.length === 0 ? (
        <motion.div
          variants={item}
          className="glass p-8 flex flex-col items-center gap-3"
        >
          <Bell size={32} style={{ color: "#9BAABD" }} />
          <p className="text-sm" style={{ color: "#9BAABD" }}>
            No notifications
          </p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => (
            <motion.div
              key={n.id}
              variants={item}
              className="glass-sm p-4 flex items-start gap-3"
            >
              {/* Color dot */}
              <div
                className="mt-1 h-2 w-2 rounded-full shrink-0"
                style={{ background: n.read ? "#9BAABD" : "#32DCEB" }}
              />
              {/* Bell icon */}
              <Bell
                size={16}
                className="shrink-0 mt-0.5"
                style={{ color: n.read ? "#9BAABD" : "#32DCEB" }}
              />
              {/* Content */}
              <div className="flex-1 min-w-0">
                <div
                  className="font-semibold text-sm"
                  style={{ color: "#F4F7FB" }}
                >
                  {n.title}
                </div>
                <div
                  className="text-xs mt-0.5"
                  style={{ color: "#9BAABD" }}
                >
                  {n.body}
                </div>
                <div className="text-xs mt-1" style={{ color: "#9BAABD" }}>
                  {new Date(n.created_at || n.at || Date.now()).toLocaleDateString()}
                </div>
              </div>
              {/* Mark read button */}
              {!n.read && (
                <button
                  className="btn-ghost text-xs py-1 px-2 shrink-0"
                  onClick={() =>
                    api(`/notifications/${n.id}/read`, { method: "POST" }).then(
                      () => setRev((r) => r + 1)
                    )
                  }
                >
                  Mark read
                </button>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default Dashboard;
