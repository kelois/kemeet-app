import React, { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Profile from './pages/Profile';
import Tasks from './pages/Tasks';
import Schedule from './pages/Schedule';
import History from './pages/History';
import Groups from './pages/Groups';
import AudioRecorder from './components/AudioRecorder';
import { auth, db } from './firebase';
import { addDoc, arrayUnion, collection, doc, getDoc, getDocs, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

const asMeeting = (item) => ({ ...item, id: String(item.id || crypto.randomUUID()), title: item.title || item.meetingName || item.filename || item.fileName || 'Untitled Meeting', originalFileName: item.originalFileName || item.filename || item.fileName || '', originalTranscript: item.originalTranscript || item.transcript || item.currentTranscript || '', translationsCache: item.translationsCache || {} });
const cleanTask = (task) => ({ ...task, id: String(task.id || crypto.randomUUID()), text: typeof task.text === 'object' ? (task.text?.task || task.text?.description || 'Untitled task') : String(task.text || ''), status: ['To Do', 'In Progress', 'Done'].includes(task.status) ? task.status : 'To Do' });
const messageTimestamp = (message) => message.createdAt?.toMillis?.() ?? message.clientCreatedAt ?? 0;
const memberProfileFor = (user) => ({ uid: user.uid, displayName: user.displayName || '', photoURL: user.photoURL || '', email: user.email || '' });

function App() {
  const [currentTab, setCurrentTab] = useState('Studio'); const [currentUser, setCurrentUser] = useState(null); const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [globalTasks, setGlobalTasks] = useState([]); const [meetingHistory, setMeetingHistory] = useState([]); const [globalMeetings, setGlobalMeetings] = useState([]);
  const [groups, setGroups] = useState([]); const [groupChats, setGroupChats] = useState({}); const [sharedGroupMeetings, setSharedGroupMeetings] = useState({}); const [groupMemberProfiles, setGroupMemberProfiles] = useState({});
  const tasksRef = useRef([]); const historyRef = useRef([]); const schedulesRef = useRef([]);
  const setTasksState = (value) => { tasksRef.current = value; setGlobalTasks(value); }; const setHistoryState = (value) => { historyRef.current = value; setMeetingHistory(value); }; const setSchedulesState = (value) => { schedulesRef.current = value; setGlobalMeetings(value); };

  useEffect(() => onAuthStateChanged(auth, (user) => { setTasksState([]); setHistoryState([]); setSchedulesState([]); setGroups([]); setGroupChats({}); setSharedGroupMeetings({}); setGroupMemberProfiles({}); setCurrentUser(user); setCurrentTab((tab) => user ? tab : 'Studio'); }), []);

  useEffect(() => {
    if (!currentUser) return undefined;
    const uid = currentUser.uid; const privateRoot = doc(db, 'users', uid);
    // One-time, non-destructive migration of existing private arrays to UID-scoped collections.
    const migrate = async () => { const legacy = await getDoc(privateRoot); if (!legacy.exists() || legacy.data().privateDataMigratedAt) return; const data = legacy.data(); const batch = writeBatch(db);
      (data.history || []).forEach((item) => { const value = asMeeting(item); batch.set(doc(db, 'users', uid, 'meetings', value.id), { ...value, ownerId: uid, migratedFromLegacy: true }); });
      (data.tasks || []).forEach((item) => { const value = cleanTask(item); batch.set(doc(db, 'users', uid, 'tasks', value.id), { ...value, ownerId: uid, migratedFromLegacy: true }); });
      (data.meetings || []).forEach((item) => { const value = { ...item, id: String(item.id || crypto.randomUUID()), ownerId: uid }; batch.set(doc(db, 'users', uid, 'schedules', value.id), value); });
      batch.set(privateRoot, { privateDataMigratedAt: serverTimestamp() }, { merge: true }); await batch.commit(); };
    migrate().catch((error) => console.error('Private data migration failed:', error));
    const unsubs = [
      onSnapshot(collection(db, 'users', uid, 'tasks'), (s) => setTasksState(s.docs.map((d) => cleanTask({ ...d.data(), id: d.id }))), (e) => console.error('Task listener:', e)),
      onSnapshot(collection(db, 'users', uid, 'meetings'), (s) => setHistoryState(s.docs.map((d) => asMeeting({ ...d.data(), id: d.id })).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))), (e) => console.error('Meeting listener:', e)),
      onSnapshot(collection(db, 'users', uid, 'schedules'), (s) => setSchedulesState(s.docs.map((d) => ({ ...d.data(), id: d.id }))), (e) => console.error('Schedule listener:', e)),
    ]; return () => unsubs.forEach((unsubscribe) => unsubscribe());
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return undefined;
    const contentUnsubscribers = []; const groupQuery = query(collection(db, 'groups'), where('members', 'array-contains', currentUser.uid));
    const unsubscribeGroups = onSnapshot(groupQuery, (snapshot) => { const next = snapshot.docs.map((d) => ({ ...d.data(), id: d.id })); setGroups(next); contentUnsubscribers.splice(0).forEach((unsubscribe) => unsubscribe());
      next.forEach((group) => {
        // Keep the signed-in member's safe, group-scoped display profile current.
        setDoc(doc(db, 'groups', group.id, 'members', currentUser.uid), memberProfileFor(currentUser), { merge: true }).catch((error) => console.error('Member profile sync failed:', error));
        contentUnsubscribers.push(onSnapshot(query(collection(db, 'groups', group.id, 'messages'), orderBy('createdAt', 'asc')), (s) => {
          const messages = s.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => messageTimestamp(a) - messageTimestamp(b));
          setGroupChats((old) => ({ ...old, [group.id]: messages }));
        }));
        contentUnsubscribers.push(onSnapshot(collection(db, 'groups', group.id, 'meetings'), (s) => setSharedGroupMeetings((old) => ({ ...old, [group.id]: s.docs.map((d) => ({ ...d.data(), id: d.id })) }))));
        contentUnsubscribers.push(onSnapshot(collection(db, 'groups', group.id, 'members'), (s) => setGroupMemberProfiles((old) => ({ ...old, ...Object.fromEntries(s.docs.map((d) => [d.id, { ...d.data(), uid: d.id }])) }))));
      });
    }, (error) => console.error('Group listener:', error));
    return () => { unsubscribeGroups(); contentUnsubscribers.splice(0).forEach((unsubscribe) => unsubscribe()); };
  }, [currentUser]);

  const replaceTasks = useCallback(async (nextOrUpdater) => { if (!currentUser) return; const next = (typeof nextOrUpdater === 'function' ? nextOrUpdater(tasksRef.current) : nextOrUpdater).map(cleanTask); const existing = new Map(tasksRef.current.map((task) => [task.id, task])); const batch = writeBatch(db); next.forEach((task) => { batch.set(doc(db, 'users', currentUser.uid, 'tasks', task.id), { ...task, ownerId: currentUser.uid, updatedAt: serverTimestamp() }, { merge: true }); existing.delete(task.id); }); existing.forEach((_, id) => batch.delete(doc(db, 'users', currentUser.uid, 'tasks', id))); await batch.commit(); }, [currentUser]);
  const saveMeeting = useCallback(async (meeting) => { if (!currentUser) return; const value = asMeeting(meeting); await setDoc(doc(db, 'users', currentUser.uid, 'meetings', value.id), { ...value, ownerId: currentUser.uid, updatedAt: serverTimestamp() }, { merge: true }); }, [currentUser]);
  const updateMeeting = useCallback(async (id, fields) => { if (!currentUser) return; await updateDoc(doc(db, 'users', currentUser.uid, 'meetings', String(id)), { ...fields, updatedAt: serverTimestamp() }); if (fields.title) { const matchingTasks = await getDocs(query(collection(db, 'users', currentUser.uid, 'tasks'), where('meetingId', '==', String(id)))); const batch = writeBatch(db); matchingTasks.docs.forEach((task) => batch.update(task.ref, { meetingTitle: fields.title, meetingName: fields.title, updatedAt: serverTimestamp() })); if (!matchingTasks.empty) await batch.commit(); } }, [currentUser]);
  const replaceMeetingTasks = useCallback(async (items, meetingId, meetingTitle) => { if (!currentUser) return; const old = await getDocs(query(collection(db, 'users', currentUser.uid, 'tasks'), where('meetingId', '==', String(meetingId)))); const batch = writeBatch(db); old.docs.forEach((task) => batch.delete(task.ref)); (items || []).filter(Boolean).forEach((item) => { const ref = doc(collection(db, 'users', currentUser.uid, 'tasks')); const text = typeof item === 'object' ? item.task || item.description || item.action || 'Untitled task' : String(item); batch.set(ref, { id: ref.id, ownerId: currentUser.uid, meetingId: String(meetingId), meetingTitle, meetingName: meetingTitle, text, status: 'To Do', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }); }); await batch.commit(); }, [currentUser]);
  const deleteMeeting = useCallback(async (id) => { if (!currentUser || !window.confirm('Delete this meeting and its AI-generated tasks?')) return; const tasks = await getDocs(query(collection(db, 'users', currentUser.uid, 'tasks'), where('meetingId', '==', String(id)))); const batch = writeBatch(db); batch.delete(doc(db, 'users', currentUser.uid, 'meetings', String(id))); tasks.docs.forEach((task) => batch.delete(task.ref)); await batch.commit(); }, [currentUser]);
  const replaceSchedules = useCallback(async (nextOrUpdater) => { if (!currentUser) return; const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(schedulesRef.current) : nextOrUpdater; const existing = new Set(schedulesRef.current.map((item) => item.id)); const batch = writeBatch(db); next.forEach((item) => { const id = String(item.id || crypto.randomUUID()); existing.delete(id); batch.set(doc(db, 'users', currentUser.uid, 'schedules', id), { ...item, id, ownerId: currentUser.uid, updatedAt: serverTimestamp() }, { merge: true }); }); existing.forEach((id) => batch.delete(doc(db, 'users', currentUser.uid, 'schedules', id))); await batch.commit(); }, [currentUser]);

  const createGroup = async (name) => { if (!currentUser) throw new Error('Please sign in first.'); const groupRef = doc(collection(db, 'groups')); const prefix = name.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase() || 'KEM'; const code = `${prefix}-${crypto.getRandomValues(new Uint32Array(1))[0].toString().slice(0, 6)}`; const displayName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Member'; const batch = writeBatch(db); batch.set(groupRef, { name: name.trim(), code, ownerId: currentUser.uid, members: [currentUser.uid], memberNames: { [currentUser.uid]: displayName }, createdAt: serverTimestamp() }); batch.set(doc(db, 'groups', groupRef.id, 'members', currentUser.uid), memberProfileFor(currentUser)); batch.set(doc(db, 'groupInvites', code), { groupId: groupRef.id, createdAt: serverTimestamp() }); await batch.commit(); return groupRef.id; };
  const joinGroup = async (code) => { if (!currentUser) throw new Error('Please sign in first.'); const invite = await getDoc(doc(db, 'groupInvites', code.trim().toUpperCase())); if (!invite.exists()) throw new Error('That invite code is invalid.'); const groupId = invite.data().groupId; await updateDoc(doc(db, 'groups', groupId), { members: arrayUnion(currentUser.uid) }); await setDoc(doc(db, 'groups', groupId, 'members', currentUser.uid), memberProfileFor(currentUser)); return groupId; };
  const sendGroupMessage = async (groupId, message) => { if (!currentUser || !message.trim()) return; await addDoc(collection(db, 'groups', groupId, 'messages'), { type: 'text', content: message.trim(), senderId: currentUser.uid, senderName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Member', createdAt: serverTimestamp(), clientCreatedAt: Date.now() }); };
  const shareToGroup = async (groupId, meeting) => { if (!currentUser || !meeting.summary) return; await addDoc(collection(db, 'groups', groupId, 'messages'), { type: 'shared_insight', meetingId: meeting.id, title: meeting.title || meeting.filename || 'Untitled Meeting', summary: meeting.summary, senderId: currentUser.uid, senderName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Member', createdAt: serverTimestamp(), clientCreatedAt: Date.now() }); };
  const saveGroupMeeting = async (groupId, meeting) => { if (!currentUser || !groupId) return; await setDoc(doc(db, 'groups', groupId, 'meetings', String(meeting.id)), { ...meeting, authorId: currentUser.uid, createdAt: serverTimestamp() }, { merge: true }); };

  return <div className="app-container"><div className="global-blob-1" /><div className="global-blob-2" /><Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} /><div className="main-content"><Navbar setCurrentTab={setCurrentTab} currentTab={currentTab} currentUser={currentUser} onMenuClick={() => setIsSidebarOpen(true)} /><div className="main-scroll-area">
    <div className="tab-pane fade-in" style={{ display: currentTab === 'Studio' ? 'block' : 'none' }}><AudioRecorder sessionUserId={currentUser?.uid || null} disabled={!currentUser} onSaveHistory={saveMeeting} onUpdateHistory={updateMeeting} onReplaceTasks={replaceMeetingTasks} /></div>
    <div className="tab-pane fade-in" style={{ display: currentTab === 'History' ? 'block' : 'none' }}><History key={`history-${currentUser?.uid || 'guest'}`} historyData={meetingHistory} onDeleteHistory={deleteMeeting} onUpdateHistory={updateMeeting} onReplaceTasks={replaceMeetingTasks} groups={groups} onShareToGroup={shareToGroup} currentUser={currentUser} /></div>
    <div className="tab-pane fade-in" style={{ display: currentTab === 'Schedule' ? 'block' : 'none' }}><Schedule key={`schedule-${currentUser?.uid || 'guest'}`} meetings={globalMeetings} setMeetings={replaceSchedules} groups={groups} sharedGroupMeetings={sharedGroupMeetings} currentUser={currentUser} onSaveGroupMeeting={saveGroupMeeting} /></div>
    <div className="tab-pane fade-in" style={{ display: currentTab === 'Tasks' ? 'block' : 'none' }}><Tasks key={`tasks-${currentUser?.uid || 'guest'}`} tasks={globalTasks} setTasks={replaceTasks} /></div>
    <div className="tab-pane fade-in" style={{ display: currentTab === 'Groups' ? 'block' : 'none' }}><Groups key={`groups-${currentUser?.uid || 'guest'}`} groups={groups} chats={groupChats} sharedGroupMeetings={sharedGroupMeetings} memberProfiles={groupMemberProfiles} personalMeetings={globalMeetings} setPersonalMeetings={replaceSchedules} currentUser={currentUser} onCreateGroup={createGroup} onJoinGroup={joinGroup} onSendMessage={sendGroupMessage} /></div>
    <div className="tab-pane fade-in" style={{ display: currentTab === 'Profile' ? 'block' : 'none' }}><Profile key={`profile-${currentUser?.uid || 'guest'}`} currentUser={currentUser} /></div>
  </div></div></div>;
}
export default App;
