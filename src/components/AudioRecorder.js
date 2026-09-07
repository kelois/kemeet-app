// src/components/AudioRecorder.js
import React, { useCallback, useEffect, useState, useRef } from 'react';
import { Mic, UploadCloud, PlayCircle, Square, Sparkles, Languages, FileText, Globe2, RotateCcw, Edit2, Save, AlignLeft, Target, CheckSquare } from 'lucide-react';
import { API_BASE_URL } from '../api';

export default function AudioRecorder({ disabled, sessionUserId, onSaveHistory, onUpdateHistory, onReplaceTasks }) {
  const [mode, setMode] = useState('live'); 
  const [isRecording, setIsRecording] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [meetingTitle, setMeetingTitle] = useState('Live Meeting Capture');
  
  const [currentMeetingId, setCurrentMeetingId] = useState(null);
  const [originalTranscript, setOriginalTranscript] = useState('');
  const [displayTranscript, setDisplayTranscript] = useState('');
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [displayedLanguage, setDisplayedLanguage] = useState('Original');
  
  const [translationsCache, setTranslationsCache] = useState({});

  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Select live recording or upload an audio file.');
  const [userError, setUserError] = useState('');
  const [language, setLanguage] = useState('auto');
  const [summary, setSummary] = useState(null); 
  const [isSummarizing, setIsSummarizing] = useState(false);

  const [targetLang, setTargetLang] = useState('Malay');
  const [isTranslating, setIsTranslating] = useState(false);

  const [activeResultTab, setActiveResultTab] = useState('transcript');

  const mediaRecorderRef = useRef(null);
  const micStreamRef = useRef(null);
  const systemStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recorderMimeTypeRef = useRef('audio/webm');
  const sessionUserRef = useRef(sessionUserId);

  const cleanupMedia = useCallback(() => {
    [micStreamRef.current, systemStreamRef.current].forEach(stream => stream?.getTracks().forEach(track => track.stop()));
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close().catch(() => {});
    micStreamRef.current = null; systemStreamRef.current = null; audioContextRef.current = null;
  }, []);
  const resetStudioState = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      if (recorder.state !== 'inactive') { try { recorder.stop(); } catch (error) { console.error('Recorder cleanup failed:', error); } }
    }
    mediaRecorderRef.current = null; audioChunksRef.current = []; recorderMimeTypeRef.current = 'audio/webm'; cleanupMedia();
    setMode('live'); setIsRecording(false); setSelectedFile(null); setMeetingTitle('Live Meeting Capture');
    setCurrentMeetingId(null); setOriginalTranscript(''); setDisplayTranscript(''); setIsEditingTranscript(false); setDisplayedLanguage('Original'); setTranslationsCache({});
    setIsLoading(false); setStatusMessage('Select live recording or upload an audio file.'); setUserError(''); setLanguage('auto'); setSummary(null); setIsSummarizing(false); setTargetLang('Malay'); setIsTranslating(false); setActiveResultTab('transcript');
  }, [cleanupMedia]);
  useEffect(() => {
    sessionUserRef.current = sessionUserId || null;
    resetStudioState();
  }, [sessionUserId, resetStudioState]);
  useEffect(() => () => { sessionUserRef.current = null; resetStudioState(); }, [resetStudioState]);
  const isActiveSession = (sessionId) => Boolean(sessionId) && sessionUserRef.current === sessionId;

  const resetWorkspace = () => {
    setOriginalTranscript(''); setDisplayTranscript(''); setSummary(null); setCurrentMeetingId(null);
    setTranslationsCache({}); setActiveResultTab('transcript'); setIsEditingTranscript(false); setDisplayedLanguage('Original'); setUserError('');
  };

  const startRecording = async () => {
    if (disabled) { setUserError('Please sign in before recording.'); return; }
    const recordingSession = sessionUserRef.current;
    if (!isActiveSession(recordingSession)) return;
    setUserError(''); setStatusMessage('Requesting permissions for Microphone AND Screen audio...');
    audioChunksRef.current = []; resetWorkspace();
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isActiveSession(recordingSession)) { micStream.getTracks().forEach(track => track.stop()); return; }
      micStreamRef.current = micStream;
      const systemStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (!isActiveSession(recordingSession)) { systemStream.getTracks().forEach(track => track.stop()); cleanupMedia(); return; }
      systemStreamRef.current = systemStream;

      if (systemStream.getAudioTracks().length === 0) {
        cleanupMedia(); setUserError('System audio was not shared. Tick “Share tab/system audio” and try again.'); return;
      }

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const micSource = audioContext.createMediaStreamSource(micStream);
      const systemSource = audioContext.createMediaStreamSource(systemStream);
      const destination = audioContext.createMediaStreamDestination();

      micSource.connect(destination); systemSource.connect(destination);

      const selectedMimeType = ['audio/webm;codecs=opus', 'audio/webm', 'video/webm;codecs=opus', 'video/webm'].find(type => MediaRecorder.isTypeSupported?.(type));
      mediaRecorderRef.current = selectedMimeType ? new MediaRecorder(destination.stream, { mimeType: selectedMimeType }) : new MediaRecorder(destination.stream);
      recorderMimeTypeRef.current = mediaRecorderRef.current.mimeType || selectedMimeType || 'audio/webm';
      if (process.env.NODE_ENV !== 'production') console.log('Live capture MediaRecorder MIME:', recorderMimeTypeRef.current);
      mediaRecorderRef.current.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mediaRecorderRef.current.onstop = () => handleLiveRecordingStop(recordingSession);
      mediaRecorderRef.current.start();
      
      setIsRecording(true);
      setStatusMessage('🔴 Recording BOTH your mic and the meeting... Read your script!');
      systemStream.getVideoTracks()[0].onended = () => stopRecording();
    } catch (err) { console.error('Live capture failed:', err); cleanupMedia(); setUserError(err.name === 'NotAllowedError' ? 'Permission was denied. Allow microphone and screen audio, then try again.' : 'Unable to start capture. Check your microphone and browser permissions.'); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      cleanupMedia();
      setIsRecording(false);
    }
  };

  const handleLiveRecordingStop = async (recordingSession) => {
    if (!isActiveSession(recordingSession)) return;
    const mimeType = recorderMimeTypeRef.current || audioChunksRef.current.find(chunk => chunk.type)?.type || 'audio/webm';
    const recording = new Blob(audioChunksRef.current, { type: mimeType });
    if (!recording.size) { setUserError('No audio was captured. Please try recording again.'); return; }
    const formData = new FormData();
    formData.append('audio', recording, 'live-meeting.webm');
    formData.append('language', language);
    if (process.env.NODE_ENV !== 'production') console.log('Live capture upload:', { mimeType: recording.type, filename: 'live-meeting.webm', size: recording.size });
    await uploadToBackend(formData, 'live-capture.webm', recordingSession);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) { setSelectedFile(file); setMeetingTitle(file.name.replace(/\.[^/.]+$/, '')); setStatusMessage(`Selected: ${file.name}`); resetWorkspace(); }
  };

  const handleFileUpload = async () => {
    if (!selectedFile || disabled) { if (disabled) setUserError('Please sign in before transcribing.'); return; }
    const formData = new FormData(); formData.append('audio', selectedFile); formData.append('language', language);
    await uploadToBackend(formData, selectedFile.name, sessionUserRef.current);
  };

  const uploadToBackend = async (formData, filename, operationSession) => {
    if (!isActiveSession(operationSession)) return;
    setUserError(''); setStatusMessage('Processing & transcribing audio...'); setIsLoading(true);
    try {
      // Using API_URL
      const response = await fetch(`${API_BASE_URL}/api/transcribe`, { method: 'POST', body: formData });
      const data = await response.json().catch(() => ({}));
      if (!isActiveSession(operationSession)) return;
      if (response.ok) { 
        setOriginalTranscript(data.text);
        setDisplayTranscript(data.text);
        setStatusMessage('Transcription complete! Ready for summarization.'); 
        setActiveResultTab('transcript'); 
        
        const newId = crypto.randomUUID();
        setCurrentMeetingId(newId);
        await onSaveHistory({
          id: newId, title: meetingTitle.trim() || 'Untitled Meeting', originalFileName: filename, filename: filename, date: new Date().toLocaleString(),
          originalTranscript: data.text, summary: null,
          translationsCache: {}
        });
      } else if (response.status === 413) setUserError('This file is too large. Choose a file under 100 MB or split the recording.');
      else if (response.status === 400 && data.code === 'UNSUPPORTED_MEDIA') setUserError('Unsupported media. Use WEBM, MP3, MP4, WAV, or M4A.');
      else if (response.status >= 500) setUserError('The transcription service is unavailable. Please try again shortly.');
      else setUserError('Unable to transcribe this media. Check its format and try again.');
    } catch (error) { console.error('Transcription failed:', error); if (isActiveSession(operationSession)) setUserError('Unable to reach the transcription service. Check your connection and try again.'); } finally { if (isActiveSession(operationSession)) setIsLoading(false); }
  };

  const generateSummary = async (sourceTranscript = originalTranscript) => {
    // Never accept an event/callback argument: this must always serialize only text.
    const transcript = typeof sourceTranscript === 'string' ? sourceTranscript : originalTranscript;
    if (typeof transcript !== 'string' || !transcript.trim() || !currentMeetingId) { setUserError('A transcript is required before generating insights.'); return; }
    const operationSession = sessionUserRef.current;
    if (!isActiveSession(operationSession)) return;
    setUserError('');
    setStatusMessage('AI is analyzing the transcript...'); setIsSummarizing(true);
    try {
      // Using API_URL
      const response = await fetch(`${API_BASE_URL}/api/summarize`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transcript }),
      });
      const data = await response.json().catch(() => ({}));
      if (!isActiveSession(operationSession)) return;
      if (response.ok) {
        setSummary(data.summary); 
        setStatusMessage('AI Summary generated successfully!');
        setActiveResultTab('summary'); 
        
        await onUpdateHistory(currentMeetingId, { summary: data.summary });
        await onReplaceTasks(data.summary.actionItems || [], currentMeetingId, meetingTitle.trim() || 'Untitled Meeting');
      } else setUserError('Unable to generate AI insights. Please try again.');
    } catch (error) { console.error('Generate insights failed:', error); if (isActiveSession(operationSession)) setUserError('Unable to generate AI insights. Please try again.'); } finally { if (isActiveSession(operationSession)) setIsSummarizing(false); }
  };

  const handleTranslate = async () => {
    if (!originalTranscript) return;
    if (translationsCache[targetLang]) {
      setDisplayTranscript(translationsCache[targetLang]);
      setDisplayedLanguage(targetLang);
      setStatusMessage(`Loaded ${targetLang} from memory!`);
      return;
    }

    const operationSession = sessionUserRef.current;
    if (!isActiveSession(operationSession)) return;
    setUserError(''); setIsTranslating(true); setStatusMessage(`Translating transcript to ${targetLang}...`);
    try {
      // Using API_URL
      const response = await fetch(`${API_BASE_URL}/api/translate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: originalTranscript, targetLanguage: targetLang }),
      });
      const data = await response.json().catch(() => ({}));
      if (!isActiveSession(operationSession)) return;
      
      if (response.ok && data.translatedText && data.translatedText.trim() !== '') {
        setDisplayTranscript(data.translatedText);
        const newCache = { ...translationsCache, [targetLang]: data.translatedText };
        setTranslationsCache(newCache);
        setDisplayedLanguage(targetLang);
        await onUpdateHistory(currentMeetingId, { translationsCache: newCache });
        setStatusMessage('Translation successful!');
      } else {
        setUserError('Unable to translate the complete transcript. Please try again.');
      }
    } catch (error) { console.error('Translation failed:', error); if (isActiveSession(operationSession)) setUserError('Unable to translate the complete transcript. Please try again.'); }
    finally { if (isActiveSession(operationSession)) setIsTranslating(false); }
  };

  const handleRestore = () => {
    setDisplayTranscript(originalTranscript);
    setDisplayedLanguage('Original');
    setStatusMessage('Original transcription restored.');
  };

  const handleSaveEdit = async () => {
    if (!displayTranscript.trim()) { setUserError('The original transcript cannot be empty.'); return; }
    setIsEditingTranscript(false);
    setOriginalTranscript(displayTranscript); 
    setTranslationsCache({}); 
    await onUpdateHistory(currentMeetingId, { originalTranscript: displayTranscript, translationsCache: {} });
    setStatusMessage('Transcript updated successfully.');
    if (window.confirm('Do you want to regenerate the AI Insights based on your edited transcript?')) await generateSummary(displayTranscript);
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div className="glass-panel" style={{ textAlign: 'center', padding: '2rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', background: '#f3e8ff', padding: '0.6rem 1.2rem', borderRadius: '2rem', color: '#6b46c1', fontWeight: '700', marginBottom: '2rem' }}>
          <Sparkles size={18} /> KeMeet AI Studio
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <button onClick={() => { setMode('live'); setMeetingTitle('Live Meeting Capture'); resetWorkspace(); }} disabled={isRecording} className="btn-primary" style={{ background: mode === 'live' ? '#4a154b' : 'rgba(255,255,255,0.8)', color: mode === 'live' ? '#fff' : '#4a5568', border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <Mic size={18} /> Live Capture
          </button>
          <button onClick={() => { setMode('upload'); setMeetingTitle(selectedFile ? selectedFile.name.replace(/\.[^/.]+$/, '') : ''); resetWorkspace(); }} disabled={isRecording} className="btn-primary" style={{ background: mode === 'upload' ? '#4a154b' : 'rgba(255,255,255,0.8)', color: mode === 'upload' ? '#fff' : '#4a5568', border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <UploadCloud size={18} /> Upload File
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '2rem', color: '#4a5568' }}>
          <Languages size={18} />
          <select value={language} onChange={(e) => setLanguage(e.target.value)} style={{ padding: '0.6rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', background: 'rgba(255,255,255,0.9)', cursor: 'pointer', color: '#475569', fontWeight: '500' }}>
            <option value="auto">Auto-Detect Audio Language</option>
            <option value="en">English</option>
            <option value="ms">Malay</option>
            <option value="zh">Mandarin</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginBottom: '1.25rem', color: '#4a5568', flexWrap: 'wrap' }}>
          <FileText size={18} />
          <input value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} placeholder="Meeting title" aria-label="Meeting title" style={{ padding: '0.6rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', background: 'rgba(255,255,255,0.9)', color: '#475569', fontWeight: '500', minWidth: '240px' }} />
        </div>

        <div style={{ minHeight: '80px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {mode === 'live' ? (
            !isRecording ? 
              <button onClick={startRecording} disabled={isLoading || disabled} className="btn-primary" style={{ padding: '1rem 2rem', fontSize: '1.1rem', borderRadius: '2rem' }}><PlayCircle size={24} /> Start Capture</button> :
              <button onClick={stopRecording} className="btn-primary btn-danger" style={{ padding: '1rem 2rem', fontSize: '1.1rem', borderRadius: '2rem', animation: 'pulse 2s infinite' }}><Square size={24} /> Stop & Transcribe</button>
          ) : (
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', background: 'rgba(255,255,255,0.9)', border: '1px solid #cbd5e1', padding: '0.8rem 1.2rem', borderRadius: '0.75rem', fontWeight: '600', color: '#475569', transition: 'all 0.2s' }}>
                <FileText size={18} /> {selectedFile ? selectedFile.name : 'Choose File'}
                <input type="file" accept="audio/*,video/*" onChange={handleFileChange} disabled={isLoading} style={{ display: 'none' }} />
              </label>
              <button onClick={handleFileUpload} disabled={!selectedFile || isLoading || disabled} className="btn-primary" style={{ padding: '0.8rem 1.5rem' }}><UploadCloud size={20} /> Transcribe</button>
            </div>
          )}
          <p style={{ marginTop: '1.5rem', color: '#64748b', fontWeight: '500' }}>{statusMessage}</p>
          {userError && <p role="alert" style={{ margin: '0', color: '#dc2626', fontWeight: '600' }}>{userError}</p>}
        </div>
      </div>

      {originalTranscript && (
        <div className="glass-panel" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: 'rgba(255,255,255,0.5)' }}>
            <button 
              onClick={() => setActiveResultTab('summary')}
              style={{ flex: 1, padding: '16px', background: 'transparent', border: 'none', borderBottom: activeResultTab === 'summary' ? '2px solid #4a154b' : '2px solid transparent', color: activeResultTab === 'summary' ? '#4a154b' : '#64748b', fontWeight: activeResultTab === 'summary' ? '700' : '500', fontSize: '1.05rem', cursor: 'pointer', transition: 'all 0.2s' }}
            >Summary</button>
            <button 
              onClick={() => setActiveResultTab('transcript')}
              style={{ flex: 1, padding: '16px', background: 'transparent', border: 'none', borderBottom: activeResultTab === 'transcript' ? '2px solid #4a154b' : '2px solid transparent', color: activeResultTab === 'transcript' ? '#4a154b' : '#64748b', fontWeight: activeResultTab === 'transcript' ? '700' : '500', fontSize: '1.05rem', cursor: 'pointer', transition: 'all 0.2s' }}
            >Transcript</button>
          </div>

          <div style={{ padding: '2rem' }}>
            {activeResultTab === 'transcript' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {isEditingTranscript ? (
                      <button onClick={handleSaveEdit} style={{ background: '#22c55e', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer', display:'flex', gap:'4px', alignItems:'center' }}><Save size={16}/> Save Edit</button>
                    ) : (
                      <button onClick={() => setIsEditingTranscript(true)} disabled={displayedLanguage !== 'Original'} title={displayedLanguage !== 'Original' ? 'Restore Original before editing.' : ''} style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', fontWeight: '600', cursor: displayedLanguage !== 'Original' ? 'not-allowed' : 'pointer', opacity: displayedLanguage !== 'Original' ? 0.5 : 1, display:'flex', gap:'4px', alignItems:'center' }}><Edit2 size={16}/> Edit Transcript</button>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.4rem 0.6rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                    <Globe2 size={18} color="#64748b" />
                    <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} style={{ padding: '0.4rem', border: 'none', background: 'transparent', outline: 'none', fontWeight: '600', color: '#475569', cursor: 'pointer' }}>
                      <option value="English">English</option>
                      <option value="Malay">Malay</option>
                      <option value="Mandarin">Mandarin</option>
                    </select>
                    <button onClick={handleTranslate} disabled={isTranslating} style={{ background: '#4a154b', color: 'white', border: 'none', padding: '0.4rem 1rem', borderRadius: '0.5rem', fontWeight: '600', cursor: isTranslating ? 'not-allowed' : 'pointer' }}>{isTranslating ? '...' : 'Translate'}</button>
                    <button onClick={handleRestore} title="Restore Original" style={{ background: '#e2e8f0', color: '#475569', border: 'none', padding: '0.4rem', borderRadius: '0.5rem', cursor: 'pointer' }}><RotateCcw size={18} /></button>
                  </div>
                </div>
                
                <div style={{ background: 'rgba(255,255,255,0.85)', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0', minHeight: '300px', maxHeight: '500px', overflowY: 'auto', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }}>
                  {isEditingTranscript ? (
                    <textarea value={displayTranscript} onChange={(e) => setDisplayTranscript(e.target.value)} style={{ width: '100%', minHeight: '250px', border: 'none', background: 'transparent', fontSize: '1rem', fontFamily: 'inherit', outline: 'none', resize: 'vertical', lineHeight: '1.8', color: '#1e293b' }} />
                  ) : (
                    <p style={{ lineHeight: '1.8', color: '#1e293b', whiteSpace: 'pre-wrap', margin: 0 }}>{displayTranscript}</p>
                  )}
                </div>
              </div>
            )}

            {activeResultTab === 'summary' && (
              <div>
                {!summary ? (
                  <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                    <Sparkles size={40} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                    <h3 style={{ color: '#475569', marginBottom: '1.5rem' }}>No summary generated yet.</h3>
                    <button onClick={() => generateSummary()} disabled={isSummarizing || !originalTranscript} className="btn-primary" style={{ margin: '0 auto', padding: '1rem 2.5rem', fontSize: '1.1rem' }}>
                      <Sparkles size={20} /> {isSummarizing ? 'Generating AI Insights...' : 'Generate AI Summary'}
                    </button>
                  </div>
                ) : (
                  <div style={{ background: '#ffffff', borderRadius: '1rem', border: '1px solid #e2e8f0', padding: '2rem' }}>
                    <div style={{ marginBottom: '2.5rem' }}>
                      <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b', fontSize: '1.15rem', margin: '0 0 1rem 0' }}><AlignLeft size={20} color="#4a154b" /> Overview</h4>
                      <p style={{ color: '#475569', lineHeight: '1.7', margin: 0, fontSize: '1rem' }}>{summary.executiveSummary}</p>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2.5rem' }}>
                      <div>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b', fontSize: '1.15rem', margin: '0 0 1rem 0' }}><Target size={20} color="#2563eb" /> Key Decisions</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {summary.keyDecisions?.map((d, i) => (
                            <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                              <div style={{ minWidth: '6px', height: '6px', background: '#3b82f6', borderRadius: '50%', marginTop: '8px' }} />
                              <span style={{ color: '#475569', lineHeight: '1.6', fontSize: '0.95rem' }}>{typeof d === 'object' ? JSON.stringify(d) : d}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b', fontSize: '1.15rem', margin: '0 0 1rem 0' }}><CheckSquare size={20} color="#9333ea" /> Action Items</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {summary.actionItems?.map((t, i) => {
                            let safeText = t;
                            if (typeof t === 'object') { safeText = t.task || t.description || JSON.stringify(t); if (t.assignee) safeText += ` (${t.assignee})`; }
                            return (
                              <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                                <div style={{ minWidth: '16px', height: '16px', border: '2px solid #cbd5e1', borderRadius: '4px', marginTop: '3px' }} />
                                <span style={{ color: '#475569', lineHeight: '1.6', fontSize: '0.95rem' }}>{safeText}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
