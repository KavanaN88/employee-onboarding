import React, { useEffect, useState } from 'react';
import { api } from '../../api';

interface ReportEvaluation {
  task_title: string;
  task_type: string;
  final_score: number;
  max_score: number;
  test_cases_passed: number;
  test_cases_total: number;
  ai_feedback: string | null;
  strengths: string[] | null;
  improvements: string[] | null;
  evaluated_at: string | null;
}

interface ReportData {
  assignment: { id: number; status: string; started_at: string | null; completed_at: string | null };
  simulation: { id: number; title: string; job_role: string; difficulty: string; technologies: string[] };
  employee: { id: number; name: string; email: string };
  evaluations: ReportEvaluation[];
  total_score: number;
  max_possible_score: number;
  overall_percentage: number;
}

interface SimulationReportProps {
  assignmentId: number;
  user: { id: number; name: string; role: string };
  onBack: () => void;
}

function scoreColor(pct: number): string {
  if (pct >= 80) return '#22C55E';
  if (pct >= 60) return '#F59E0B';
  return '#F43F5E';
}

function ScoreRing({ pct }: { pct: number }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const fill = (pct / 100) * circ;
  const color = scoreColor(pct);
  return (
    <svg width="100" height="100" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(38,59,91,0.6)" strokeWidth="8" />
      <circle
        cx="50" cy="50" r={r} fill="none"
        stroke={color} strokeWidth="8"
        strokeDasharray={`${fill} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 50 50)"
      />
      <text x="50" y="46" textAnchor="middle" fontSize="16" fontWeight="700" fill={color} dominantBaseline="middle">
        {Math.round(pct)}%
      </text>
    </svg>
  );
}

export function SimulationReport({ assignmentId, user, onBack }: SimulationReportProps) {
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<ReportData>(`/shadow/assignments/${assignmentId}/report`)
      .then(data => { setReport(data); setLoading(false); })
      .catch((err: Error) => { setError(err.message); setLoading(false); });
  }, [assignmentId]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#A8B5CA' }}>
        Loading report…
      </div>
    );
  }

  if (error || !report) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <div style={{ backgroundColor: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: '10px', padding: '1rem 1.5rem', color: '#F43F5E' }}>
          {error || 'Report not available'}
        </div>
      </div>
    );
  }

  const pct = report.overall_percentage;

  return (
    <div style={{ padding: '1.5rem', overflowY: 'auto', height: '100%' }}>
      {/* Back button */}
      <button
        onClick={onBack}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          marginBottom: '1.5rem', padding: '0.4rem 0.9rem',
          backgroundColor: 'transparent', color: '#A8B5CA',
          border: '1px solid #263B5B', borderRadius: '8px',
          fontSize: '0.82rem', cursor: 'pointer', transition: 'color 0.2s',
        }}
      >
        ← Back to Dashboard
      </button>

      {/* Header card */}
      <div style={{
        backgroundColor: '#142440', border: '1px solid #263B5B',
        borderRadius: '14px', padding: '1.5rem', marginBottom: '1.25rem',
        display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap',
      }}>
        <ScoreRing pct={pct} />
        <div style={{ flex: 1, minWidth: '200px' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#F8FAFC', margin: '0 0 0.3rem 0' }}>
            {report.simulation.title}
          </h2>
          <div style={{ fontSize: '0.85rem', color: '#A8B5CA', marginBottom: '0.25rem' }}>
            Employee: <span style={{ color: '#F8FAFC', fontWeight: 600 }}>{report.employee.name}</span>
            <span style={{ color: '#263B5B' }}> · </span>
            <span style={{ color: '#A8B5CA' }}>{report.employee.email}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', backgroundColor: 'rgba(39,199,217,0.1)', color: '#27C7D9', padding: '0.1rem 0.5rem', borderRadius: '5px' }}>
              {report.simulation.job_role}
            </span>
            {report.simulation.technologies?.map(t => (
              <span key={t} style={{ fontSize: '0.72rem', backgroundColor: 'rgba(113,85,232,0.1)', color: '#7155E8', padding: '0.1rem 0.45rem', borderRadius: '5px', border: '1px solid rgba(113,85,232,0.2)' }}>
                {t}
              </span>
            ))}
          </div>
        </div>
        <div style={{ textAlign: 'right', minWidth: '100px' }}>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, color: scoreColor(pct) }}>
            {report.total_score}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#A8B5CA' }}>/ {report.max_possible_score} pts</div>
          <div style={{ fontSize: '0.72rem', color: '#A8B5CA', marginTop: '0.25rem', textTransform: 'capitalize' }}>
            {report.assignment.status.replace('_', ' ')}
          </div>
        </div>
      </div>

      {/* Task breakdown table */}
      <div style={{ backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#F8FAFC', margin: '0 0 1rem 0' }}>Task Breakdown</h3>
        {report.evaluations.length === 0 ? (
          <div style={{ color: '#A8B5CA', fontSize: '0.85rem' }}>No evaluations yet.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #263B5B' }}>
                  {['Task', 'Type', 'Score', 'Tests', 'Result'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '0.4rem 0.75rem', color: '#A8B5CA', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.evaluations.map((ev, i) => {
                  const taskPct = ev.max_score > 0 ? Math.round((ev.final_score / ev.max_score) * 100) : 0;
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(38,59,91,0.4)' }}>
                      <td style={{ padding: '0.6rem 0.75rem', color: '#F8FAFC', fontWeight: 500 }}>{ev.task_title}</td>
                      <td style={{ padding: '0.6rem 0.75rem', color: '#A8B5CA', textTransform: 'capitalize' }}>
                        {ev.task_type.replace('_', ' ')}
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem' }}>
                        <span style={{ color: scoreColor(taskPct), fontWeight: 700 }}>{ev.final_score}</span>
                        <span style={{ color: '#A8B5CA' }}>/{ev.max_score}</span>
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem', color: '#A8B5CA' }}>
                        {ev.test_cases_total > 0 ? `${ev.test_cases_passed}/${ev.test_cases_total}` : '—'}
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem' }}>
                        <span style={{
                          fontSize: '0.72rem', fontWeight: 600, padding: '0.1rem 0.5rem', borderRadius: '5px',
                          backgroundColor: taskPct >= 80 ? 'rgba(34,197,94,0.15)' : taskPct >= 60 ? 'rgba(245,158,11,0.15)' : 'rgba(244,63,94,0.15)',
                          color: scoreColor(taskPct),
                        }}>
                          {taskPct >= 80 ? 'Excellent' : taskPct >= 60 ? 'Good' : 'Needs Work'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Per-task feedback cards */}
      {report.evaluations.map((ev, i) => (
        <div key={i} style={{
          backgroundColor: '#142440', border: '1px solid #263B5B',
          borderRadius: '14px', padding: '1.25rem', marginBottom: '1rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h4 style={{ fontWeight: 700, fontSize: '0.9rem', color: '#F8FAFC', margin: 0 }}>{ev.task_title}</h4>
            <span style={{ fontSize: '1.1rem', fontWeight: 700, color: scoreColor(ev.max_score > 0 ? Math.round((ev.final_score / ev.max_score) * 100) : 0) }}>
              {ev.final_score}/{ev.max_score}
            </span>
          </div>

          {ev.ai_feedback && (
            <p style={{ fontSize: '0.8rem', color: '#A8B5CA', lineHeight: 1.6, margin: '0 0 0.75rem 0' }}>
              {ev.ai_feedback}
            </p>
          )}

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {ev.strengths && ev.strengths.length > 0 && (
              <div style={{ flex: 1, minWidth: '140px' }}>
                <div style={{ fontSize: '0.72rem', color: '#22C55E', fontWeight: 600, marginBottom: '0.4rem' }}>Strengths</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                  {ev.strengths.map((s, j) => (
                    <span key={j} style={{
                      fontSize: '0.7rem', backgroundColor: 'rgba(34,197,94,0.1)',
                      color: '#22C55E', padding: '0.15rem 0.5rem', borderRadius: '5px',
                      border: '1px solid rgba(34,197,94,0.25)',
                    }}>{s}</span>
                  ))}
                </div>
              </div>
            )}

            {ev.improvements && ev.improvements.length > 0 && (
              <div style={{ flex: 1, minWidth: '140px' }}>
                <div style={{ fontSize: '0.72rem', color: '#F59E0B', fontWeight: 600, marginBottom: '0.4rem' }}>Improvements</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                  {ev.improvements.map((s, j) => (
                    <span key={j} style={{
                      fontSize: '0.7rem', backgroundColor: 'rgba(245,158,11,0.1)',
                      color: '#F59E0B', padding: '0.15rem 0.5rem', borderRadius: '5px',
                      border: '1px solid rgba(245,158,11,0.25)',
                    }}>{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ))}

      {/* Back button bottom */}
      <button
        onClick={onBack}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          marginTop: '0.5rem', padding: '0.55rem 1.25rem',
          background: 'linear-gradient(135deg, #4169F5, #7155E8)',
          color: '#F8FAFC', border: 'none', borderRadius: '8px',
          fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer',
        }}
      >
        ← Back to Dashboard
      </button>
    </div>
  );
}
