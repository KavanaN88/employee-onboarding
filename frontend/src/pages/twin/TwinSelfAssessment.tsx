import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, Loader2, Brain, ChevronRight } from "lucide-react";
import { submitSelfAssessment, runTwinAnalysis } from "../../api";

const SKILLS_BY_CATEGORY: Record<string, string[]> = {
  "Frontend": ["React", "TypeScript", "JavaScript", "HTML/CSS", "Tailwind CSS"],
  "Backend": ["Python", "FastAPI", "Node.js", "REST APIs", "Authentication"],
  "Database": ["PostgreSQL", "SQL", "SQLAlchemy", "Data Modeling"],
  "DevOps": ["Git", "Docker", "CI/CD", "Linux"],
  "Soft Skills": ["Problem Solving", "Communication", "Teamwork", "Time Management"],
};

const RATING_LABELS: Record<number, string> = {
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

type Ratings = Record<string, number>;

interface Props {
  onAnalysisComplete?: () => void;
}

export function TwinSelfAssessment({ onAnalysisComplete }: Props) {
  const categories = Object.keys(SKILLS_BY_CATEGORY);
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  const [ratings, setRatings] = useState<Ratings>({});
  const [submitting, setSubmitting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const setRating = (skill: string, rating: number) => {
    setRatings((prev) => ({ ...prev, [skill]: rating }));
  };

  const ratedCount = Object.keys(ratings).length;
  const totalSkills = Object.values(SKILLS_BY_CATEGORY).flat().length;

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const skills = Object.entries(ratings).map(([skill_name, self_rating]) => {
        const category = Object.entries(SKILLS_BY_CATEGORY).find(([, skills]) =>
          skills.includes(skill_name)
        )?.[0] ?? 'Other';
        return { skill_name, category, self_rating };
      });
      await submitSelfAssessment(skills);
      setSaved(true);
    } catch (e: any) {
      setError(e.message || 'Failed to save assessment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError('');
    try {
      await runTwinAnalysis();
      onAnalysisComplete?.();
    } catch (e: any) {
      setError(e.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div style={{ padding: '1.5rem', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 42, height: 42, borderRadius: '10px', background: 'rgba(113,85,232,0.15)', border: '1px solid rgba(113,85,232,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Brain size={20} style={{ color: '#7155E8' }} />
          </div>
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1.2rem', color: '#F8FAFC', margin: 0 }}>Self Assessment</h2>
            <p style={{ fontSize: '0.8rem', color: '#A8B5CA', margin: 0 }}>Rate your proficiency in each skill honestly</p>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#4169F5' }}>{ratedCount}</span>
            <span style={{ fontSize: '0.8rem', color: '#A8B5CA' }}>/{totalSkills} rated</span>
          </div>
        </div>
        {/* Progress bar */}
        <div style={{ marginTop: '1rem', background: '#263B5B', borderRadius: '4px', height: '6px' }}>
          <div style={{ height: '6px', borderRadius: '4px', background: '#4169F5', width: `${(ratedCount / totalSkills) * 100}%`, transition: 'width 0.4s' }} />
        </div>
      </div>

      {/* Category tabs */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        {categories.map((cat) => {
          const catSkills = SKILLS_BY_CATEGORY[cat];
          const catRated = catSkills.filter((s) => ratings[s] !== undefined).length;
          const isComplete = catRated === catSkills.length;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              style={{
                padding: '0.4rem 0.9rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontWeight: 600,
                background: activeCategory === cat ? '#4169F5' : '#142440',
                color: activeCategory === cat ? '#F8FAFC' : '#A8B5CA',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                transition: 'all 0.15s',
              }}
            >
              {isComplete && <CheckCircle size={12} style={{ color: activeCategory === cat ? '#F8FAFC' : '#22c55e' }} />}
              {cat}
              <span style={{ fontSize: '0.7rem', opacity: 0.75 }}>({catRated}/{catSkills.length})</span>
            </button>
          );
        })}
      </div>

      {/* Skills in active category */}
      <motion.div
        key={activeCategory}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.5rem' }}
      >
        <h3 style={{ fontWeight: 600, color: '#F8FAFC', marginBottom: '1.25rem', fontSize: '1rem' }}>{activeCategory}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {SKILLS_BY_CATEGORY[activeCategory].map((skill) => {
            const current = ratings[skill];
            return (
              <div key={skill}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 500, color: '#F8FAFC', fontSize: '0.9rem' }}>{skill}</span>
                  {current !== undefined && (
                    <span style={{ fontSize: '0.78rem', color: '#A8B5CA' }}>
                      {RATING_LABELS[current]}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setRating(skill, rating)}
                      style={{
                        flex: 1,
                        padding: '0.45rem 0',
                        borderRadius: '6px',
                        border: current === rating ? 'none' : '1px solid #263B5B',
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        background: current === rating ? '#4169F5' : 'transparent',
                        color: current === rating ? '#F8FAFC' : current !== undefined && rating <= current ? '#7155E8' : '#A8B5CA',
                        transition: 'all 0.15s',
                      }}
                    >
                      {rating}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.3rem' }}>
                  <span style={{ fontSize: '0.68rem', color: '#A8B5CA' }}>Beginner</span>
                  <span style={{ fontSize: '0.68rem', color: '#A8B5CA' }}>Expert</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigate to next category */}
        {activeCategory !== categories[categories.length - 1] && (
          <button
            onClick={() => setActiveCategory(categories[categories.indexOf(activeCategory) + 1])}
            style={{ marginTop: '1.25rem', background: 'transparent', border: '1px solid #263B5B', color: '#A8B5CA', borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}
          >
            Next: {categories[categories.indexOf(activeCategory) + 1]}
            <ChevronRight size={14} />
          </button>
        )}
      </motion.div>

      {error && <p style={{ color: '#f43f5e', fontSize: '0.875rem' }}>{error}</p>}

      {/* Actions */}
      {!saved ? (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={handleSubmit}
            disabled={submitting || ratedCount === 0}
            style={{ background: '#4169F5', color: '#F8FAFC', border: 'none', borderRadius: '8px', padding: '0.6rem 1.5rem', fontWeight: 600, cursor: submitting || ratedCount === 0 ? 'not-allowed' : 'pointer', opacity: submitting || ratedCount === 0 ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}
          >
            {submitting ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle size={15} />}
            Save Assessment ({ratedCount} skills)
          </button>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ background: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle size={18} style={{ color: '#22c55e' }} />
            <span style={{ color: '#22c55e', fontWeight: 600 }}>Assessment saved — {ratedCount} skills rated</span>
          </div>
          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            style={{ background: '#7155E8', color: '#F8FAFC', border: 'none', borderRadius: '8px', padding: '0.6rem 1.25rem', fontWeight: 600, cursor: analyzing ? 'not-allowed' : 'pointer', opacity: analyzing ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}
          >
            {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
            {analyzing ? 'Analyzing...' : 'Run Twin Analysis'}
          </button>
        </motion.div>
      )}
    </div>
  );
}
