// src/components/Navbar.js
import React from 'react';
import { getAuth, signOut } from 'firebase/auth';
import { LogOut, UserCircle, Menu } from 'lucide-react';

const Navbar = ({ currentTab, setCurrentTab, currentUser, onMenuClick }) => {
  const auth = getAuth();

  const handleSignOut = () => {
    signOut(auth);
    setCurrentTab('Studio');
  };

  const displayName = currentUser ? (currentUser.displayName || currentUser.email?.split('@')[0] || 'User') : 'Guest';

  return (
    <div className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* ⭐ Mobile Hamburger Menu Button */}
        <button className="mobile-menu-btn" onClick={onMenuClick}>
          <Menu size={24} />
        </button>
        <h2 style={{ margin: 0, color: '#1a202c', fontSize: '1.25rem', fontWeight: '700' }}>
          {currentTab === 'Studio' ? 'Meeting Studio' : currentTab}
        </h2>
      </div>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {currentUser ? (
          <>
            <div style={{ textAlign: 'right', display: 'none', '@media (minWidth: 640px)': { display: 'block' } }}>
              <p style={{ margin: 0, fontWeight: '600', fontSize: '0.9rem', color: '#1a202c' }}>
                {displayName}
              </p>
            </div>
            
            <img 
              src={currentUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=e2d1f9&color=4a154b`} 
              alt="Profile" 
              onClick={() => setCurrentTab('Profile')}
              style={{ width: '40px', height: '40px', borderRadius: '50%', cursor: 'pointer', border: '2px solid #fff', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
            />
            
            <button 
              onClick={handleSignOut}
              title="Log Out"
              style={{ background: 'none', border: 'none', color: '#718096', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0.5rem', borderRadius: '0.5rem', transition: 'all 0.2s' }}
              onMouseOver={(e) => e.currentTarget.style.background = '#f1f5f9'}
              onMouseOut={(e) => e.currentTarget.style.background = 'none'}
            >
              <LogOut size={18} />
            </button>
          </>
        ) : (
          <button 
            onClick={() => setCurrentTab('Profile')}
            className="btn-primary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
          >
            <UserCircle size={18} /> Sign In
          </button>
        )}
      </div>
    </div>
  );
};

export default Navbar;