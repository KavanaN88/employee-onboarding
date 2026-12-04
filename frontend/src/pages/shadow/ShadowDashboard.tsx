import React, { useEffect, useState } from 'react';
import { api } from '../../api';

interface SimulationInfo {
  id: number;
  title: string;
  job_role: string | null;
  difficulty: string;
  estimated_duration_minutes: number;
  technologies: string[] | null;
}

interface Assignment {
  id: number;
  simulation_id: number;
  status: string;
  deadline: string | null;
  assigned_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  simulation: SimulationInfo | null;
}

interface Progress {
  tasks_completed: number;
  tasks_total: number;
  total_score: number;
  max_possible_score: number;
}

interface ShadowDashboardProps {
  user: { id: number; name: string; role: string };
  onStartWorkspace: (assignmentId: number) => void;
  onViewReport: (assignmentId: number) => void;
}

function diffBadge(d: string) {
  const styles: Record<string, React.CSSProperties> = {
    easy: { backgroundColor: 'rgba(34,197,94,0.15)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.3)' },
    medium: { backgroundColor: 'rgba(245,158,11,0.15)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.3)' },
    hard: { backgroundColor: 'rgba(244,63,94,0.15)', color: '#F43F5E', border: '1px solid rgba(244,63,94,0.3)' },
  };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '0.1rem 0.5rem', borderRadius: '999px',
      fontSize: '0.7rem', fontWeight: 600, textTransform: 'capitalize',
      ...(styles[d] ?? styles.medium),
    }}>{d}</span>
  );
}

function statusBadge(s: string) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    not_started: { bg: 'rgba(168,181,202,0.15)', color: '#A8B5CA', label: 'Not Started' },
    in_progress: { bg: 'rgba(65,105,245,0.15)', color: '#4169F5', label: 'In Progress' },
    submitted: { bg: 'rgba(39,199,217,0.15)', color: '#27C7D9', label: 'Submitted' },
    under_evaluation: { bg: 'rgba(245,158,11,0.15)', color: '#F59E0B', label: 'Under Evaluation' },
    completed: { bg: 'rgba(34,197,94,0.15)', color: '#22C55E', label: 'Completed' },
  };
  const cfg = map[s] ?? map.not_started;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '0.1rem 0.6rem', borderRadius: '999px',
      fontSize: '0.72rem', fontWeight: 600,
      backgroundColor: cfg.bg, color: cfg.color,
      border: `1px solid ${cfg.color}40`,
    }}>{cfg.label}</span>
  );
}

export function ShadowDashboard({ user, onStartWorkspace, onViewReport }: ShadowDashboardProps) {
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [progressMap, setProgressMap] = useState<Record<number, Progress>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    api<Assignment[]>('/shadow/my-assignments')
      .then(async (data) => {
        setAssignments(data);
        const map: Record<number, Progress> = {};
        for (const a of data) {
          if (a.status !== 'not_started') {
            try {
              const p = await api<Progress>(`/shadow/assignments/${a.id}/progress`);
              map[a.id] = p;
            } catch {
              // progress not yet created
            }
          }
        }
        setProgressMap(map);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const getProgressPct = (a: Assignment): number => {
    const p = progressMap[a.id];
    if (!p || p.tasks_total === 0) return 0;
    return Math.round((p.tasks_completed / p.tasks_total) * 100);
  };

  return (
    <div style={{ padding: '1.5rem', overflowY: 'auto', height: '100%' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#F8FAFC', margin: '0 0 0.25rem 0' }}>
          My Simulations
        </h2>
        <p style={{ color: '#A8B5CA', fontSize: '0.875rem', margin: 0 }}>
          Welcome back, {user.name}. Here are your assigned workplace simulations.
        </p>
      </div>

      {error && (
        <div style={{
          backgroundColor: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
          borderRadius: '10px', padding: '0.75rem 1rem', color: '#F43F5E',
          fontSize: '0.85rem', marginBottom: '1rem',
        }}>{error}</div>
      )}

      {!assignments && !error && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[0, 1].map(i => (
            <div key={i} style={{
              backgroundColor: '#142440', border: '1px solid #263B5B',
              borderRadius: '14px', height: '140px', opacity: 0.6,
            }} />
          ))}
        </div>
      )}

      {assignments?.length === 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: '0.75rem', padding: '4rem 2rem',
          color: '#A8B5CA', textAlign: 'center',
        }}>
          <div style={{ fontSize: '2.5rem' }}>🎯</div>
          <p style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#F8FAFC' }}>No simulations assigned yet</p>
          <p style={{ margin: 0, fontSize: '0.85rem' }}>Contact your HR team to get started.</p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1rem' }}>
        {assignments?.map(a => {
          const sim = a.simulation;
          const pct = getProgressPct(a);
          const p = progressMap[a.id];
          return (
            <div key={a.id} style={{
              backgroundColor: '#142440', border: '1px solid #263B5B',
              borderRadius: '14px', padding: '1.25rem',
              display: 'flex', flexDirection: 'column', gap: '0.75rem',
              transition: 'border-color 0.2s',
            }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F8FAFC', margin: 0, flex: 1 }}>
                  {sim?.title ?? 'Simulation'}
                </h3>
                {statusBadge(a.status)}
              </div>

              {/* Meta row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {sim?.job_role && (
                  <span style={{ fontSize: '0.78rem', color: '#27C7D9', backgroundColor: 'rgba(39,199,217,0.1)', padding: '0.1rem 0.5rem', borderRadius: '6px' }}>
                    {sim.job_role}
                  </span>
                )}
                {sim?.difficulty && diffBadge(sim.difficulty)}
                {sim?.estimated_duration_minutes && (
                  <span style={{ fontSize: '0.75rem', color: '#A8B5CA' }}>
                    ⏱ {sim.estimated_duration_minutes} min
                  </span>
                )}
              </div>

              {/* Technologies */}
              {sim?.technologies && sim.technologies.length > 0 && (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {sim.technologies.map(t => (
                    <span key={t} style={{
                      fontSize: '0.7rem', color: '#7155E8',
                      backgroundColor: 'rgba(113,85,232,0.12)',
                      padding: '0.1rem 0.45rem', borderRadius: '5px',
                      border: '1px solid rgba(113,85,232,0.2)',
                    }}>{t}</span>
                  ))}
                </div>
              )}

              {/* Progress bar */}
              {a.status !== 'not_started' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.72rem', color: '#A8B5CA' }}>Progress</span>
                    <span style={{ fontSize: '0.72rem', color: '#27C7D9', fontWeight: 600 }}>
                      {p ? `${p.tasks_completed}/${p.tasks_total} tasks` : `${pct}%`}
                    </span>
                  </div>
                  <div style={{ backgroundColor: 'rgba(38,59,91,0.6)', borderRadius: '999px', height: '5px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: '999px',
                      background: 'linear-gradient(90deg, #4169F5, #27C7D9)',
                      width: `${pct}%`, transition: 'width 0.5s',
                    }} />
                  </div>
                </div>
              )}

              {/* Score (if progress available) */}
              {p && p.max_possible_score > 0 && (
                <div style={{ fontSize: '0.78rem', color: '#A8B5CA' }}>
                  Score: <span style={{ color: '#F8FAFC', fontWeight: 600 }}>
                    {p.total_score}/{p.max_possible_score}
                  </span>
                </div>
              )}

              {/* Action button */}
              <div style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                {a.status === 'completed' ? (
                  <button
                    onClick={() => onViewReport(a.id)}
                    style={{
                      width: '100%', padding: '0.55rem 1rem',
                      borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600,
                      cursor: 'pointer', border: '1px solid rgba(34,197,94,0.4)',
                      backgroundColor: 'rgba(34,197,94,0.1)', color: '#22C55E',
                      transition: 'all 0.2s',
                    }}
                  >
                    View Report
                  </button>
                ) : (
                  <button
                    onClick={() => onStartWorkspace(a.id)}
                    style={{
                      width: '100%', padding: '0.55rem 1rem',
                      borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600,
                      cursor: 'pointer', border: 'none',
                      background: 'linear-gradient(135deg, #4169F5, #7155E8)',
                      color: '#F8FAFC', transition: 'all 0.2s',
                    }}
                  >
                    {a.status === 'not_started' ? '▶ Start Simulation' : '▶ Continue'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
