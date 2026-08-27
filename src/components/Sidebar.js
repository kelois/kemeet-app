import React from 'react';
import { Mic, CalendarDays, CheckSquare, Settings, Sparkles, BookOpen, MessageSquare } from 'lucide-react';

export default function Sidebar({ currentTab, setCurrentTab }) {
  const tabs = [
    { name: 'Studio', icon: <Mic size={20} /> },
    { name: 'History', icon: <BookOpen size={20} /> },
    { name: 'Schedule', icon: <CalendarDays size={20} /> },
    { name: 'Tasks', icon: <CheckSquare size={20} /> },
    { name: 'Groups', icon: <MessageSquare size={20} /> } 
  ];
  
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <Sparkles size={28} color="#4a154b" /> KeMeet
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
            }}
          >
            {tab.icon} {tab.name}
          </a>
        ))}
      </nav>
      
      {/* Settings at the bottom */}
      <div style={{ marginTop: 'auto' }}>
        <a 
          href="#profile" 
          className={`sidebar-link ${currentTab === 'Profile' ? 'active' : ''}`} 
          onClick={(e) => { e.preventDefault(); setCurrentTab('Profile'); }}
        >
          <Settings size={20} /> Settings
        </a>
      </div>
    </div>
  );
}