import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Sparkles, CheckCircle, Loader2, Clock, Zap, ChevronRight } from "lucide-react";
import { identifyEmployee, aiAssignProject } from "../../api";

interface EmployeeProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  employee_code?: string;
  skills_summary: Array<{ skill: string; level: number }>;
}

interface TimelineStep {
  id: number;
  step_title: string;
  description: string;
  estimated_hours: number;
  day_number: number;
  completed_at: string | null;
}

interface Project {
  id: number;
  title: string;
  description: string;
  tech_stack: string[];
  difficulty: string;
  estimated_hours: number;
}

interface AssignmentResult {
  assignment: { id: number; status: string; assigned_at: string };
  project: Project;
  timeline_steps: TimelineStep[];
}

const CARD: React.CSSProperties = {
  background: '#142440',
  border: '1px solid #263B5B',
  borderRadius: '12px',
  padding: '1.5rem',
};

const CARD_SM: React.CSSProperties = {
  background: '#142440',
  border: '1px solid #263B5B',
  borderRadius: '12px',
  padding: '1rem',
};

const INPUT: React.CSSProperties = {
  background: '#0D1933',
  border: '1px solid #263B5B',
  borderRadius: '8px',
  color: '#F8FAFC',
  padding: '0.6rem 0.9rem',
  fontSize: '0.9rem',
  width: '100%',
  boxSizing: 'border-box',
  outline: 'none',
};

const BTN_PRIMARY: React.CSSProperties = {
  background: '#4169F5',
  color: '#F8FAFC',
  border: 'none',
  borderRadius: '8px',
  padding: '0.6rem 1.25rem',
  fontWeight: 600,
  fontSize: '0.9rem',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem',
};

function difficultyColor(d: string): string {
  if (d === 'easy') return '#22c55e';
  if (d === 'hard') return '#f43f5e';
  return '#f59e0b';
}

export function ShadowOnboarding() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [employeeId, setEmployeeId] = useState('');
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [assignment, setAssignment] = useState<AssignmentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleIdentify = async () => {
    if (!employeeId.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await identifyEmployee(employeeId.trim());
      setProfile(data);
      setStep(2);
    } catch (e: any) {
      setError(e.message || 'Could not identify employee');
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await aiAssignProject();
      setAssignment(data);
      setStep(3);
    } catch (e: any) {
      setError(e.message || 'Could not assign project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '1.5rem', maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={CARD}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 42, height: 42, borderRadius: '10px', background: 'rgba(65,105,245,0.15)', border: '1px solid rgba(65,105,245,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={20} style={{ color: '#4169F5' }} />
          </div>
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1.2rem', color: '#F8FAFC', margin: 0 }}>AI Onboarding</h2>
            <p style={{ fontSize: '0.8rem', color: '#A8B5CA', margin: 0 }}>Shadow Mode — identify, assign, and start your project journey</p>
          </div>
        </div>

        {/* Step indicators */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.25rem' }}>
          {[
            { n: 1, label: 'Identify' },
            { n: 2, label: 'Assign Project' },
            { n: 3, label: 'Timeline' },
          ].map((s, i) => (
            <div key={s.n} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: step > s.n ? '#22c55e' : step === s.n ? '#4169F5' : 'rgba(38,59,91,0.6)',
                color: '#F8FAFC', fontSize: '0.75rem', fontWeight: 700,
              }}>
                {step > s.n ? <CheckCircle size={14} /> : s.n}
              </div>
              <span style={{ fontSize: '0.78rem', color: step >= s.n ? '#F8FAFC' : '#A8B5CA', fontWeight: step === s.n ? 600 : 400 }}>
                {s.label}
              </span>
              {i < 2 && <ChevronRight size={14} style={{ color: '#263B5B' }} />}
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Identify */}
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.5rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <User size={18} style={{ color: '#27C7D9' }} />
              <h3 style={{ fontWeight: 600, color: '#F8FAFC', margin: 0 }}>Identify Employee</h3>
            </div>
            <p style={{ color: '#A8B5CA', fontSize: '0.875rem', marginBottom: '1rem' }}>
              Enter your Employee ID or email address to get started.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                style={{ ...INPUT, flex: 1, minWidth: '200px' }}
                placeholder="e.g. EMP-0101 or dev@demo.io"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleIdentify()}
              />
              <button
                style={{ ...BTN_PRIMARY, opacity: loading || !employeeId.trim() ? 0.6 : 1 }}
                disabled={loading || !employeeId.trim()}
                onClick={handleIdentify}
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <User size={15} />}
                Identify Me
              </button>
            </div>
            {error && <p style={{ color: '#f43f5e', fontSize: '0.825rem', marginTop: '0.75rem' }}>{error}</p>}
          </motion.div>
        )}

        {/* Step 2: Show profile + assign */}
        {step === 2 && profile && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            {/* Profile card */}
            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(65,105,245,0.2)', color: '#4169F5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1.1rem' }}>
                  {profile.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p style={{ fontWeight: 700, color: '#F8FAFC', fontSize: '1rem', margin: 0 }}>{profile.name}</p>
                  <p style={{ color: '#A8B5CA', fontSize: '0.8rem', margin: 0 }}>{profile.email}</p>
                </div>
                <span style={{ marginLeft: 'auto', padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(39,199,217,0.12)', color: '#27C7D9', border: '1px solid rgba(39,199,217,0.25)' }}>
                  {profile.role}
                </span>
              </div>
              {profile.skills_summary.length > 0 && (
                <div>
                  <p style={{ fontSize: '0.78rem', color: '#A8B5CA', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>Skills</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {profile.skills_summary.map((s) => (
                      <span key={s.skill} style={{ padding: '2px 10px', borderRadius: '999px', fontSize: '0.75rem', background: 'rgba(65,105,245,0.1)', color: '#4169F5', border: '1px solid rgba(65,105,245,0.2)' }}>
                        {s.skill} · {s.level}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Assign button */}
            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <Sparkles size={18} style={{ color: '#4169F5' }} />
                <h3 style={{ fontWeight: 600, color: '#F8FAFC', margin: 0 }}>Get AI Project Assignment</h3>
              </div>
              <p style={{ color: '#A8B5CA', fontSize: '0.875rem', marginBottom: '1rem' }}>
                Our AI will analyze your profile and select the most relevant project for your skill development.
              </p>
              {loading && (
                <p style={{ color: '#27C7D9', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Loader2 size={15} className="animate-spin" />
                  AI is analyzing your profile and selecting the right project...
                </p>
              )}
              {error && <p style={{ color: '#f43f5e', fontSize: '0.825rem', marginBottom: '0.75rem' }}>{error}</p>}
              <button
                style={{ ...BTN_PRIMARY, opacity: loading ? 0.6 : 1 }}
                disabled={loading}
                onClick={handleAssign}
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                Get AI Project Assignment
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Timeline */}
        {step === 3 && assignment && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            {/* Project card */}
            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <h3 style={{ fontWeight: 700, color: '#F8FAFC', fontSize: '1.1rem', margin: 0 }}>{assignment.project.title}</h3>
                <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, background: `rgba(${assignment.project.difficulty === 'easy' ? '34,197,94' : assignment.project.difficulty === 'hard' ? '244,63,94' : '245,158,11'},0.12)`, color: difficultyColor(assignment.project.difficulty), border: `1px solid rgba(${assignment.project.difficulty === 'easy' ? '34,197,94' : assignment.project.difficulty === 'hard' ? '244,63,94' : '245,158,11'},0.3)`, textTransform: 'capitalize', flexShrink: 0 }}>
                  {assignment.project.difficulty}
                </span>
              </div>
              <p style={{ color: '#A8B5CA', fontSize: '0.875rem', marginBottom: '1rem' }}>{assignment.project.description}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#A8B5CA', fontSize: '0.8rem' }}>
                  <Clock size={13} />
                  {assignment.project.estimated_hours}h estimated
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {assignment.project.tech_stack.map((t) => (
                    <span key={t} style={{ padding: '1px 8px', borderRadius: '999px', fontSize: '0.72rem', background: 'rgba(113,85,232,0.12)', color: '#7155E8', border: '1px solid rgba(113,85,232,0.25)' }}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div style={CARD}>
              <h3 style={{ fontWeight: 600, color: '#F8FAFC', marginBottom: '1.25rem' }}>AI-Generated Timeline</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative' }}>
                {/* Vertical line */}
                <div style={{ position: 'absolute', left: '13px', top: '28px', bottom: '0', width: '2px', background: '#263B5B' }} />
                {assignment.timeline_steps.map((s) => (
                  <div key={s.id} style={{ display: 'flex', gap: '1rem', position: 'relative' }}>
                    {/* Day badge */}
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#4169F5', color: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0, zIndex: 1 }}>
                      {s.day_number}
                    </div>
                    <div style={{ ...CARD_SM, flex: 1, padding: '0.875rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                        <span style={{ fontWeight: 600, color: '#F8FAFC', fontSize: '0.9rem' }}>{s.step_title}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#A8B5CA', fontSize: '0.75rem', flexShrink: 0 }}>
                          <Clock size={12} />{s.estimated_hours}h
                        </span>
                      </div>
                      <p style={{ color: '#A8B5CA', fontSize: '0.8rem', margin: 0 }}>{s.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Start button */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                style={{ ...BTN_PRIMARY, background: '#27C7D9', gap: '0.5rem' }}
                onClick={() => {/* navigate to workspace */}}
              >
                <Zap size={16} />
                Start Working
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
