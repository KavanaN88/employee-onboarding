import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  Tooltip,
} from "recharts";
import { Brain, Loader2, CheckCircle, AlertTriangle, TrendingUp, BookOpen } from "lucide-react";
import { getTwinAnalysis, runTwinAnalysis } from "../../api";

interface SkillEntry {
  skill_name: string;
  category: string;
  self_rating: number;
  verified_rating: number;
  evidence?: string;
  gap?: number;
}

interface AnalysisData {
  id: number;
  match_score: number;
  readiness_score: number;
  accurate_skills: SkillEntry[];
  overestimated_skills: SkillEntry[];
  underestimated_skills: SkillEntry[];
  ai_summary: string;
  recommended_paths: Array<{ skill: string; resource: string; priority: string }>;
  self_skills: SkillEntry[];
  verified_skills: SkillEntry[];
  analyzed_at: string;
}

interface Props {
  onGoToAssessment?: () => void;
}

function StatCard({ label, value, color, sub }: { label: string; value: string | number; color: string; sub?: string }) {
  return (
    <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
      <div style={{ fontSize: '2rem', fontWeight: 700, color, lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: '0.75rem', color: '#A8B5CA' }}>{sub}</div>}
      <div style={{ fontSize: '0.78rem', color: '#A8B5CA', marginTop: '0.25rem' }}>{label}</div>
    </div>
  );
}

function buildRadarData(selfSkills: SkillEntry[], verifiedSkills: SkillEntry[]) {
  const categories = ['Frontend', 'Backend', 'Database', 'DevOps', 'Soft Skills'];

  const avgByCategory = (skills: SkillEntry[], cat: string) => {
    const catSkills = skills.filter((s) => s.category === cat);
    if (!catSkills.length) return 0;
    const ratingKey = 'verified_rating' in catSkills[0] ? 'verified_rating' : 'self_rating';
    return catSkills.reduce((acc, s) => acc + ((s as any)[ratingKey] ?? s.self_rating ?? 0), 0) / catSkills.length;
  };

  return categories.map((cat) => ({
    subject: cat,
    self: avgByCategory(selfSkills, cat),
    verified: avgByCategory(verifiedSkills, cat),
    fullMark: 5,
  }));
}

function buildBarData(skills: SkillEntry[]) {
  return skills.slice(0, 10).map((s) => ({
    name: s.skill_name,
    value: (s.verified_rating ?? s.self_rating ?? 0) * 20,
    self: (s.self_rating ?? 0) * 20,
  }));
}

export function TwinAnalysisReport({ onGoToAssessment }: Props) {
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reanalyzing, setReanalyzing] = useState(false);

  useEffect(() => {
    getTwinAnalysis()
      .then((data) => setAnalysis(data))
      .catch((e: any) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleReanalyze = async () => {
    setReanalyzing(true);
    setError('');
    try {
      const data = await runTwinAnalysis();
      setAnalysis(data);
    } catch (e: any) {
      setError(e.message || 'Analysis failed');
    } finally {
      setReanalyzing(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '4rem', color: '#A8B5CA' }}>
        <Loader2 size={24} className="animate-spin" style={{ marginRight: '0.75rem' }} />
        Loading analysis...
      </div>
    );
  }

  if (!analysis) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
        <Brain size={40} style={{ color: '#263B5B' }} />
        <p style={{ color: '#A8B5CA', fontSize: '0.9rem' }}>
          Complete self-assessment and shadow simulation first to generate your Twin Analysis.
        </p>
        {error && <p style={{ color: '#f43f5e', fontSize: '0.825rem' }}>{error}</p>}
        <button
          onClick={onGoToAssessment}
          style={{ background: '#4169F5', color: '#F8FAFC', border: 'none', borderRadius: '8px', padding: '0.6rem 1.25rem', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem' }}
        >
          Go to Self Assessment
        </button>
      </div>
    );
  }

  const allSkills = [
    ...analysis.accurate_skills,
    ...analysis.overestimated_skills,
    ...analysis.underestimated_skills,
  ];

  const radarData = buildRadarData(analysis.self_skills, analysis.verified_skills.length ? analysis.verified_skills : allSkills);
  const barData = buildBarData(allSkills);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{ padding: '1.5rem', maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
    >
      {/* Header */}
      <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 42, height: 42, borderRadius: '10px', background: 'rgba(113,85,232,0.15)', border: '1px solid rgba(113,85,232,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Brain size={20} style={{ color: '#7155E8' }} />
          </div>
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1.2rem', color: '#F8FAFC', margin: 0 }}>Twin Analysis Report</h2>
            <p style={{ fontSize: '0.78rem', color: '#A8B5CA', margin: 0 }}>
              Analyzed {new Date(analysis.analyzed_at).toLocaleDateString()}
            </p>
          </div>
        </div>
        <button
          onClick={handleReanalyze}
          disabled={reanalyzing}
          style={{ background: 'transparent', border: '1px solid #263B5B', color: '#A8B5CA', borderRadius: '8px', padding: '0.5rem 1rem', cursor: reanalyzing ? 'not-allowed' : 'pointer', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: reanalyzing ? 0.6 : 1 }}
        >
          {reanalyzing ? <Loader2 size={13} className="animate-spin" /> : <Brain size={13} />}
          Re-analyze
        </button>
      </div>

      {error && <p style={{ color: '#f43f5e', fontSize: '0.825rem' }}>{error}</p>}

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
        <StatCard label="Match Score" value={`${analysis.match_score}%`} color="#4169F5" sub="Self vs Verified" />
        <StatCard label="Readiness Score" value={`${analysis.readiness_score}%`} color="#27C7D9" sub="Overall readiness" />
        <StatCard label="Skills Accurate" value={analysis.accurate_skills.length} color="#22c55e" sub="Well calibrated" />
        <StatCard label="Skills to Improve" value={analysis.overestimated_skills.length} color="#f59e0b" sub="Overestimated" />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Radar chart */}
        <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontWeight: 600, color: '#F8FAFC', fontSize: '0.95rem', marginBottom: '1rem' }}>Skills Overview</h3>
          {/* Legend */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.75rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#A8B5CA' }}>
              <span style={{ width: 12, height: 3, borderRadius: 2, background: '#4169F5', display: 'inline-block' }} />Self
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#A8B5CA' }}>
              <span style={{ width: 12, height: 3, borderRadius: 2, background: '#27C7D9', display: 'inline-block' }} />Verified
            </span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#263B5B" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#A8B5CA', fontSize: 11 }} />
              <Radar
                name="Self"
                dataKey="self"
                stroke="#4169F5"
                fill="#4169F5"
                fillOpacity={0.2}
              />
              <Radar
                name="Verified"
                dataKey="verified"
                stroke="#27C7D9"
                fill="#27C7D9"
                fillOpacity={0.2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Bar chart */}
        <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontWeight: 600, color: '#F8FAFC', fontSize: '0.95rem', marginBottom: '1rem' }}>Skill Levels</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart layout="vertical" data={barData} margin={{ left: 10, right: 20 }}>
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#A8B5CA', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#A8B5CA', fontSize: 10 }} width={80} />
              <Tooltip
                contentStyle={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '8px', color: '#F8FAFC', fontSize: '0.8rem' }}
                formatter={(value) => [`${value}%`, 'Level']}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {barData.map((_, index) => (
                  <Cell key={index} fill="#4169F5" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Three column skill breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
        {/* Accurate */}
        <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <CheckCircle size={15} style={{ color: '#22c55e' }} />
            <span style={{ fontWeight: 600, color: '#22c55e', fontSize: '0.875rem' }}>Accurate ({analysis.accurate_skills.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {analysis.accurate_skills.slice(0, 8).map((s) => (
              <div key={s.skill_name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                <span style={{ color: '#F8FAFC' }}>{s.skill_name}</span>
                <span style={{ color: '#22c55e' }}>{s.verified_rating ?? s.self_rating}/5</span>
              </div>
            ))}
          </div>
        </div>

        {/* Underestimated */}
        <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <TrendingUp size={15} style={{ color: '#27C7D9' }} />
            <span style={{ fontWeight: 600, color: '#27C7D9', fontSize: '0.875rem' }}>Underestimated ({analysis.underestimated_skills.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {analysis.underestimated_skills.slice(0, 8).map((s) => (
              <div key={s.skill_name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                <span style={{ color: '#F8FAFC' }}>{s.skill_name}</span>
                <span style={{ color: '#27C7D9' }}>+{(s.gap ?? 0).toFixed(1)}</span>
              </div>
            ))}
            {analysis.underestimated_skills.length === 0 && (
              <p style={{ color: '#A8B5CA', fontSize: '0.78rem' }}>None identified</p>
            )}
          </div>
        </div>

        {/* Overestimated */}
        <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <AlertTriangle size={15} style={{ color: '#f59e0b' }} />
            <span style={{ fontWeight: 600, color: '#f59e0b', fontSize: '0.875rem' }}>Overestimated ({analysis.overestimated_skills.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {analysis.overestimated_skills.slice(0, 8).map((s) => (
              <div key={s.skill_name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                <span style={{ color: '#F8FAFC' }}>{s.skill_name}</span>
                <span style={{ color: '#f59e0b' }}>{(s.gap ?? 0).toFixed(1)}</span>
              </div>
            ))}
            {analysis.overestimated_skills.length === 0 && (
              <p style={{ color: '#A8B5CA', fontSize: '0.78rem' }}>None identified</p>
            )}
          </div>
        </div>
      </div>

      {/* AI Summary */}
      {analysis.ai_summary && (
        <div style={{ background: '#142440', borderLeft: '4px solid #4169F5', borderRadius: '0 12px 12px 0', padding: '1.25rem 1.5rem', border: '1px solid #263B5B' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
            <Brain size={16} style={{ color: '#4169F5' }} />
            <span style={{ fontWeight: 600, color: '#F8FAFC', fontSize: '0.875rem' }}>AI Summary</span>
          </div>
          <p style={{ color: '#A8B5CA', fontSize: '0.875rem', lineHeight: 1.6, margin: 0 }}>{analysis.ai_summary}</p>
        </div>
      )}

      {/* Recommended Learning Paths */}
      {analysis.recommended_paths.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <BookOpen size={16} style={{ color: '#27C7D9' }} />
            <h3 style={{ fontWeight: 600, color: '#F8FAFC', margin: 0 }}>Recommended Learning Paths</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
            {analysis.recommended_paths.map((path, i) => (
              <div key={i} style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontWeight: 600, color: '#F8FAFC', fontSize: '0.875rem' }}>{path.skill}</span>
                  <span style={{ padding: '1px 8px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 600, background: 'rgba(244,63,94,0.12)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.25)', textTransform: 'capitalize' }}>
                    {path.priority}
                  </span>
                </div>
                <p style={{ color: '#A8B5CA', fontSize: '0.8rem', margin: 0 }}>{path.resource}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
