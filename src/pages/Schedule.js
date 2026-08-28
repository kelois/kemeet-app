// src/pages/Schedule.js
import React, { useState } from 'react';
import { CalendarPlus, Calendar, Clock, Users, Video, Edit2, Trash2 } from 'lucide-react';

export default function Schedule({ meetings, setMeetings, groups, sharedGroupMeetings, setSharedGroupMeetings, currentUser }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [group, setGroup] = useState('');
  const [link, setLink] = useState('');

  const [editingId, setEditingId] = useState(null);
  const userName = currentUser ? (currentUser.displayName || currentUser.email.split('@')[0]) : 'Guest';

  // ⭐ THE FIX: Only show groups the user is actually a member of!
  const userGroups = groups ? groups.filter(g => g.members.includes(userName)) : [];

  const handleSchedule = (e) => {
    e.preventDefault();
    if (!title || !date || !startTime) return;

    const targetGroupId = group ? groups.find(g => g.name === group)?.id : null;

    if (editingId) {
      setMeetings(meetings.map(m => m.id === editingId ? { ...m, title, date, startTime, endTime, group, link } : m));
      
      if (targetGroupId) {
        const groupList = sharedGroupMeetings[targetGroupId] || [];
        const exists = groupList.some(m => m.id === editingId);
        const updatedMeeting = { id: editingId, title, date, startTime, endTime, group, link, author: userName };
        
        setSharedGroupMeetings(prev => ({
          ...prev,
          [targetGroupId]: exists 
            ? groupList.map(m => m.id === editingId ? updatedMeeting : m)
            : [...groupList, updatedMeeting]
        }));
      }
    } else {
      const newMeeting = { id: Date.now(), title, date, startTime, endTime, group, link, author: userName };
      setMeetings([...meetings, newMeeting]);
      
      if (targetGroupId) {
        const groupList = sharedGroupMeetings[targetGroupId] || [];
        setSharedGroupMeetings(prev => ({
          ...prev,
          [targetGroupId]: [...groupList, newMeeting]
        }));
      }
    }
    resetForm();
  };

  const handleEditClick = (meeting) => {
    setEditingId(meeting.id);
    setTitle(meeting.title); setDate(meeting.date); setStartTime(meeting.startTime);
    setEndTime(meeting.endTime || ''); setGroup(meeting.group || ''); setLink(meeting.link || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (id) => {
    if (window.confirm("Delete this meeting?")) {
      setMeetings(meetings.filter(m => m.id !== id));
      if (editingId === id) resetForm();
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle(''); setDate(''); setStartTime(''); setEndTime(''); setGroup(''); setLink('');
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const h = parseInt(hours, 10);
    const ampm = h >= 12 ? 'pm' : 'am';
    return `${h % 12 || 12}:${minutes} ${ampm}`;
  };

  const formatMeetingTime = (dateString, startString, endString) => {
    const d = new Date(`${dateString}T00:00:00`);
    const dateFormatted = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
    const startFormatted = formatTime(startString);
    const endFormatted = endString ? formatTime(endString) : '';
    return endFormatted ? `${dateFormatted} at ${startFormatted} - ${endFormatted}` : `${dateFormatted} at ${startFormatted}`;
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', fontFamily: '"Inter", sans-serif', paddingBottom: '40px' }}>
      <style>
        {`
          .sched-input { transition: all 0.2s; outline: none; }
          .sched-input:focus { background: #ffffff !important; border: 1px solid #d8b4fe !important; box-shadow: 0 0 0 3px rgba(216, 180, 254, 0.2) !important; }
          .sched-btn { transition: all 0.2s; }
          .sched-btn:hover { background: #0f172a !important; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
          .sched-card { transition: all 0.2s; }
          .sched-card:hover { border-color: #e2e8f0 !important; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05) !important; transform: translateY(-2px); }
          .sched-card .card-actions { opacity: 0; transition: opacity 0.2s; }
          .sched-card:hover .card-actions { opacity: 1; }
          .icon-action { transition: all 0.2s; }
          .icon-action:hover { background: #f1f5f9 !important; color: #1e293b !important; }
          .icon-delete:hover { background: #fef2f2 !important; color: #ef4444 !important; }
        `}
      </style>

      <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
        
        {/* LEFT COLUMN: THE FORM */}
        <div style={{ flex: '1 1 350px', background: '#ffffff', borderRadius: '24px', padding: '32px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
            <div style={{ background: '#f3e8ff', color: '#7e22ce', padding: '10px', borderRadius: '12px', display: 'flex' }}>
              <CalendarPlus size={22} strokeWidth={2.5} />
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '700', color: '#1e293b', margin: 0 }}>
              {editingId ? 'Edit Meeting' : 'Schedule New'}
            </h2>
          </div>

          <form onSubmit={handleSchedule} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>Meeting Title</label>
              <input type="text" required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Brainstorming Session" 
                     className="sched-input" style={{ width: '100%', background: '#f8fafc', border: '1px solid transparent', borderRadius: '12px', padding: '14px 16px', fontSize: '0.95rem', color: '#1e293b', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>Date</label>
              <input type="date" required value={date} onChange={e => setDate(e.target.value)} 
                     className="sched-input" style={{ width: '100%', background: '#f8fafc', border: '1px solid transparent', borderRadius: '12px', padding: '14px 16px', fontSize: '0.95rem', color: '#1e293b', boxSizing: 'border-box' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>Start Time</label>
                <input type="time" required value={startTime} onChange={e => setStartTime(e.target.value)} 
                       className="sched-input" style={{ width: '100%', background: '#f8fafc', border: '1px solid transparent', borderRadius: '12px', padding: '14px 16px', fontSize: '0.95rem', color: '#1e293b', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>End Time</label>
                <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} 
                       className="sched-input" style={{ width: '100%', background: '#f8fafc', border: '1px solid transparent', borderRadius: '12px', padding: '14px 16px', fontSize: '0.95rem', color: '#1e293b', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>Meeting Link</label>
              <input type="url" value={link} onChange={e => setLink(e.target.value)} placeholder="https://meet.google.com/..." 
                     className="sched-input" style={{ width: '100%', background: '#f8fafc', border: '1px solid transparent', borderRadius: '12px', padding: '14px 16px', fontSize: '0.95rem', color: '#1e293b', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>Group</label>
              <select value={group} onChange={e => setGroup(e.target.value)} disabled={userGroups.length === 0}
                      className="sched-input" style={{ width: '100%', background: '#f8fafc', border: '1px solid transparent', borderRadius: '12px', padding: '14px 16px', fontSize: '0.95rem', color: '#1e293b', boxSizing: 'border-box', cursor: userGroups.length === 0 ? 'not-allowed' : 'pointer' }}>
                <option value="" disabled>{userGroups.length === 0 ? 'Join a group first...' : 'Select a group...'}</option>
                {/* ⭐ THE FIX: Map over userGroups instead of global groups */}
                {userGroups.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button type="submit" className="sched-btn" style={{ flex: 1, background: '#1e293b', color: '#ffffff', border: 'none', borderRadius: '12px', padding: '16px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {editingId ? 'Update' : 'Schedule Meeting'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} style={{ flex: 1, background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '12px', padding: '16px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: MY MEETINGS LIST */}
        <div style={{ flex: '2 1 500px', background: '#ffffff', borderRadius: '24px', padding: '32px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
            <div style={{ background: '#ffe4e6', color: '#e11d48', padding: '10px', borderRadius: '12px', display: 'flex' }}>
              <Calendar size={22} strokeWidth={2.5} />
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '700', color: '#1e293b', margin: 0 }}>My Scheduled Meetings</h2>
          </div>

          {meetings && meetings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', border: '2px dashed #e2e8f0', borderRadius: '16px', background: '#f8fafc' }}>
              <Calendar size={48} color="#cbd5e1" strokeWidth={1.5} style={{ margin: '0 auto 16px auto' }} />
              <h3 style={{ color: '#475569', fontSize: '1.2rem', margin: '0 0 8px 0' }}>No upcoming meetings.</h3>
              <p style={{ color: '#64748b', margin: 0 }}>Use the form on the left to schedule your first team sync.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
              {meetings.map(meeting => (
                <div key={meeting.id} className="sched-card" style={{ background: '#ffffff', border: '1px solid #f1f5f9', borderRadius: '16px', padding: '24px', position: 'relative' }}>
                  <div className="card-actions" style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', gap: '4px' }}>
                    <button onClick={() => handleEditClick(meeting)} className="icon-action" title="Edit" style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px', borderRadius: '8px', display: 'flex' }}><Edit2 size={16} /></button>
                    <button onClick={() => handleDelete(meeting.id)} className="icon-action icon-delete" title="Delete" style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px', borderRadius: '8px', display: 'flex' }}><Trash2 size={16} /></button>
                  </div>

                  <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1e293b', margin: '0 0 16px 0', paddingRight: '40px' }}>{meeting.title}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '0.9rem', color: '#475569' }}>
                    <Clock size={16} color="#a855f7" strokeWidth={2.5} />
                    <span style={{ fontWeight: '500' }}>{formatMeetingTime(meeting.date, meeting.startTime, meeting.endTime)}</span>
                  </div>
                  {meeting.group && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '0.9rem', color: '#475569' }}>
                      <Users size={16} color="#fb7185" strokeWidth={2.5} />
                      <span style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '4px 10px', borderRadius: '20px', fontWeight: '500', fontSize: '0.8rem' }}>{meeting.group}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '20px', fontSize: '0.9rem' }}>
                    <Video size={16} color="#94a3b8" strokeWidth={2.5} />
                    {meeting.link ? (
                      <a href={meeting.link} target="_blank" rel="noreferrer" style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: '600' }}>Join Meeting</a>
                    ) : (
                      <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>No Link Provided</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}