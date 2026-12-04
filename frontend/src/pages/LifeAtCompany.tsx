import Navbar from '../components/Navbar';
import { motion } from 'framer-motion';

const sections = [
  {
    title: 'Culture',
    icon: '🤝',
    description:
      'We foster a culture of curiosity, inclusion, and continuous improvement. Every team member is empowered to share ideas, challenge assumptions, and shape the direction of our work.',
    highlights: ['Open feedback culture', 'Diversity & inclusion initiatives', 'Monthly team events'],
  },
  {
    title: 'Learning & Growth',
    icon: '📈',
    description:
      'Growth is built into everything we do. From structured learning paths to mentorship programmes and conference budgets, we invest in every individual\'s development.',
    highlights: ['Personal learning budget', 'Internal mentorship programme', 'Conference & course support'],
  },
  {
    title: 'Work Environment',
    icon: '🏢',
    description:
      'We offer a modern, flexible workspace designed for deep work and collaboration. Whether remote, hybrid, or on-site, we ensure the tools and environment help you do your best work.',
    highlights: ['Flexible working hours', 'Remote & hybrid options', 'Modern collaborative spaces'],
  },
];

export default function LifeAtCompany() {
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
            background: 'radial-gradient(ellipse at center, rgba(54,95,232,0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{ position: 'relative', zIndex: 1, maxWidth: 720, margin: '0 auto' }}
        >
          <div
            style={{
              display: 'inline-block',
              background: 'rgba(54,95,232,0.15)',
              border: '1px solid rgba(54,95,232,0.4)',
              borderRadius: 24,
              padding: '6px 20px',
              fontSize: 13,
              fontWeight: 600,
              color: '#93B4FF',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 24,
            }}
          >
            Our Culture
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
            Life at Readiness Lab
          </h1>
          <p
            style={{
              fontSize: '1.125rem',
              color: 'rgba(255,255,255,0.65)',
              lineHeight: 1.7,
              maxWidth: 580,
              margin: '0 auto',
            }}
          >
            A place where talented people come together to build something meaningful — an intelligent platform
            that transforms how organisations develop their people.
          </p>
        </motion.div>
      </section>

      {/* Photo */}
      <section style={{ background: '#0B1733', paddingBottom: 60 }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}
        >
          <img
            src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900&q=80"
            alt="Team collaborating"
            style={{
              width: '100%',
              height: 420,
              objectFit: 'cover',
              borderRadius: 20,
              display: 'block',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          />
        </motion.div>
      </section>

      {/* Cards */}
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
              What makes us different
            </h2>
            <p style={{ color: '#64748B', fontSize: '1.0625rem', maxWidth: 520, margin: '0 auto', lineHeight: 1.65 }}>
              Three pillars that define what it means to work here every day.
            </p>
          </motion.div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 28,
            }}
          >
            {sections.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 + i * 0.12 }}
                style={{
                  background: '#ffffff',
                  borderRadius: 16,
                  padding: 36,
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 2px 16px rgba(23,32,51,0.06)',
                }}
              >
                <div style={{ fontSize: 36, marginBottom: 16 }}>{s.icon}</div>
                <h3
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: '#172033',
                    marginBottom: 12,
                  }}
                >
                  {s.title}
                </h3>
                <p
                  style={{
                    color: '#64748B',
                    lineHeight: 1.7,
                    fontSize: '0.9375rem',
                    marginBottom: 20,
                  }}
                >
                  {s.description}
                </p>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {s.highlights.map((h) => (
                    <li
                      key={h}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: '0.875rem',
                        color: '#172033',
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: '#365FE8',
                          flexShrink: 0,
                        }}
                      />
                      {h}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        style={{
          background: '#0B1733',
          padding: '80px 24px',
          textAlign: 'center',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          style={{ maxWidth: 600, margin: '0 auto' }}
        >
          <h2 style={{ fontSize: '2rem', fontWeight: 700, color: '#ffffff', marginBottom: 16 }}>
            Ready to join us?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: 32, lineHeight: 1.65 }}>
            Explore open roles and become part of a team shaping the future of workforce readiness.
          </p>
          <a
            href="/careers"
            style={{
              display: 'inline-block',
              background: '#365FE8',
              color: '#ffffff',
              padding: '14px 36px',
              borderRadius: 10,
              fontWeight: 600,
              fontSize: '0.9375rem',
              textDecoration: 'none',
              transition: 'background 150ms',
            }}
          >
            View Open Roles
          </a>
        </motion.div>
      </section>
    </div>
  );
}
