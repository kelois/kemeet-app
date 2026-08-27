// src/pages/Groups.js
import React, { useState, useEffect } from 'react';
import { Users, Hash, Plus, Send, Copy, Calendar, Video, Sparkles, FileText, CheckCircle2 } from 'lucide-react';

export default function Groups({ groups, setGroups, chats, setChats, sharedGroupMeetings, personalMeetings, setPersonalMeetings, currentUser }) {
  const userName = currentUser ? (currentUser.displayName || currentUser.email.split('@')[0]) : 'Guest';
  const userGroups = groups.filter(g => g.members.includes(userName));

  const [activeGroupId, setActiveGroupId] = useState(null);
  const [message, setMessage] = useState('');
  
  // ⭐ THE 4 TABS
  const [activeSubTab, setActiveSubTab] = useState('Chat'); 

  useEffect(() => {
    const validGroups = groups.filter(g => g.members.includes(userName));
    if (!validGroups.some(g => g.id === activeGroupId)) {
      setActiveGroupId(validGroups.length > 0 ? validGroups[0].id : null);
    }
  }, [userName, groups, activeGroupId]); 

  const activeGroup = groups.find(g => g.id === activeGroupId);
  const activeChat = chats[activeGroupId] || [];
  
  // Filter Insights vs Normal Chat
  const normalChats = activeChat.filter(msg => msg.type !== 'shared_insight');
  const groupInsights = activeChat.filter(msg => msg.type === 'shared_insight');
  
  // Get Group Meetings from Shared Store
  const groupMeetings = sharedGroupMeetings[activeGroupId] || [];

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || !activeGroup) return;
    const newMessage = { id: Date.now(), sender: userName, type: 'text', content: message, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    setChats({ ...chats, [activeGroupId]: [...activeChat, newMessage] });
    setMessage('');
  };

  const handleCreateGroup = () => {
    const name = prompt("Enter new group name:");
    if (!name) return;
    const code = name.substring(0, 3).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    const newGroup = { id: `g${Date.now()}`, name, code, members: [userName] };
    setGroups([...groups, newGroup]);
    setActiveGroupId(newGroup.id);
  };

  const handleJoinGroup = () => {
    const code = prompt("Enter group invite code (e.g., ALP-2026):");
    if (!code) return;
    const groupToJoin = groups.find(g => g.code === code);
    if (groupToJoin && !groupToJoin.members.includes(userName)) {
      setGroups(groups.map(g => g.id === groupToJoin.id ? { ...g, members: [...g.members, userName] } : g));
      setActiveGroupId(groupToJoin.id);
      alert("Successfully joined the group!");
    } else {
      alert("Invalid code or you are already a member.");
    }
  };

  // Add a shared group meeting to your personal private schedule
  const handleAddToMySchedule = (meeting) => {
    if (personalMeetings.some(m => m.id === meeting.id)) {
      alert("This meeting is already in your schedule!");
      return;
    }
    setPersonalMeetings([...personalMeetings, meeting]);
    alert("✅ Added to your personal schedule!");
  };

  return (
    <div style={{ display: 'flex', height: '80vh', gap: '24px', fontFamily: '"Inter", sans-serif', maxWidth: '1400px', margin: '0 auto', padding: '0 20px' }}>
      
      <style>
        {`
          .group-sidebar-item { padding: 12px 16px; border-radius: 12px; cursor: pointer; display: flex; align-items: center; gap: 12px; font-weight: 600; color: #475569; transition: all 0.2s; }
          .group-sidebar-item:hover { background: rgba(255,255,255,0.6); }
          .group-sidebar-item.active { background: #ffffff; color: #4a154b; box-shadow: 0 4px 12px rgba(0,0,0,0.03); border: 1px solid #e2d1f9; }
          .chat-input-wrapper { display: flex; gap: 12px; background: #ffffff; padding: 12px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.02); }
          .subtab-btn { padding: 8px 16px; font-weight: 600; cursor: pointer; border: none; background: transparent; color: #64748b; border-bottom: 2px solid transparent; transition: all 0.2s; }
          .subtab-btn.active { color: #4a154b; border-bottom: 2px solid #4a154b; }
        `}
      </style>

      {/* LEFT SIDEBAR */}
      <div style={{ flex: '0 0 280px', background: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(20px)', borderRadius: '24px', padding: '24px', border: '1px solid rgba(255,255,255,0.6)', display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: '1.25rem', color: '#1e293b', margin: '0 0 24px 0', fontWeight: '800' }}>My Teams</h2>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1, overflowY: 'auto' }}>
          {userGroups.length === 0 ? (
             <p style={{ color: '#94a3b8', fontSize: '0.9rem', textAlign: 'center', marginTop: '20px' }}>You haven't joined any groups yet.</p>
          ) : (
            userGroups.map(group => (
              <div key={group.id} className={`group-sidebar-item ${activeGroupId === group.id ? 'active' : ''}`} onClick={() => setActiveGroupId(group.id)}>
                <div style={{ background: activeGroupId === group.id ? '#f3e8ff' : '#f1f5f9', color: activeGroupId === group.id ? '#7e22ce' : '#64748b', padding: '8px', borderRadius: '8px' }}><Hash size={18} /></div>
                {group.name}
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px' }}>
          <button onClick={handleCreateGroup} style={{ background: '#4a154b', color: 'white', border: 'none', padding: '12px', borderRadius: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><Plus size={18} /> Create Group</button>
          <button onClick={handleJoinGroup} style={{ background: '#ffffff', color: '#4a154b', border: '1px solid #e2d1f9', padding: '12px', borderRadius: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><Users size={18} /> Join via Code</button>
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div style={{ flex: 1, background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(24px)', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.9)', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        {!activeGroup ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#64748b', padding: '40px', textAlign: 'center' }}>
            <Users size={64} color="#cbd5e1" style={{ marginBottom: '24px' }} />
            <h2 style={{ color: '#1e293b', fontSize: '1.5rem', marginBottom: '8px' }}>No Group Selected</h2>
            <p style={{ maxWidth: '400px', lineHeight: '1.6' }}>Create a new team or join an existing one using an invite code from the sidebar to start collaborating.</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div style={{ padding: '24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <h1 style={{ margin: '0 0 4px 0', color: '#1e293b', fontSize: '1.5rem', fontWeight: '800' }}>{activeGroup.name}</h1>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span><Users size={14} style={{ display: 'inline', marginRight: '4px' }}/> {activeGroup.members.length} Members</span>
                  <span>•</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#f8fafc', padding: '2px 8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    Invite Code: <strong>{activeGroup.code}</strong>
                    <Copy size={12} style={{ cursor: 'pointer' }} onClick={() => { navigator.clipboard.writeText(activeGroup.code); alert('Code copied!'); }}/>
                  </span>
                </p>
              </div>
              
              <div style={{ display: 'flex', overflowX: 'auto' }}>
                <button className={`subtab-btn ${activeSubTab === 'Chat' ? 'active' : ''}`} onClick={() => setActiveSubTab('Chat')}>Chat</button>
                <button className={`subtab-btn ${activeSubTab === 'Insights' ? 'active' : ''}`} onClick={() => setActiveSubTab('Insights')}>Insights ({groupInsights.length})</button>
                <button className={`subtab-btn ${activeSubTab === 'Meetings' ? 'active' : ''}`} onClick={() => setActiveSubTab('Meetings')}>Meetings ({groupMeetings.length})</button>
                <button className={`subtab-btn ${activeSubTab === 'Members' ? 'active' : ''}`} onClick={() => setActiveSubTab('Members')}>Members</button>
              </div>
            </div>

            {/* ⭐ TAB 1: CHAT */}
            {activeSubTab === 'Chat' && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: '24px', background: 'rgba(248, 250, 252, 0.5)' }}>
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingRight: '8px' }}>
                  {normalChats.length === 0 ? <p style={{ textAlign: 'center', color: '#94a3b8', margin: 'auto' }}>No messages yet. Say hello!</p> : null}
                  {normalChats.map(msg => (
                    <div key={msg.id} style={{ alignSelf: msg.sender === userName ? 'flex-end' : 'flex-start', maxWidth: '75%' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '4px', textAlign: msg.sender === userName ? 'right' : 'left' }}>{msg.sender} • {msg.time}</div>
                      <div style={{ background: msg.sender === userName ? '#4a154b' : '#ffffff', color: msg.sender === userName ? 'white' : '#1e293b', padding: '12px 16px', borderRadius: '16px', borderBottomRightRadius: msg.sender === userName ? '4px' : '16px', borderBottomLeftRadius: msg.sender !== userName ? '4px' : '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', border: msg.sender !== userName ? '1px solid #e2e8f0' : 'none' }}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} className="chat-input-wrapper" style={{ flexShrink: 0, marginTop: '16px' }}>
                  <input type="text" value={message} onChange={e => setMessage(e.target.value)} placeholder={`Message ${activeGroup.name}...`} style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: '0.95rem' }} />
                  <button type="submit" style={{ background: '#ffb7b2', color: '#4a154b', border: 'none', padding: '10px 16px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700' }}><Send size={16}/> Send</button>
                </form>
              </div>
            )}

            {/* ⭐ TAB 2: INSIGHTS (CLEAN UI) */}
            {activeSubTab === 'Insights' && (
              <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1, background: 'rgba(248, 250, 252, 0.5)' }}>
                {groupInsights.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>No AI Insights shared to this group yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {groupInsights.map(msg => (
                      <div key={msg.id} style={{ background: '#ffffff', border: '1px solid #e9d5ff', padding: '24px', borderRadius: '20px', boxShadow: '0 4px 12px rgba(126, 34, 206, 0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#7e22ce', fontWeight: '700', fontSize: '1.1rem' }}><Sparkles size={20}/> AI Meeting Recap</div>
                          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Shared by {msg.sender} at {msg.time}</span>
                        </div>
                        <p style={{ margin: '0 0 20px 0', fontSize: '0.95rem', color: '#475569', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}><FileText size={16}/> {msg.content.replace('Shared insights from: ', '')}</p>
                        
                        {msg.summary && (
                          <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '16px', border: '1px solid #f1f5f9' }}>
                            <h5 style={{ margin: '0 0 8px 0', color: '#e11d48', fontSize: '0.95rem' }}>Overview</h5>
                            <p style={{ margin: '0 0 20px 0', fontSize: '0.95rem', color: '#475569', lineHeight: '1.6' }}>{msg.summary.executiveSummary}</p>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                              <div>
                                <h5 style={{ margin: '0 0 8px 0', color: '#2563eb', fontSize: '0.95rem' }}>Key Decisions</h5>
                                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.9rem', color: '#475569', lineHeight: '1.6' }}>
                                  {msg.summary.keyDecisions?.map((d, i) => <li key={i}>{d}</li>)}
                                </ul>
                              </div>
                              <div>
                                <h5 style={{ margin: '0 0 8px 0', color: '#9333ea', fontSize: '0.95rem' }}>Action Items</h5>
                                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.9rem', color: '#475569', lineHeight: '1.6' }}>
                                  {msg.summary.actionItems?.map((t, i) => <li key={i}>{t}</li>)}
                                </ul>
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

            {/* ⭐ TAB 3: MEETINGS (With "Add to My Schedule") */}
            {activeSubTab === 'Meetings' && (
              <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1 }}>
                {groupMeetings.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>No meetings scheduled for this group.</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                    {groupMeetings.map(meeting => {
                      // Check if user already has this meeting in their personal schedule
                      const isAdded = personalMeetings.some(m => m.id === meeting.id);
                      
                      return (
                        <div key={meeting.id} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                          <h3 style={{ margin: '0 0 12px 0', color: '#1e293b' }}>{meeting.title}</h3>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '0.9rem', marginBottom: '16px' }}><Calendar size={16} color="#a855f7" /> {meeting.date} at {meeting.startTime}</div>
                          
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
                            {meeting.link ? (
                              <a href={meeting.link} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#2563eb', padding: '8px 12px', borderRadius: '8px', textDecoration: 'none', fontWeight: '600', fontSize: '0.9rem' }}><Video size={16}/> Join</a>
                            ) : <div></div>}
                            
                            <button 
                              onClick={() => handleAddToMySchedule(meeting)}
                              disabled={isAdded}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: isAdded ? '#f1f5f9' : '#1e293b', color: isAdded ? '#94a3b8' : 'white', border: 'none', padding: '8px 12px', borderRadius: '8px', fontWeight: '600', fontSize: '0.9rem', cursor: isAdded ? 'default' : 'pointer' }}
                            >
                              {isAdded ? <CheckCircle2 size={16}/> : <Plus size={16}/>}
                              {isAdded ? 'Added' : 'Add to My Schedule'}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ⭐ TAB 4: MEMBERS */}
            {activeSubTab === 'Members' && (
              <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1 }}>
                <h3 style={{ margin: '0 0 20px 0', color: '#1e293b' }}>Group Members ({activeGroup.members.length})</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {activeGroup.members.map((member, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '16px', background: '#ffffff', padding: '16px', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
                      <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(member)}&background=e2d1f9&color=4a154b`} alt="Avatar" style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
                      <span style={{ fontWeight: '600', color: '#1e293b', fontSize: '1.05rem' }}>{member}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </>
        )}
      </div>
    </div>
  );
}