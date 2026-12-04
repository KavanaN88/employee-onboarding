import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../api';
import Navbar from '../components/Navbar';

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setErr('All fields are required.');
      return;
    }
    if (password.length < 8) {
      setErr('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErr('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await api<{ message: string; activation_token: string }>('/auth/register', {
        body: { name: name.trim(), email: email.trim(), password, role: 'employee' },
      });
      setSuccess(true);
    } catch (x: unknown) {
      const msg = x instanceof Error ? x.message : 'Registration failed.';
      setErr(
        msg.toLowerCase().includes('already') || msg.includes('409')
          ? 'This email is already registered.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  }

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: 10,
    border: '1px solid rgba(38,56,75,0.6)',
    background: 'rgba(255,255,255,0.05)',
    color: '#F4F7FB',
    fontSize: '0.9375rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.75rem',
    color: '#9BAABD',
    marginBottom: 6,
  };

  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(ellipse at center, rgba(50,220,235,0.05) 0%, transparent 70%), #080E1B' }}>
      <Navbar />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'rgba(17,30,48,0.85)',
          border: '1px solid #26384B',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: 16,
          padding: '2.5rem',
          boxShadow: '0 8px 48px rgba(0,0,0,0.6)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <svg width="52" height="52" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginBottom: 16 }}>
            <polygon points="40,4 74,22 74,58 40,76 6,58 6,22" stroke="#32DCEB" strokeWidth="2" fill="rgba(50,220,235,0.08)" />
            <polygon points="40,14 66,28 66,52 40,66 14,52 14,28" stroke="rgba(50,220,235,0.3)" strokeWidth="1" fill="none" />
            <circle cx="40" cy="40" r="10" fill="rgba(50,220,235,0.2)" stroke="#32DCEB" strokeWidth="1.5" />
            <circle cx="40" cy="40" r="4" fill="#32DCEB" />
          </svg>
          <div style={{ fontSize: '1.375rem', fontWeight: 700, color: '#F4F7FB', marginBottom: 4 }}>
            Create an account
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#9BAABD' }}>
            Already have one?{' '}
            <button
              type="button"
              onClick={() => navigate('/login')}
              style={{ background: 'none', border: 'none', color: '#32DCEB', cursor: 'pointer', fontSize: 'inherit', padding: 0, fontWeight: 500 }}
            >
              Sign in
            </button>
          </div>
        </div>

        {success ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            style={{
              background: 'rgba(50,213,131,0.1)',
              border: '1px solid rgba(50,213,131,0.3)',
              borderRadius: 12,
              padding: '20px 24px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 12 }}>?</div>
            <p style={{ color: '#32D583', fontSize: '0.9375rem', lineHeight: 1.65 }}>
              Registration successful! Please check your email to activate your account.
            </p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>Full Name</label>
              <input type="text" placeholder="Jane Smith" value={name} onChange={(e) => setName(e.target.value)} required style={fieldStyle} />
            </div>
            <div>
              <label style={labelStyle}>Email</label>
              <input type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required style={fieldStyle} />
            </div>
            <div>
              <label style={labelStyle}>Password</label>
              <input type="password" placeholder="Min. 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required style={fieldStyle} />
            </div>
            <div>
              <label style={labelStyle}>Confirm Password</label>
              <input type="password" placeholder="Repeat your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required style={fieldStyle} />
            </div>
            {err && <p style={{ fontSize: '0.8rem', color: '#F06472' }} role="alert">{err}</p>}
            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#365FE8',
                color: '#ffffff',
                border: 'none',
                borderRadius: 10,
                padding: '13px 24px',
                fontSize: '0.9375rem',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                width: '100%',
                marginTop: '0.25rem',
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? 'Registering�' : 'Register'}
            </button>
          </form>
        )}
      </motion.div>
      </div>
    </div>
  );
}
