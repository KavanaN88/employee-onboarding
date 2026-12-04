import Navbar from '../components/Navbar';
import { motion } from 'framer-motion';

const resources = [
  {
    title: 'Documentation',
    description: 'Comprehensive guides and API references to help you navigate every feature of the platform.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#365FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14,2 14,8 20,8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10,9 9,9 8,9" />
      </svg>
    ),
  },
  {
    title: 'Learning Paths',
    description: 'Structured programmes that guide you from onboarding through advanced skill development at your own pace.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#365FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12,6 12,12 16,14" />
      </svg>
    ),
  },
  {
    title: 'Assessment Guides',
    description: 'Step-by-step walkthroughs for every assessment type, with tips to demonstrate your skills effectively.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#365FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9,11 12,14 22,4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    title: 'Career Development',
    description: 'Tools, templates, and frameworks to plan your next move and track progress toward your career goals.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#365FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="20" x2="12" y2="10" />
        <line x1="18" y1="20" x2="18" y2="4" />
        <line x1="6" y1="20" x2="6" y2="16" />
      </svg>
    ),
  },
  {
    title: 'HR Handbook',
    description: 'Policies, processes, and best-practice guidance for HR teams managing the full employee lifecycle.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#365FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    title: 'Technical Skills',
    description: 'Curated technical content covering software engineering, data, and systems aligned to real role requirements.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#365FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16,18 22,12 16,6" />
        <polyline points="8,6 2,12 8,18" />
      </svg>
    ),
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
};

export default function Resources() {
  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FC', fontFamily: 'inherit' }}>
      <Navbar />

      {/* Hero */}
      <section
        style={{
          background: '#0B1733',
          padding: '100px 24px 80px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse at 60% 40%, rgba(105,80,232,0.18) 0%, transparent 65%)',
            pointerEvents: 'none',
          }}
        />
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{ position: 'relative', zIndex: 1, maxWidth: 700, margin: '0 auto' }}
        >
          <div
            style={{
              display: 'inline-block',
              background: 'rgba(105,80,232,0.15)',
              border: '1px solid rgba(105,80,232,0.4)',
              borderRadius: 24,
              padding: '6px 20px',
              fontSize: 13,
              fontWeight: 600,
              color: '#C4B5FD',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 24,
            }}
          >
            Knowledge Base
          </div>
          <h1
            style={{
              fontSize: 'clamp(2.2rem, 5vw, 3.5rem)',
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              marginBottom: 20,
            }}
          >
            Resources &amp; Learning
          </h1>
          <p
            style={{
              fontSize: '1.125rem',
              color: 'rgba(255,255,255,0.65)',
              lineHeight: 1.7,
              maxWidth: 540,
              margin: '0 auto',
            }}
          >
            Everything you need to get the most from Readiness Lab — from first login to advanced capability building.
          </p>
        </motion.div>
      </section>

      {/* Cards grid */}
      <section style={{ padding: '80px 24px', background: '#F5F7FC' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            style={{ textAlign: 'center', marginBottom: 56 }}
          >
            <h2
              style={{
                fontSize: 'clamp(1.6rem, 3vw, 2.25rem)',
                fontWeight: 700,
                color: '#172033',
                marginBottom: 12,
              }}
            >
              Browse by category
            </h2>
            <p style={{ color: '#64748B', fontSize: '1.0625rem', maxWidth: 480, margin: '0 auto', lineHeight: 1.65 }}>
              Select a resource area to explore guides, templates, and learning content.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: 28,
            }}
          >
            {resources.map((r) => (
              <motion.div
                key={r.title}
                variants={cardVariants}
                style={{
                  background: '#ffffff',
                  borderRadius: 16,
                  padding: 32,
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 2px 16px rgba(23,32,51,0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 14,
                    background: 'rgba(54,95,232,0.08)',
                    border: '1px solid rgba(54,95,232,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {r.icon}
                </div>
                <div>
                  <h3
                    style={{
                      fontSize: '1.0625rem',
                      fontWeight: 700,
                      color: '#172033',
                      marginBottom: 8,
                    }}
                  >
                    {r.title}
                  </h3>
                  <p style={{ color: '#64748B', fontSize: '0.9rem', lineHeight: 1.65 }}>
                    {r.description}
                  </p>
                </div>
                <div style={{ marginTop: 'auto' }}>
                  <a
                    href="#"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      color: '#365FE8',
                      fontWeight: 600,
                      fontSize: '0.875rem',
                      textDecoration: 'none',
                      padding: '8px 18px',
                      border: '1px solid rgba(54,95,232,0.3)',
                      borderRadius: 8,
                      background: 'rgba(54,95,232,0.05)',
                      transition: 'background 150ms, border-color 150ms',
                    }}
                  >
                    Explore
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12,5 19,12 12,19" />
                    </svg>
                  </a>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Bottom banner */}
      <section style={{ background: '#0B1733', padding: '72px 24px', textAlign: 'center' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          style={{ maxWidth: 580, margin: '0 auto' }}
        >
          <h2 style={{ fontSize: '1.875rem', fontWeight: 700, color: '#ffffff', marginBottom: 14 }}>
            Can't find what you need?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.65, marginBottom: 32 }}>
            Our support team is here to help. Reach out and we'll point you in the right direction.
          </p>
          <a
            href="/contact"
            style={{
              display: 'inline-block',
              background: '#365FE8',
              color: '#ffffff',
              padding: '13px 32px',
              borderRadius: 10,
              fontWeight: 600,
              fontSize: '0.9375rem',
              textDecoration: 'none',
            }}
          >
            Contact Support
          </a>
        </motion.div>
      </section>
    </div>
  );
}
