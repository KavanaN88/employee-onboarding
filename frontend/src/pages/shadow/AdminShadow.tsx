import React, { useEffect, useState } from 'react';
import { api } from '../../api';

interface Simulation {
  id: number;
  title: string;
  job_role: string | null;
  department: string | null;
  difficulty: string;
  estimated_duration_minutes: number;
  technologies: string[] | null;
  is_active: boolean;
  created_at: string | null;
}

interface Assignment {
  id: number;
  simulation_id: number;
  employee_id: number;
  status: string;
  assigned_at: string | null;
  deadline: string | null;
  simulation: { title: string } | null;
}

interface Analytics {
  total_simulations: number;
  total_assignments: number;
  completed_assignments: number;
  avg_score: number;
  top_performers: Array<{ employee_id: number; name: string; avg_score: number }>;
}

interface SimFormData {
  title: string;
  description: string;
  job_role: string;
  department: string;
  difficulty: string;
  estimated_duration_minutes: number;
  technologies: string;
  instructions: string;
}

type Tab = 'simulations' | 'assignments' | 'analytics';

interface AdminShadowProps {
  user: { id: number; name: string; role: string };
}

const CARD: React.CSSProperties = {
  backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.25rem',
};

const INPUT: React.CSSProperties = {
  width: '100%', backgroundColor: 'rgba(38,59,91,0.4)', border: '1px solid #263B5B',
  borderRadius: '7px', padding: '0.45rem 0.65rem', fontSize: '0.82rem',
  color: '#F8FAFC', outline: 'none', boxSizing: 'border-box',
};

const LABEL: React.CSSProperties = {
  fontSize: '0.75rem', color: '#A8B5CA', fontWeight: 600, display: 'block', marginBottom: '0.3rem',
};

function diffBadge(d: string) {
  const c: Record<string, { bg: string; color: string }> = {
    easy: { bg: 'rgba(34,197,94,0.15)', color: '#22C55E' },
    medium: { bg: 'rgba(245,158,11,0.15)', color: '#F59E0B' },
    hard: { bg: 'rgba(244,63,94,0.15)', color: '#F43F5E' },
  };
  const cfg = c[d] ?? c.medium;
  return (
    <span style={{ fontSize: '0.7rem', fontWeight: 600, padding: '0.1rem 0.4rem', borderRadius: '5px', textTransform: 'capitalize', backgroundColor: cfg.bg, color: cfg.color }}>
      {d}
    </span>
  );
}

function statusBadge(s: string) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    not_started: { bg: 'rgba(168,181,202,0.15)', color: '#A8B5CA', label: 'Not Started' },
    in_progress: { bg: 'rgba(65,105,245,0.15)', color: '#4169F5', label: 'In Progress' },
    submitted: { bg: 'rgba(39,199,217,0.15)', color: '#27C7D9', label: 'Submitted' },
    under_evaluation: { bg: 'rgba(245,158,11,0.15)', color: '#F59E0B', label: 'Under Eval' },
    completed: { bg: 'rgba(34,197,94,0.15)', color: '#22C55E', label: 'Completed' },
  };
  const cfg = map[s] ?? map.not_started;
  return (
    <span style={{ fontSize: '0.7rem', fontWeight: 600, padding: '0.1rem 0.5rem', borderRadius: '5px', backgroundColor: cfg.bg, color: cfg.color }}>
      {cfg.label}
    </span>
  );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div style={{ ...CARD, textAlign: 'center', flex: '1 1 140px' }}>
      <div style={{ fontSize: '1.8rem', fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: '#A8B5CA', marginTop: '0.25rem' }}>{label}</div>
    </div>
  );
}

export function AdminShadow({ user }: AdminShadowProps) {
  const [activeTab, setActiveTab] = useState<Tab>('simulations');
  const [simulations, setSimulations] = useState<Simulation[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const emptyForm: SimFormData = {
    title: '', description: '', job_role: '', department: '',
    difficulty: 'medium', estimated_duration_minutes: 60,
    technologies: '', instructions: '',
  };
  const [form, setForm] = useState<SimFormData>(emptyForm);

  const [assignForm, setAssignForm] = useState({ simulation_id: 0, employee_id: 0, deadline: '' });
  const [assignError, setAssignError] = useState('');

  useEffect(() => {
    loadSimulations();
  }, []);

  useEffect(() => {
    if (activeTab === 'assignments') loadAssignments();
    if (activeTab === 'analytics') loadAnalytics();
  }, [activeTab]);

  const loadSimulations = () => {
    api<Simulation[]>('/shadow/simulations')
      .then(setSimulations)
      .catch(() => null);
  };

  const loadAssignments = () => {
    api<Assignment[]>('/shadow/assignments')
      .then(setAssignments)
      .catch(() => null);
  };

  const loadAnalytics = () => {
    api<Analytics>('/shadow/analytics')
      .then(setAnalytics)
      .catch(() => null);
  };

  const handleCreateSim = async () => {
    if (!form.title.trim()) { setFormError('Title is required'); return; }
    setFormLoading(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        estimated_duration_minutes: Number(form.estimated_duration_minutes),
        technologies: form.technologies ? form.technologies.split(',').map(s => s.trim()).filter(Boolean) : [],
      };
      await api<Simulation>('/shadow/simulations', { body: payload });
      setShowCreateModal(false);
      setForm(emptyForm);
      loadSimulations();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to create');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeactivate = async (id: number) => {
    if (!window.confirm('Deactivate this simulation?')) return;
    try {
      await api(`/shadow/simulations/${id}`, { method: 'DELETE' });
      loadSimulations();
    } catch {
      // ignore
    }
  };

  const handleAssign = async () => {
    if (!assignForm.simulation_id || !assignForm.employee_id) {
      setAssignError('Simulation and Employee ID are required');
      return;
    }
    setFormLoading(true);
    setAssignError('');
    try {
      await api('/shadow/assignments', {
        body: {
          simulation_id: assignForm.simulation_id,
          employee_id: assignForm.employee_id,
          deadline: assignForm.deadline || null,
        },
      });
      setShowAssignModal(false);
      setAssignForm({ simulation_id: 0, employee_id: 0, deadline: '' });
      if (activeTab === 'assignments') loadAssignments();
    } catch (err: unknown) {
      setAssignError(err instanceof Error ? err.message : 'Failed to assign');
    } finally {
      setFormLoading(false);
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'simulations', label: '📋 Simulations' },
    { key: 'assignments', label: '👥 Assignments' },
    { key: 'analytics', label: '📊 Analytics' },
  ];

  return (
    <div style={{ padding: '1.5rem', overflowY: 'auto', height: '100%' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#F8FAFC', margin: '0 0 0.25rem 0' }}>
          Shadow Mode Admin
        </h2>
        <p style={{ color: '#A8B5CA', fontSize: '0.875rem', margin: 0 }}>
          Manage simulations, assignments, and view analytics.
        </p>
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '1.5rem', borderBottom: '1px solid #263B5B', paddingBottom: '0' }}>
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={{
              padding: '0.55rem 1.1rem', fontSize: '0.85rem', fontWeight: 600,
              cursor: 'pointer', border: 'none', borderRadius: '8px 8px 0 0',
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

      {/* Simulations tab */}
      {activeTab === 'simulations' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button
              onClick={() => { setShowCreateModal(true); setFormError(''); setForm(emptyForm); }}
              style={{
                padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600,
                cursor: 'pointer', background: 'linear-gradient(135deg, #4169F5, #7155E8)',
                color: '#F8FAFC', border: 'none',
              }}
            >
              + Create Simulation
            </button>
          </div>

          {simulations.length === 0 ? (
            <div style={{ color: '#A8B5CA', textAlign: 'center', padding: '2rem', fontSize: '0.9rem' }}>
              No simulations yet. Create your first one!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {simulations.map(sim => (
                <div key={sim.id} style={{ ...CARD, display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#F8FAFC', marginBottom: '0.2rem' }}>{sim.title}</div>
                    <div style={{ fontSize: '0.78rem', color: '#A8B5CA' }}>
                      {sim.job_role && <span style={{ marginRight: '0.5rem' }}>{sim.job_role}</span>}
                      {sim.department && <span>{sim.department}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {diffBadge(sim.difficulty)}
                    <span style={{ fontSize: '0.72rem', color: '#A8B5CA' }}>⏱ {sim.estimated_duration_minutes}m</span>
                    {sim.technologies?.map(t => (
                      <span key={t} style={{ fontSize: '0.68rem', backgroundColor: 'rgba(113,85,232,0.12)', color: '#7155E8', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>{t}</span>
                    ))}
                  </div>
                  <button
                    onClick={() => handleDeactivate(sim.id)}
                    style={{
                      padding: '0.3rem 0.7rem', borderRadius: '7px', fontSize: '0.75rem',
                      cursor: 'pointer', backgroundColor: 'rgba(244,63,94,0.1)',
                      color: '#F43F5E', border: '1px solid rgba(244,63,94,0.25)',
                    }}
                  >
                    Deactivate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Assignments tab */}
      {activeTab === 'assignments' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button
              onClick={() => { setShowAssignModal(true); setAssignError(''); }}
              style={{
                padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600,
                cursor: 'pointer', background: 'linear-gradient(135deg, #27C7D9, #4169F5)',
                color: '#F8FAFC', border: 'none',
              }}
            >
              + Assign Simulation
            </button>
          </div>

          {assignments.length === 0 ? (
            <div style={{ color: '#A8B5CA', textAlign: 'center', padding: '2rem', fontSize: '0.9rem' }}>
              No assignments yet.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #263B5B' }}>
                    {['ID', 'Simulation', 'Employee ID', 'Status', 'Assigned At', 'Deadline'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '0.4rem 0.75rem', color: '#A8B5CA', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {assignments.map(a => (
                    <tr key={a.id} style={{ borderBottom: '1px solid rgba(38,59,91,0.4)' }}>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#A8B5CA' }}>#{a.id}</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#F8FAFC', fontWeight: 500 }}>
                        {a.simulation?.title ?? `Sim #${a.simulation_id}`}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#A8B5CA' }}>#{a.employee_id}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>{statusBadge(a.status)}</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#A8B5CA' }}>
                        {a.assigned_at ? new Date(a.assigned_at).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#A8B5CA' }}>
                        {a.deadline ? new Date(a.deadline).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Analytics tab */}
      {activeTab === 'analytics' && (
        <div>
          {!analytics ? (
            <div style={{ color: '#A8B5CA', textAlign: 'center', padding: '2rem' }}>Loading analytics…</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <StatCard label="Total Simulations" value={analytics.total_simulations} color="#4169F5" />
                <StatCard label="Total Assignments" value={analytics.total_assignments} color="#27C7D9" />
                <StatCard label="Completed" value={analytics.completed_assignments} color="#22C55E" />
                <StatCard label="Avg Score" value={analytics.avg_score || '—'} color="#7155E8" />
              </div>

              <div style={CARD}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#F8FAFC', margin: '0 0 0.75rem 0' }}>Top Performers</h3>
                {analytics.top_performers.length === 0 ? (
                  <div style={{ color: '#A8B5CA', fontSize: '0.85rem' }}>No evaluations yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {analytics.top_performers.map((p, i) => (
                      <div key={p.employee_id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{
                          width: '24px', height: '24px', borderRadius: '50%',
                          backgroundColor: i === 0 ? 'rgba(245,158,11,0.2)' : 'rgba(38,59,91,0.6)',
                          color: i === 0 ? '#F59E0B' : '#A8B5CA',
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.72rem', fontWeight: 700, flexShrink: 0,
                        }}>{i + 1}</span>
                        <span style={{ flex: 1, fontSize: '0.85rem', color: '#F8FAFC' }}>{p.name}</span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#22C55E' }}>{p.avg_score}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Simulation Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(11,21,48,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '16px',
            padding: '1.5rem', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto',
          }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#F8FAFC', margin: '0 0 1.25rem 0' }}>
              Create Simulation
            </h3>
            {formError && (
              <div style={{ backgroundColor: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: '8px', padding: '0.5rem 0.75rem', color: '#F43F5E', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                {formError}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {(['title', 'description', 'job_role', 'department', 'instructions'] as const).map(field => (
                <div key={field}>
                  <label style={LABEL}>{field.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</label>
                  {field === 'description' || field === 'instructions' ? (
                    <textarea
                      value={form[field]}
                      onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                      rows={3}
                      style={{ ...INPUT, resize: 'vertical', fontFamily: 'inherit' }}
                    />
                  ) : (
                    <input
                      type="text"
                      value={form[field]}
                      onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                      style={INPUT}
                    />
                  )}
                </div>
              ))}
              <div>
                <label style={LABEL}>Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))}
                  style={{ ...INPUT }}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label style={LABEL}>Estimated Duration (minutes)</label>
                <input
                  type="number"
                  value={form.estimated_duration_minutes}
                  onChange={e => setForm(f => ({ ...f, estimated_duration_minutes: Number(e.target.value) }))}
                  style={INPUT}
                />
              </div>
              <div>
                <label style={LABEL}>Technologies (comma-separated)</label>
                <input
                  type="text"
                  value={form.technologies}
                  onChange={e => setForm(f => ({ ...f, technologies: e.target.value }))}
                  placeholder="Python, FastAPI, React"
                  style={INPUT}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{
                  padding: '0.45rem 0.9rem', borderRadius: '8px', fontSize: '0.82rem',
                  cursor: 'pointer', backgroundColor: 'transparent', color: '#A8B5CA',
                  border: '1px solid #263B5B',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSim}
                disabled={formLoading}
                style={{
                  padding: '0.45rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600,
                  cursor: formLoading ? 'not-allowed' : 'pointer',
                  background: 'linear-gradient(135deg, #4169F5, #7155E8)',
                  color: '#F8FAFC', border: 'none', opacity: formLoading ? 0.7 : 1,
                }}
              >
                {formLoading ? 'Creating…' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(11,21,48,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '16px',
            padding: '1.5rem', width: '100%', maxWidth: '400px',
          }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#F8FAFC', margin: '0 0 1.25rem 0' }}>
              Assign Simulation
            </h3>
            {assignError && (
              <div style={{ backgroundColor: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: '8px', padding: '0.5rem 0.75rem', color: '#F43F5E', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                {assignError}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={LABEL}>Simulation</label>
                <select
                  value={assignForm.simulation_id}
                  onChange={e => setAssignForm(f => ({ ...f, simulation_id: Number(e.target.value) }))}
                  style={INPUT}
                >
                  <option value={0}>Select a simulation</option>
                  {simulations.map(s => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={LABEL}>Employee ID</label>
                <input
                  type="number"
                  value={assignForm.employee_id || ''}
                  onChange={e => setAssignForm(f => ({ ...f, employee_id: Number(e.target.value) }))}
                  placeholder="Enter employee user ID"
                  style={INPUT}
                />
              </div>
              <div>
                <label style={LABEL}>Deadline (optional)</label>
                <input
                  type="datetime-local"
                  value={assignForm.deadline}
                  onChange={e => setAssignForm(f => ({ ...f, deadline: e.target.value }))}
                  style={INPUT}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowAssignModal(false)}
                style={{
                  padding: '0.45rem 0.9rem', borderRadius: '8px', fontSize: '0.82rem',
                  cursor: 'pointer', backgroundColor: 'transparent', color: '#A8B5CA',
                  border: '1px solid #263B5B',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={formLoading}
                style={{
                  padding: '0.45rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600,
                  cursor: formLoading ? 'not-allowed' : 'pointer',
                  background: 'linear-gradient(135deg, #27C7D9, #4169F5)',
                  color: '#F8FAFC', border: 'none', opacity: formLoading ? 0.7 : 1,
                }}
              >
                {formLoading ? 'Assigning…' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
