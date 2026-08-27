// src/pages/Tasks.js
import React, { useState } from 'react';
import { Edit2, Trash2, Check } from 'lucide-react';

export default function Tasks({ tasks, setTasks }) {
  const COLUMNS = ["To Do", "In Progress", "Done"];
  
  const [filterMeeting, setFilterMeeting] = useState('All');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editString, setEditString] = useState('');

  const uniqueMeetings = [...new Set(tasks.map(t => t.meetingName).filter(Boolean))];

  const filteredTasks = filterMeeting === 'All' 
    ? tasks 
    : tasks.filter(t => t.meetingName === filterMeeting);

  const moveTask = (id, direction) => {
    // When this runs, App.js intercepts it and sends the move to Firebase!
    setTasks(tasks.map(task => {
      if (task.id === id) {
        const currentIndex = COLUMNS.indexOf(task.status);
        const newIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
        if (newIndex >= 0 && newIndex < COLUMNS.length) return { ...task, status: COLUMNS[newIndex] };
      }
      return task;
    }));
  };

  const handleDelete = (id) => {
    if(window.confirm("Delete this task?")) setTasks(tasks.filter(t => t.id !== id));
  };

  const startEdit = (task) => {
    setEditingTaskId(task.id);
    setEditString(task.text);
  };

  const saveEdit = (id) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, text: editString } : t));
    setEditingTaskId(null);
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', fontFamily: '"Inter", sans-serif', paddingBottom: '40px' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '20px' }}>
        <header>
          <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: '#1e293b', margin: '0 0 8px 0' }}>Action Items</h1>
          <p style={{ color: '#64748b', margin: 0 }}>Manage your AI-extracted meeting tasks.</p>
        </header>

        {uniqueMeetings.length > 0 && (
          <select 
            value={filterMeeting} 
            onChange={(e) => setFilterMeeting(e.target.value)}
            style={{ padding: '10px 16px', borderRadius: '12px', border: '1px solid #cbd5e1', background: 'rgba(255,255,255,0.8)', fontWeight: '600', color: '#475569', outline: 'none', cursor: 'pointer' }}
          >
            <option value="All">All Meetings</option>
            {uniqueMeetings.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px' }}>
        {COLUMNS.map(column => (
          <div key={column} style={{ display: 'flex', flexDirection: 'column', background: 'rgba(255, 255, 255, 0.4)', backdropFilter: 'blur(16px)', borderRadius: '24px', padding: '20px', border: '1px solid rgba(255, 255, 255, 0.6)', boxShadow: '0 8px 32px 0 rgba(226,209,249,0.2)', minHeight: '60vh' }}>
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', padding: '0 8px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1a202c', margin: 0 }}>{column}</h2>
              <span style={{ background: 'rgba(255,255,255,0.9)', color: '#4a154b', fontSize: '0.9rem', fontWeight: 'bold', padding: '4px 12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.5)' }}>
                {filteredTasks.filter(t => t.status === column).length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flexGrow: 1 }}>
              {filteredTasks.filter(task => task.status === column).map(task => (
                <div key={task.id} style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(20px)', border: '1px solid #fff', borderRadius: '16px', padding: '20px', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '6px', height: '100%', backgroundColor: '#ffb7b2', opacity: 0.9, borderTopLeftRadius: '16px', borderBottomLeftRadius: '16px' }} />
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginLeft: '10px', marginBottom: '8px' }}>
                    {task.meetingName && (
                      <span style={{ background: '#f1f5f9', color: '#64748b', fontSize: '0.75rem', padding: '2px 8px', borderRadius: '8px', fontWeight: '600' }}>{task.meetingName}</span>
                    )}
                    <div style={{ display: 'flex', gap: '4px', marginLeft: 'auto' }}>
                       <button onClick={() => startEdit(task)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}><Edit2 size={14}/></button>
                       <button onClick={() => handleDelete(task.id)} style={{ background: 'none', border: 'none', color: '#fda4af', cursor: 'pointer', padding: '4px' }}><Trash2 size={14}/></button>
                    </div>
                  </div>
                  
                  {editingTaskId === task.id ? (
                    <div style={{ marginLeft: '10px', marginBottom: '16px', display: 'flex', gap: '8px' }}>
                      <textarea value={editString} onChange={e => setEditString(e.target.value)} style={{ width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '8px', fontSize: '0.9rem', outline: 'none' }} />
                      <button onClick={() => saveEdit(task.id)} style={{ background: '#22c55e', color: 'white', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer' }}><Check size={16}/></button>
                    </div>
                  ) : (
                    <p style={{ color: '#2d3748', fontWeight: '600', lineHeight: '1.5', margin: '0 0 20px 10px' }}>{task.text}</p>
                  )}
                  
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginLeft: '10px' }}>
                    <button onClick={() => moveTask(task.id, 'prev')} disabled={column === "To Do"} style={{ width: '36px', height: '36px', borderRadius: '50%', cursor: column === "To Do" ? 'not-allowed' : 'pointer', background: 'rgba(255,255,255,0.9)', border: '1px solid #e2d1f9', color: '#6a4c93', opacity: column === "To Do" ? 0 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>◀</button>
                    <button onClick={() => moveTask(task.id, 'next')} disabled={column === "Done"} style={{ width: '36px', height: '36px', borderRadius: '50%', cursor: column === "Done" ? 'not-allowed' : 'pointer', background: 'rgba(255, 183, 178, 0.3)', border: '1px solid #ffb7b2', color: '#d32f2f', opacity: column === "Done" ? 0 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}