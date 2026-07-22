import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { Zap, AlertCircle } from 'lucide-react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    
    if (!isLogin && password !== confirmPassword) {
      return setError('Passwords do not match');
    }

    setLoading(true);
    try {
      if (isLogin) {
        await signIn(email, password);
        navigate('/dashboard');
      } else {
        await signUp(email, password, fullName);
        // After signup, might need to wait for email confirmation or just sign in
        setError('Account created! Please check your email to verify (or sign in if auto-confirmed).');
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      {/* Left side: Illustration */}
      <div 
        style={{ 
          flex: 1, 
          display: 'none', 
          '@media (minWidth: 1024px)': { display: 'flex' },
          backgroundColor: '#0a0c10',
          position: 'relative',
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          padding: '4rem'
        }}
        className="login-left"
      >
        {/* CSS Art / Geometric Transformer Representation */}
        <div style={{ position: 'relative', width: '300px', height: '300px', marginBottom: '3rem' }}>
          <div style={{ position: 'absolute', inset: 0, border: '2px solid var(--color-primary)', borderRadius: '20px', transform: 'rotate(45deg)', opacity: 0.2 }}></div>
          <div style={{ position: 'absolute', inset: '20px', border: '2px solid var(--color-success)', borderRadius: '20px', transform: 'rotate(30deg)', opacity: 0.3 }}></div>
          <div style={{ position: 'absolute', inset: '40px', background: 'linear-gradient(135deg, var(--color-primary) 0%, rgba(108, 99, 255, 0.2) 100%)', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 60px rgba(108, 99, 255, 0.4)' }}>
            <Zap size={80} color="#fff" />
          </div>
          {/* Decorative nodes */}
          <div style={{ position: 'absolute', top: 0, left: '50%', width: '12px', height: '12px', background: 'var(--color-warning)', borderRadius: '50%', transform: 'translate(-50%, -50%)', boxShadow: '0 0 20px var(--color-warning)' }}></div>
          <div style={{ position: 'absolute', bottom: 0, left: '50%', width: '12px', height: '12px', background: 'var(--color-success)', borderRadius: '50%', transform: 'translate(-50%, 50%)', boxShadow: '0 0 20px var(--color-success)' }}></div>
        </div>
        
        <h2 style={{ fontSize: '2.5rem', fontWeight: 700, color: '#fff', textAlign: 'center', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
          TransformaERP
        </h2>
        <p style={{ fontSize: '1.25rem', color: 'var(--color-text-secondary)', textAlign: 'center', maxWidth: '400px' }}>
          Next-generation Manufacturing Intelligence Platform for transformer production.
        </p>
      </div>

      {/* Right side: Form */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div className="glass" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem', borderRadius: 'var(--radius-xl)' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }} className="mobile-only-logo">
               <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 <Zap size={24} color="#fff" />
               </div>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 600, color: '#fff', marginBottom: '0.5rem' }}>
              {isLogin ? 'Welcome back' : 'Create an account'}
            </h1>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              {isLogin ? 'Enter your credentials to access your workspace' : 'Sign up to start managing your production'}
            </p>
          </div>

          <div style={{ display: 'flex', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-md)', padding: '0.25rem', marginBottom: '2rem' }}>
            <button 
              style={{ flex: 1, padding: '0.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: isLogin ? 'var(--color-surface)' : 'transparent', color: isLogin ? '#fff' : 'var(--color-text-secondary)', fontWeight: 500, transition: 'all 0.2s' }}
              onClick={() => { setIsLogin(true); setError(null); }}
              type="button"
            >
              Sign In
            </button>
            <button 
              style={{ flex: 1, padding: '0.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: !isLogin ? 'var(--color-surface)' : 'transparent', color: !isLogin ? '#fff' : 'var(--color-text-secondary)', fontWeight: 500, transition: 'all 0.2s' }}
              onClick={() => { setIsLogin(false); setError(null); }}
              type="button"
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div style={{ backgroundColor: 'rgba(255, 107, 107, 0.1)', border: '1px solid rgba(255, 107, 107, 0.2)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem', color: 'var(--color-danger)' }}>
              <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.875rem' }}>{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <div className="form-group">
                <label className="label">Full Name</label>
                <input 
                  type="text" 
                  className="input" 
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}
            
            <div className="form-group">
              <label className="label">Email Address</label>
              <input 
                type="email" 
                className="input" 
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label" style={{ marginBottom: 0 }}>Password</label>
                {isLogin && <a href="#" style={{ fontSize: '0.75rem', color: 'var(--color-primary)' }}>Forgot password?</a>}
              </div>
              <input 
                type="password" 
                className="input" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ marginTop: '0.5rem' }}
              />
            </div>

            {!isLogin && (
              <div className="form-group">
                <label className="label">Confirm Password</label>
                <input 
                  type="password" 
                  className="input" 
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', marginTop: '1rem', padding: '0.75rem', fontSize: '1rem' }}
              disabled={loading}
            >
              {loading ? (
                <div style={{ width: '20px', height: '20px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              ) : (
                isLogin ? 'Sign In' : 'Create Account'
              )}
            </button>
          </form>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { to { transform: rotate(360deg); } }
        .mobile-only-logo { display: none; }
        @media (max-width: 1023px) {
          .login-left { display: none !important; }
          .mobile-only-logo { display: flex !important; }
        }
      `}} />
    </div>
  );
}
