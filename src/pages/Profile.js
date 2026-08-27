// src/pages/Profile.js
import React, { useState, useEffect } from 'react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { Mail, LogOut, Settings, ShieldCheck, Globe2 } from 'lucide-react';

export default function Profile({ currentUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [defaultLanguage, setDefaultLanguage] = useState('auto');
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    setDefaultLanguage(localStorage.getItem('kemeet_language') || 'auto');
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem('kemeet_language', defaultLanguage);
    setSaveStatus('✅ Settings saved!');
    setTimeout(() => setSaveStatus(''), 3000);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      if (isRegistering) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
      setEmail(''); setPassword('');
    } catch (error) { alert(error.message); }
  };

  if (currentUser) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Profile Card */}
        <div className="glass-panel" style={{ padding: '40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <img 
              src={currentUser.photoURL || `https://ui-avatars.com/api/?name=${currentUser.email}&background=e2d1f9&color=4a154b`} 
              alt="Avatar" 
              style={{ width: '90px', height: '90px', borderRadius: '50%', border: '4px solid #fff', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} 
            />
            <div>
              <h1 style={{ margin: '0 0 8px 0', fontSize: '2rem', color: '#1e293b', fontWeight: '800' }}>
                {currentUser.displayName || 'KeMeet User'}
              </h1>
              <p style={{ margin: 0, color: '#64748b', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={18} /> {currentUser.email}
              </p>
            </div>
          </div>
          <button onClick={() => signOut(auth)} className="btn-primary" style={{ background: '#fff1f2', color: '#e11d48', border: '1px solid #fecdd3', boxShadow: 'none' }}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>

        {/* Settings Card */}
        <div className="glass-panel" style={{ padding: '40px' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.5rem', color: '#1e293b', margin: '0 0 24px 0' }}>
            <Settings size={24} color="#6b46c1" /> Application Settings
          </h2>
          
          <div style={{ background: '#f8fafc', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600', color: '#475569', marginBottom: '12px', fontSize: '1.1rem' }}>
              <Globe2 size={20} /> Default Transcription Language
            </label>
            <select
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value)}
              style={{ width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '1rem', outline: 'none', cursor: 'pointer', background: '#fff' }}
            >
              <option value="auto">🌍 Auto-Detect</option>
              <option value="en">🇬🇧 English</option>
              <option value="ms">🇲🇾 Malay</option>
              <option value="zh">🇨🇳 Mandarin (Chinese)</option>
            </select>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginTop: '12px' }}>This language will be pre-selected in the Studio.</p>
          </div>

          <div style={{ marginTop: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={handleSaveSettings} className="btn-primary" style={{ padding: '12px 32px' }}>
              Save Preferences
            </button>
            {saveStatus && <span style={{ color: '#16a34a', fontWeight: '600' }}>{saveStatus}</span>}
          </div>
        </div>

      </div>
    );
  }

  // LOGGED OUT VIEW
  return (
    <div style={{ maxWidth: '450px', margin: '40px auto' }}>
      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ background: '#f3e8ff', width: '64px', height: '64px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px auto' }}>
          <ShieldCheck size={32} color="#6b46c1" />
        </div>
        <h2 style={{ fontSize: '2rem', color: '#1e293b', margin: '0 0 8px 0', fontWeight: '800' }}>
          {isRegistering ? 'Create Account' : 'Welcome Back'}
        </h2>
        <p style={{ color: '#64748b', marginBottom: '32px' }}>Sign in to access your KeMeet workspace.</p>
        
        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} required style={{ padding: '14px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '1rem', background: '#f8fafc', outline: 'none' }} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required style={{ padding: '14px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '1rem', background: '#f8fafc', outline: 'none' }} />
          <button className="btn-primary" type="submit" style={{ padding: '14px', marginTop: '8px' }}>
            {isRegistering ? 'Sign Up' : 'Sign In'}
          </button>
        </form>

        <div style={{ margin: '32px 0', display: 'flex', alignItems: 'center', gap: '16px', color: '#cbd5e1' }}>
          <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
          <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>OR</span>
          <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
        </div>

        <button onClick={async () => { await signInWithPopup(auth, googleProvider); }} style={{ width: '100%', background: '#ffffff', color: '#1e293b', border: '1px solid #cbd5e1', padding: '14px', borderRadius: '12px', fontWeight: '600', fontSize: '1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <Globe2 size={20} color="#ea4335" /> Continue with Google
        </button>

        <p style={{ marginTop: '32px', color: '#64748b', fontSize: '0.95rem' }}>
          {isRegistering ? 'Already have an account? ' : "Don't have an account? "}
          <span onClick={() => setIsRegistering(!isRegistering)} style={{ color: '#4a154b', fontWeight: '700', cursor: 'pointer' }}>
            {isRegistering ? 'Log In' : 'Sign Up'}
          </span>
        </p>
      </div>
    </div>
  );
}