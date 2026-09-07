// src/pages/Groups.js
import React, { useState, useEffect } from 'react';
import { Users, Plus, Send, Copy, Calendar, Video, Sparkles, FileText, CheckCircle2, Menu, ChevronLeft } from 'lucide-react';

const initialFor = (value, fallback = 'U') => value?.trim()?.charAt(0)?.toUpperCase() || fallback;
const displayMessageTime = (message) => {
  const timestamp = message.createdAt?.toMillis?.() ?? message.clientCreatedAt;
  if (!timestamp) return message.time || '';
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};
function MemberAvatar({ memberId, profile, currentUser }) {
  const ownProfile = memberId === currentUser?.uid ? currentUser : null;
  const photoURL = profile?.photoURL || ownProfile?.photoURL;
  const label = profile?.displayName || ownProfile?.displayName || profile?.email || ownProfile?.email || '';
  const [imageFailed, setImageFailed] = useState(false);
  if (photoURL && !imageFailed) return <img src={photoURL} alt="Member avatar" onError={() => setImageFailed(true)} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />;
  return <div aria-label="Member avatar" style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e2d1f9', color: '#4a154b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700' }}>{initialFor(label)}</div>;
}

export default function Groups({ groups, chats, sharedGroupMeetings, memberProfiles, personalMeetings, setPersonalMeetings, currentUser, onCreateGroup, onJoinGroup, onSendMessage }) {
  const userName = currentUser ? (currentUser.displayName || currentUser.email.split('@')[0]) : 'Guest';
  // App already receives only groups whose members array contains the current UID.
  const userGroups = groups || [];

  const [activeGroupId, setActiveGroupId] = useState(null);
  const [message, setMessage] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('Chat'); 
  
  // State to control if the Group List sidebar is visible
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Auto-open sidebar if no group is selected (so the user isn't stuck!)
  useEffect(() => {
    if (!activeGroupId) setIsSidebarOpen(true);
  }, [activeGroupId]);

  useEffect(() => {
    const validGroups = groups || [];
    if (!validGroups.some(g => g.id === activeGroupId)) {
      setActiveGroupId(validGroups.length > 0 ? validGroups[0].id : null);
    }
  }, [userName, groups, activeGroupId]); 

  const activeGroup = groups.find(g => g.id === activeGroupId);
  const activeChat = chats[activeGroupId] || [];
  
  const normalChats = activeChat.filter(msg => msg.type !== 'shared_insight');
  const groupInsights = activeChat.filter(msg => msg.type === 'shared_insight');
  const groupMeetings = sharedGroupMeetings[activeGroupId] || [];

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || !activeGroup) return;
    try { await onSendMessage(activeGroupId, message); setMessage(''); }
    catch (error) { console.error('Group message failed:', error); alert('Unable to send message. Please try again.'); }
  };

  const handleCreateGroup = async () => {
    const name = prompt("Enter new group name:");
    if (!name) return;
    try { setActiveGroupId(await onCreateGroup(name)); }
    catch (error) { console.error('Create group failed:', error); alert('Unable to create group. Please try again.'); }
  };

  const handleJoinGroup = async () => {
    const code = prompt("Enter group invite code (e.g., ALP-2026):");
    if (!code) return;
    try { setActiveGroupId(await onJoinGroup(code)); alert("Successfully joined the group!"); }
    catch (error) { console.error('Join group failed:', error); alert('Invalid invite code or unable to join this group.'); }
  };

  const handleAddToMySchedule = (meeting) => {
    if (personalMeetings.some(m => m.id === meeting.id)) {
      alert("This meeting is already in your schedule!");
      return;
    }
    setPersonalMeetings(prev => [...prev, meeting]);
    alert("✅ Added to your personal schedule!");
  };

  return (
    <div className="groups-container">
      
      {/* DYNAMIC CSS FOR RESPONSIVE LAYOUT */}
      <style>
        {`
          /* Main Layout Dynamism */
          .groups-container { display: flex; flex-direction: column; height: 85vh; gap: 20px; font-family: "Inter", sans-serif; max-width: 1400px; margin: 0 auto; padding: 0 20px; }
          @media (min-width: 1024px) { .groups-container { flex-direction: row; gap: 24px; } }

          /* Sidebar Dynamism */
          .groups-sidebar { 
            background: rgba(255,255,255,0.4); backdrop-filter: blur(20px); border-radius: 24px; 
            border: 1px solid rgba(255,255,255,0.6); display: flex; flex-direction: column; 
            transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); overflow: hidden;
          }
          /* Desktop Sidebar Rules */
          @media (min-width: 1024px) {
            .groups-sidebar.open { width: 280px; padding: 24px; opacity: 1; margin-right: 0; }
            .groups-sidebar.closed { width: 0px; padding: 0px; opacity: 0; border: none; margin-right: -24px; }
          }
          /* Mobile/Tablet Sidebar Rules */
          @media (max-width: 1023px) {
            .groups-sidebar.open { max-height: 400px; padding: 20px; opacity: 1; margin-bottom: 0; }
            .groups-sidebar.closed { max-height: 0px; padding: 0px; opacity: 0; border: none; margin-bottom: -20px; }
          }

          /* Fluid Button Wrapper */
          .fluid-btn-wrapper { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
          .fluid-btn-wrapper button { flex: 1 1 120px; white-space: nowrap; }

          /* Scrollable Subtabs */
          .subtabs-container { display: flex; overflow-x: auto; gap: 4px; padding-bottom: 4px; scrollbar-width: none; }
          .subtabs-container::-webkit-scrollbar { display: none; }
          
          /* Other Elements */
          .group-sidebar-item { padding: 12px 16px; border-radius: 12px; cursor: pointer; display: flex; align-items: center; gap: 12px; font-weight: 600; color: #475569; transition: all 0.2s; white-space: nowrap; }
          .group-sidebar-item:hover { background: rgba(255,255,255,0.6); }
          .group-sidebar-item.active { background: #ffffff; color: #4a154b; box-shadow: 0 4px 12px rgba(0,0,0,0.03); border: 1px solid #e2d1f9; }
          .chat-input-wrapper { display: flex; flex-wrap: wrap; gap: 12px; background: #ffffff; padding: 12px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.02); }
          .subtab-btn { padding: 8px 16px; font-weight: 600; cursor: pointer; border: none; background: transparent; color: #64748b; border-bottom: 2px solid transparent; transition: all 0.2s; white-space: nowrap; }
          .subtab-btn.active { color: #4a154b; border-bottom: 2px solid #4a154b; }
        `}
      </style>

      {/* DYNAMIC LEFT SIDEBAR */}
      <div className={`groups-sidebar ${isSidebarOpen ? 'open' : 'closed'}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.25rem', color: '#1e293b', margin: 0, fontWeight: '800', whiteSpace: 'nowrap' }}>My Teams</h2>
          {/* Close button inside sidebar for mobile */}
          <button onClick={() => setIsSidebarOpen(false)} style={{ background: 'rgba(0,0,0,0.05)', border: 'none', borderRadius: '50%', padding: '4px', cursor: 'pointer', color: '#64748b', display: window.innerWidth < 1024 ? 'block' : 'none' }}><ChevronLeft size={20}/></button>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          {userGroups.length === 0 ? (
             <p style={{ color: '#94a3b8', fontSize: '0.9rem', textAlign: 'center', marginTop: '20px' }}>You haven't joined any groups yet.</p>
          ) : (
            userGroups.map(group => (
              <div key={group.id} className={`group-sidebar-item ${activeGroupId === group.id ? 'active' : ''}`} onClick={() => { setActiveGroupId(group.id); if (window.innerWidth < 1024) setIsSidebarOpen(false); }}>
                <div style={{ background: activeGroupId === group.id ? '#f3e8ff' : '#f1f5f9', color: activeGroupId === group.id ? '#7e22ce' : '#64748b', padding: '8px', borderRadius: '8px', minWidth: '18px', textAlign: 'center' }}>{initialFor(group.name, 'G')}</div>
                {group.name}
              </div>
            ))
          )}
        </div>

        {/* FLUID BUTTON WRAPPER */}
        <div className="fluid-btn-wrapper">
          <button onClick={handleCreateGroup} style={{ background: '#4a154b', color: 'white', border: 'none', padding: '12px', borderRadius: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <Plus size={18} /> Create Group
          </button>
          <button onClick={handleJoinGroup} style={{ background: '#ffffff', color: '#4a154b', border: '1px solid #e2d1f9', padding: '12px', borderRadius: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <Users size={18} /> Join via Code
          </button>
        </div>
      </div>

      {/* RIGHT SIDE: MAIN CONTENT */}
      <div style={{ flex: 1, background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(24px)', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.9)', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        
        {!activeGroup ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#64748b', padding: '40px', textAlign: 'center' }}>
            <Users size={64} color="#cbd5e1" style={{ marginBottom: '24px' }} />
            <h2 style={{ color: '#1e293b', fontSize: '1.5rem', marginBottom: '8px' }}>No Group Selected</h2>
            <p style={{ maxWidth: '400px', lineHeight: '1.6' }}>Create a new team or join an existing one using an invite code from the sidebar to start collaborating.</p>
          </div>
        ) : (
          <>
            {/* DYNAMIC HEADER WITH TOGGLE BUTTON */}
            <div style={{ padding: '24px', borderBottom: '1px solid #f1f5f9', background: '#ffffff' }}>
              
              <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', marginBottom: '16px' }}>
                <button 
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  style={{ background: '#f1f5f9', color: '#4a154b', border: 'none', padding: '10px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                  title="Toggle Team List"
                >
                  <Menu size={22} />
                </button>
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h1 style={{ margin: '0 0 6px 0', color: '#1e293b', fontSize: '1.5rem', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{activeGroup.name}</h1>
                  <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={14}/> {activeGroup.members.length} Members</span>
                    <span style={{ display: 'none', '@media (minWidth: 640px)': { display: 'inline' } }}>•</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#f8fafc', padding: '2px 8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                      Code: <strong>{activeGroup.code}</strong>
                      <Copy size={12} style={{ cursor: 'pointer' }} onClick={() => { navigator.clipboard.writeText(activeGroup.code); alert('Code copied!'); }}/>
                    </span>
                  </p>
                </div>
              </div>
              
              {/* Scrollable Subtabs */}
              <div className="subtabs-container">
                <button className={`subtab-btn ${activeSubTab === 'Chat' ? 'active' : ''}`} onClick={() => setActiveSubTab('Chat')}>Chat</button>
                <button className={`subtab-btn ${activeSubTab === 'Insights' ? 'active' : ''}`} onClick={() => setActiveSubTab('Insights')}>Insights ({groupInsights.length})</button>
                <button className={`subtab-btn ${activeSubTab === 'Meetings' ? 'active' : ''}`} onClick={() => setActiveSubTab('Meetings')}>Meetings ({groupMeetings.length})</button>
                <button className={`subtab-btn ${activeSubTab === 'Members' ? 'active' : ''}`} onClick={() => setActiveSubTab('Members')}>Members</button>
              </div>
            </div>

            {/* TAB 1: CHAT */}
            {activeSubTab === 'Chat' && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: '24px', background: 'rgba(248, 250, 252, 0.5)' }}>
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingRight: '8px' }}>
                  {normalChats.length === 0 ? <p style={{ textAlign: 'center', color: '#94a3b8', margin: 'auto' }}>No messages yet. Say hello!</p> : null}
                  {normalChats.map(msg => (
                    <div key={msg.id} style={{ alignSelf: msg.senderId === currentUser?.uid ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '4px', textAlign: msg.senderId === currentUser?.uid ? 'right' : 'left' }}>{msg.senderName || msg.sender || 'Member'} • {displayMessageTime(msg)}</div>
                      <div style={{ background: msg.senderId === currentUser?.uid ? '#4a154b' : '#ffffff', color: msg.senderId === currentUser?.uid ? 'white' : '#1e293b', padding: '12px 16px', borderRadius: '16px', borderBottomRightRadius: msg.senderId === currentUser?.uid ? '4px' : '16px', borderBottomLeftRadius: msg.senderId === currentUser?.uid ? '16px' : '4px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', border: msg.senderId === currentUser?.uid ? 'none' : '1px solid #e2e8f0', wordBreak: 'break-word' }}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} className="chat-input-wrapper" style={{ flexShrink: 0, marginTop: '16px' }}>
                  <input type="text" value={message} onChange={e => setMessage(e.target.value)} placeholder={`Message ${activeGroup.name}...`} style={{ flex: '1 1 200px', border: 'none', outline: 'none', background: 'transparent', fontSize: '0.95rem' }} />
                  <button type="submit" style={{ flex: '0 0 auto', background: '#ffb7b2', color: '#4a154b', border: 'none', padding: '10px 16px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700' }}><Send size={16}/> Send</button>
                </form>
              </div>
            )}

            {/* TAB 2: INSIGHTS */}
            {activeSubTab === 'Insights' && (
              <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1, background: 'rgba(248, 250, 252, 0.5)' }}>
                {groupInsights.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>No AI Insights shared to this group yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {groupInsights.map(msg => (
                      <div key={msg.id} style={{ background: '#ffffff', border: '1px solid #e9d5ff', padding: '24px', borderRadius: '20px', boxShadow: '0 4px 12px rgba(126, 34, 206, 0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#7e22ce', fontWeight: '700', fontSize: '1.1rem' }}><Sparkles size={20}/> AI Meeting Recap</div>
                          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Shared by {msg.senderName || msg.sender || 'Member'} at {displayMessageTime(msg)}</span>
                        </div>
                        <p style={{ margin: '0 0 20px 0', fontSize: '0.95rem', color: '#475569', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px', wordBreak: 'break-word' }}><FileText size={16} style={{flexShrink:0}}/> {msg.title || (msg.content || '').replace('Shared insights from: ', '')}</p>
                        
                        {msg.summary && (
                          <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '16px', border: '1px solid #f1f5f9' }}>
                            <h5 style={{ margin: '0 0 8px 0', color: '#e11d48', fontSize: '0.95rem' }}>Overview</h5>
                            <p style={{ margin: '0 0 20px 0', fontSize: '0.95rem', color: '#475569', lineHeight: '1.6' }}>{msg.summary.executiveSummary}</p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                              <div>
                                <h5 style={{ margin: '0 0 8px 0', color: '#2563eb', fontSize: '0.95rem' }}>Key Decisions</h5>
                                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.9rem', color: '#475569', lineHeight: '1.6' }}>{msg.summary.keyDecisions?.map((d, i) => <li key={i}>{d}</li>)}</ul>
                              </div>
                              <div>
                                <h5 style={{ margin: '0 0 8px 0', color: '#9333ea', fontSize: '0.95rem' }}>Action Items</h5>
                                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.9rem', color: '#475569', lineHeight: '1.6' }}>{msg.summary.actionItems?.map((t, i) => <li key={i}>{t}</li>)}</ul>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: MEETINGS */}
            {activeSubTab === 'Meetings' && (
              <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1 }}>
                {groupMeetings.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>No meetings scheduled for this group.</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                    {groupMeetings.map(meeting => {
                      const isAdded = personalMeetings.some(m => m.id === meeting.id);
                      return (
                        <div key={meeting.id} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                          <h3 style={{ margin: '0 0 12px 0', color: '#1e293b' }}>{meeting.title}</h3>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '0.9rem', marginBottom: '16px' }}><Calendar size={16} color="#a855f7" style={{flexShrink:0}} /> {meeting.date} at {meeting.startTime}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap:'12px', marginTop: '20px' }}>
                            {meeting.link ? <a href={meeting.link} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#2563eb', padding: '8px 12px', borderRadius: '8px', textDecoration: 'none', fontWeight: '600', fontSize: '0.9rem' }}><Video size={16}/> Join</a> : <div></div>}
                            <button onClick={() => handleAddToMySchedule(meeting)} disabled={isAdded} style={{ flex: '1 1 140px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', background: isAdded ? '#f1f5f9' : '#1e293b', color: isAdded ? '#94a3b8' : 'white', border: 'none', padding: '8px 12px', borderRadius: '8px', fontWeight: '600', fontSize: '0.9rem', cursor: isAdded ? 'default' : 'pointer', whiteSpace: 'nowrap' }}>
                              {isAdded ? <CheckCircle2 size={16}/> : <Plus size={16}/>} {isAdded ? 'Added' : 'Add to Schedule'}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: MEMBERS */}
            {activeSubTab === 'Members' && (
              <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1 }}>
                <h3 style={{ margin: '0 0 20px 0', color: '#1e293b' }}>Group Members ({activeGroup.members.length})</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {activeGroup.members.map((member, idx) => {
                    const profile = memberProfiles?.[member];
                    const memberLabel = profile?.displayName || (member === currentUser?.uid ? (currentUser.displayName || currentUser.email?.split('@')[0]) : '') || profile?.email || activeGroup.memberNames?.[member] || 'User';
                    return (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '16px', background: '#ffffff', padding: '16px', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
                      <MemberAvatar memberId={member} profile={profile} currentUser={currentUser} />
                      <span style={{ fontWeight: '600', color: '#1e293b', fontSize: '1.05rem', wordBreak: 'break-word' }}>{memberLabel}</span>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
