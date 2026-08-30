import React from 'react';
import { Mic, CalendarDays, CheckSquare, Settings, Sparkles, BookOpen, MessageSquare, X } from 'lucide-react';

export default function Sidebar({ currentTab, setCurrentTab, isOpen, setIsOpen }) {
  const tabs = [
    { name: 'Studio', icon: <Mic size={20} /> },
    { name: 'History', icon: <BookOpen size={20} /> },
    { name: 'Schedule', icon: <CalendarDays size={20} /> },
    { name: 'Tasks', icon: <CheckSquare size={20} /> },
    { name: 'Groups', icon: <MessageSquare size={20} /> } 
  ];
  
  return (
    <>
      {/* ⭐ Mobile Overlay: Clicks close the menu */}
      <div className={`sidebar-overlay ${isOpen ? 'show' : ''}`} onClick={() => setIsOpen(false)}></div>
      
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <Sparkles size={28} color="#4a154b" /> 
          <span style={{ flex: 1 }}>KeMeet</span>
          {/* ⭐ Mobile Close Button */}
          <button className="mobile-close-btn" onClick={() => setIsOpen(false)}>
            <X size={24} />
          </button>
        </div>
        
        <nav>
          {tabs.map(tab => (
            <a 
              key={tab.name}
              href={`#${tab.name.toLowerCase()}`} 
              className={`sidebar-link ${currentTab === tab.name ? 'active' : ''}`} 
              onClick={(e) => {
                e.preventDefault(); 
                setCurrentTab(tab.name);
                setIsOpen(false); // Auto-close on mobile after clicking
              }}
            >
              {tab.icon} {tab.name}
            </a>
          ))}
        </nav>
        
        <div style={{ marginTop: 'auto' }}>
          <a 
            href="#profile" 
            className={`sidebar-link ${currentTab === 'Profile' ? 'active' : ''}`} 
            onClick={(e) => { 
              e.preventDefault(); 
              setCurrentTab('Profile'); 
              setIsOpen(false); 
            }}
          >
            <Settings size={20} /> Settings
          </a>
        </div>
      </div>
    </>
  );
}