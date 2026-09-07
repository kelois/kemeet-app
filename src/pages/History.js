// src/pages/History.js
import React, { useState } from 'react';
import { BookOpen, Calendar, FileText, Sparkles, ChevronDown, ChevronUp, CheckCircle2, ListTodo, Trash2, Globe2, RotateCcw, Edit2, Save } from 'lucide-react';

export default function History({ historyData, onDeleteHistory, onUpdateHistory, onReplaceTasks, groups, onShareToGroup, currentUser }) {
  const [expandedId, setExpandedId] = useState(null);
  const [targetLang, setTargetLang] = useState('Malay');
  const [isTranslating, setIsTranslating] = useState(false);

  const [editingTranscriptId, setEditingTranscriptId] = useState(null);
  const [editTranscriptString, setEditTranscriptString] = useState('');
  const [displayLanguages, setDisplayLanguages] = useState({});
  const [editingTitleId, setEditingTitleId] = useState(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(null);

  // Only allow sharing to groups the user is actually in
  const userGroups = groups || [];

  const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
    setEditingTranscriptId(null); 
  };

  const handleTranslate = async (meeting) => {
    const source = meeting.originalTranscript || meeting.transcript || meeting.currentTranscript || '';
    if (!source) return;
    if (meeting.translationsCache && meeting.translationsCache[targetLang]) {
      setDisplayLanguages(prev => ({ ...prev, [meeting.id]: targetLang }));
      return;
    }

    setIsTranslating(true);
    try {
      const response = await fetch(`${API_URL}/api/translate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ text: source, targetLanguage: targetLang }),
      });
      const data = await response.json().catch(() => ({}));
      
      if (response.ok && data.translatedText && data.translatedText.trim() !== '') {
        const newCache = { ...(meeting.translationsCache || {}), [targetLang]: data.translatedText };
        await onUpdateHistory(meeting.id, { translationsCache: newCache });
        setDisplayLanguages(prev => ({ ...prev, [meeting.id]: targetLang }));
      } else {
        alert('Unable to translate the complete transcript. Please try again.');
      }
    } catch (error) { 
      console.error('History translation failed:', error); alert('Unable to translate the complete transcript. Please try again.');
    } finally { 
      setIsTranslating(false); 
    }
  };

  const handleRestore = (meeting) => {
    setDisplayLanguages(prev => ({ ...prev, [meeting.id]: 'Original' }));
  };

  const startEdit = (meeting) => {
    setEditingTranscriptId(meeting.id);
    setEditTranscriptString(meeting.originalTranscript || meeting.transcript || meeting.currentTranscript || '');
  };

  const generateInsights = async (meeting, transcript = meeting.originalTranscript || meeting.transcript || meeting.currentTranscript || '') => {
    if (typeof transcript !== 'string' || !transcript.trim()) return;
    setIsSummarizing(meeting.id);
    try {
      const response = await fetch(`${API_URL}/api/summarize`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transcript }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.summary) throw new Error('Summary request failed');
      await onUpdateHistory(meeting.id, { summary: data.summary });
      await onReplaceTasks(data.summary.actionItems || [], meeting.id, meeting.title || meeting.filename || 'Untitled Meeting');
    } catch (error) { console.error('History insights failed:', error); alert('Unable to generate AI insights. Please try again.'); }
    finally { setIsSummarizing(null); }
  };

  const saveEdit = async (meeting) => {
    const transcript = editTranscriptString.trim();
    if (!transcript) return;
    await onUpdateHistory(meeting.id, {
      originalTranscript: transcript,
      translationsCache: {} 
    });
    setDisplayLanguages(prev => ({ ...prev, [meeting.id]: 'Original' }));
    setEditingTranscriptId(null);
    if (window.confirm('Do you want to regenerate the AI Insights based on your edited transcript?')) await generateInsights(meeting, transcript);
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', fontFamily: '"Inter", sans-serif', paddingBottom: '40px' }}>
      <header style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: '#1e293b', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>Meeting Recaps</h1>
        <p style={{ fontSize: '1.1rem', color: '#64748b', margin: 0 }}>Review, edit, and translate past meeting transcripts.</p>
      </header>

      <div style={{ background: '#ffffff', borderRadius: '24px', padding: '32px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
        {historyData.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', border: '2px dashed #e2e8f0', borderRadius: '16px', background: '#f8fafc' }}>
            <BookOpen size={48} color="#cbd5e1" style={{ margin: '0 auto 16px auto' }} />
            <h3 style={{ color: '#475569', fontSize: '1.2rem', margin: '0 0 8px 0' }}>No meeting history yet.</h3>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {historyData.map((meeting) => (
              <div key={meeting.id} style={{ background: '#ffffff', border: '1px solid #f1f5f9', borderRadius: '16px', padding: '24px', transition: 'all 0.3s' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    {editingTitleId === meeting.id ? (
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                        <input value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: '600' }} />
                        <button onClick={async () => { if (titleDraft.trim()) await onUpdateHistory(meeting.id, { title: titleDraft.trim() }); setEditingTitleId(null); }} style={{ background: '#22c55e', color: 'white', border: 'none', padding: '6px 8px', borderRadius: '8px', cursor: 'pointer' }}><Save size={16}/></button>
                      </div>
                    ) : <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1e293b', margin: '0 0 8px 0' }}>{meeting.title || meeting.filename || 'Untitled Meeting'} <button onClick={() => { setEditingTitleId(meeting.id); setTitleDraft(meeting.title || meeting.filename || ''); }} title="Rename meeting" style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}><Edit2 size={15}/></button></h3>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '0.9rem', fontWeight: '500' }}>
                      <Calendar size={16} color="#a855f7" /> {meeting.date}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => onDeleteHistory(meeting.id)} style={{ background: '#fff5f5', border: '1px solid #fed7d7', color: '#e11d48', padding: '8px', borderRadius: '8px', cursor: 'pointer' }}><Trash2 size={18} /></button>
                    <button onClick={() => toggleExpand(meeting.id)} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#475569', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>
                      {expandedId === meeting.id ? 'Close' : 'View Recap'} {expandedId === meeting.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>

                {expandedId === meeting.id && (
                  <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #e2e8f0' }}>
                    {meeting.summary && (
                       <div style={{ marginBottom: '32px' }}>
                         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                           <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b', fontSize: '1.1rem', margin: 0 }}><Sparkles size={18} color="#7e22ce" /> AI Insights</h4>
                           
                           {/* Safely hide dropdown if user has no groups */}
                           {userGroups.length > 0 ? (
                             <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                               <select id={`share-${meeting.id}`} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: '#f8fafc', color: '#475569', fontWeight: '600', cursor: 'pointer' }}>
                                 {userGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                               </select>
                               <button onClick={() => {
                                 const groupId = document.getElementById(`share-${meeting.id}`).value;
                                 onShareToGroup(groupId, meeting);
                               }} style={{ background: '#4a154b', color: 'white', border: 'none', padding: '6px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>
                                 Share to Chat
                               </button>
                             </div>
                           ) : (
                             <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontStyle: 'italic' }}>Join a group to share</span>
                           )}
                           <button onClick={() => generateInsights(meeting)} disabled={isSummarizing === meeting.id} style={{ background: '#f3e8ff', color: '#6b46c1', border: '1px solid #e2d1f9', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>{isSummarizing === meeting.id ? 'Generating...' : 'Regenerate Insights'}</button>
                         </div>

                         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                           <div style={{ background: '#fff5f5', padding: '20px', borderRadius: '12px', border: '1px solid #fee2e2' }}><h5 style={{ color: '#e11d48', margin: '0 0 12px 0', display:'flex', gap:'6px', alignItems:'center' }}><FileText size={16}/> Overview</h5><p style={{ color: '#475569', margin: 0 }}>{meeting.summary.executiveSummary}</p></div>
                           <div style={{ background: '#eff6ff', padding: '20px', borderRadius: '12px', border: '1px solid #dbeafe' }}><h5 style={{ color: '#2563eb', margin: '0 0 12px 0', display:'flex', gap:'6px', alignItems:'center' }}><CheckCircle2 size={16}/> Key Decisions</h5><ul style={{ color: '#475569', margin: 0, paddingLeft: '20px' }}>{meeting.summary.keyDecisions?.map((d, i) => <li key={i}>{typeof d === 'object' ? JSON.stringify(d) : d}</li>)}</ul></div>
                           <div style={{ background: '#faf5ff', padding: '20px', borderRadius: '12px', border: '1px solid #f3e8ff' }}>
                             <h5 style={{ color: '#9333ea', margin: '0 0 12px 0', display:'flex', gap:'6px', alignItems:'center' }}><ListTodo size={16}/> Action Items</h5>
                             <ul style={{ color: '#475569', margin: 0, paddingLeft: '20px' }}>
                               {meeting.summary.actionItems?.map((t, i) => {
                                 let safeText = t;
                                 if (typeof t === 'object') {
                                   safeText = t.task || t.description || JSON.stringify(t);
                                   if (t.assignee) safeText += ` (${t.assignee})`;
                                 }
                                 return <li key={i}>{safeText}</li>;
                               })}
                             </ul>
                           </div>
                         </div>
                       </div>
                    )}
                    {!meeting.summary && <div style={{ marginBottom: '24px', textAlign: 'center' }}><button onClick={() => generateInsights(meeting)} disabled={isSummarizing === meeting.id} className="btn-primary" style={{ padding: '0.8rem 1.4rem' }}><Sparkles size={18}/> {isSummarizing === meeting.id ? 'Generating AI Insights...' : 'Generate AI Insights'}</button></div>}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                      <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b', fontSize: '1.1rem', margin: 0 }}><FileText size={18} color="#64748b" /> Transcript</h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.4rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                        {editingTranscriptId === meeting.id ? (
                          <button onClick={() => saveEdit(meeting)} style={{ background: '#22c55e', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer', display:'flex', gap:'4px', alignItems:'center' }}><Save size={16}/> Save</button>
                        ) : (
                          <button onClick={() => startEdit(meeting)} disabled={(displayLanguages[meeting.id] || 'Original') !== 'Original'} title={(displayLanguages[meeting.id] || 'Original') !== 'Original' ? 'Restore Original before editing.' : ''} style={{ background: '#e2e8f0', color: '#475569', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', fontWeight: '600', cursor: (displayLanguages[meeting.id] || 'Original') !== 'Original' ? 'not-allowed' : 'pointer', opacity: (displayLanguages[meeting.id] || 'Original') !== 'Original' ? 0.5 : 1, display:'flex', gap:'4px', alignItems:'center' }}><Edit2 size={16}/> Edit</button>
                        )}
                        <div style={{ width: '1px', height: '24px', background: '#cbd5e1', margin: '0 4px' }} />
                        <Globe2 size={16} color="#64748b" />
                        <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} style={{ border: 'none', background: 'transparent', outline: 'none', fontWeight: '600', color: '#475569', cursor: 'pointer' }}>
                          <option value="English">English</option>
                          <option value="Malay">Malay</option>
                          <option value="Mandarin">Mandarin</option>
                        </select>
                        <button onClick={() => handleTranslate(meeting)} disabled={isTranslating || editingTranscriptId === meeting.id} style={{ background: '#4a154b', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px', cursor: (isTranslating || editingTranscriptId === meeting.id) ? 'not-allowed' : 'pointer', opacity: editingTranscriptId === meeting.id ? 0.5 : 1 }}>{isTranslating ? '...' : 'Translate'}</button>
                        <button onClick={() => handleRestore(meeting)} title="Restore Original" disabled={editingTranscriptId === meeting.id} style={{ background: '#e2e8f0', border: 'none', padding: '4px', borderRadius: '6px', cursor: editingTranscriptId === meeting.id ? 'not-allowed' : 'pointer', opacity: editingTranscriptId === meeting.id ? 0.5 : 1 }}><RotateCcw size={18} /></button>
                      </div>
                    </div>
                    
                    <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', maxHeight: '300px', overflowY: 'auto' }}>
                      {editingTranscriptId === meeting.id ? (
                        <textarea value={editTranscriptString} onChange={(e) => setEditTranscriptString(e.target.value)} style={{ width: '100%', minHeight: '150px', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', fontSize: '0.95rem', fontFamily: 'inherit', outline: 'none', resize: 'vertical' }} />
                      ) : (
                        <p style={{ color: '#475569', lineHeight: '1.8', margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>{(displayLanguages[meeting.id] || 'Original') === 'Original' ? (meeting.originalTranscript || meeting.transcript || meeting.currentTranscript) : meeting.translationsCache?.[displayLanguages[meeting.id]]}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
