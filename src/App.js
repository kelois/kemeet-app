// src/App.js
import React, { useState, useEffect } from 'react';
import './App.css';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Profile from './pages/Profile';
import Tasks from './pages/Tasks'; 
import Schedule from './pages/Schedule';
import History from './pages/History'; 
import Groups from './pages/Groups'; 
import AudioRecorder from './components/AudioRecorder';

import { db, auth } from './firebase'; 
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

function App() {
  const [currentTab, setCurrentTab] = useState('Studio');
  const [currentUser, setCurrentUser] = useState(null);
  
  // ⭐ NEW: Controls the mobile sidebar
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [globalTasks, setGlobalTasks] = useState([]);
  const [meetingHistory, setMeetingHistory] = useState([]);
  const [globalMeetings, setGlobalMeetings] = useState([]); 
  
  const [groups, setGroups] = useState([]);
  const [groupChats, setGroupChats] = useState({});
  const [sharedGroupMeetings, setSharedGroupMeetings] = useState({});

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (!user) {
        setGlobalTasks([]); setMeetingHistory([]); setGlobalMeetings([]); setGroups([]); setGroupChats({}); setSharedGroupMeetings({});
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!currentUser) return; 

    // 1. LISTEN TO PRIVATE USER DATA
    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsubUser = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        
        // ⭐ THE DATA WASHER: Clean corrupted tasks from the past!
        const cleanedTasks = (data.tasks || []).map(task => {
          if (typeof task.text === 'object' && task.text !== null) {
            let safeText = task.text.task || task.text.description || JSON.stringify(task.text);
            if (task.text.assignee) safeText += ` (Assignee: ${task.text.assignee})`;
            return { ...task, text: safeText };
          }
          return task;
        });

        setGlobalTasks(cleanedTasks);
        setMeetingHistory((data.history || []).sort((a, b) => b.id - a.id));
        setGlobalMeetings(data.meetings || []);
      }
    });

    const globalDocRef = doc(db, 'global', 'shared');
    const unsubGlobal = onSnapshot(globalDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setGroups(data.groups || []);
        setGroupChats(data.chats || {});
        setSharedGroupMeetings(data.sharedMeetings || {}); 
      }
    });

    return () => { unsubUser(); unsubGlobal(); };
  }, [currentUser]);

  const updateUserFirebase = async (field, newValue) => {
    if (!currentUser) return;
    await setDoc(doc(db, 'users', currentUser.uid), { [field]: newValue }, { merge: true });
  };

  const updateGlobalFirebase = async (field, newValue) => {
    await setDoc(doc(db, 'global', 'shared'), { [field]: newValue }, { merge: true });
  };

  const updateTasks = (val) => { const newVal = typeof val === 'function' ? val(globalTasks) : val; setGlobalTasks(newVal); updateUserFirebase('tasks', newVal); };
  const updateHistory = (val) => { const newVal = typeof val === 'function' ? val(meetingHistory) : val; setMeetingHistory(newVal); updateUserFirebase('history', newVal); };
  const updateMeetings = (val) => { const newVal = typeof val === 'function' ? val(globalMeetings) : val; setGlobalMeetings(newVal); updateUserFirebase('meetings', newVal); };
  const updateGroupsList = (val) => { const newVal = typeof val === 'function' ? val(groups) : val; setGroups(newVal); updateGlobalFirebase('groups', newVal); };
  const updateGroupChats = (val) => { const newVal = typeof val === 'function' ? val(groupChats) : val; setGroupChats(newVal); updateGlobalFirebase('chats', newVal); };
  const updateSharedMeetings = (val) => { const newVal = typeof val === 'function' ? val(sharedGroupMeetings) : val; setSharedGroupMeetings(newVal); updateGlobalFirebase('sharedMeetings', newVal); };

  const handleAddAITasks = (actionItemsArray, meetingId, meetingName) => {
    if (!actionItemsArray || actionItemsArray.length === 0) return;
    const newTasks = actionItemsArray.map((item, index) => {
      let safeText = item;
      if (typeof item === 'object') {
        safeText = item.task || item.description || item.action || JSON.stringify(item);
        if (item.assignee) safeText += ` (Assignee: ${item.assignee})`;
      }
      return { id: Date.now() + index, text: safeText, status: "To Do", meetingId, meetingName };
    });
    updateTasks(prev => [...newTasks, ...prev]);
    alert(`✨ Successfully extracted ${actionItemsArray.length} tasks!`);
  };

  const handleUpdateHistory = (id, updatedFields) => {
    updateHistory(prev => prev.map(m => m.id === id ? { ...m, ...updatedFields } : m));
  };

  const handleDeleteHistory = (id) => {
    if (window.confirm("Delete this meeting history?")) {
      updateHistory(prev => prev.filter(m => m.id !== id));
      updateTasks(prev => prev.filter(t => t.meetingId !== id)); 
    }
  };

  const handleShareToGroup = (groupId, historyItem) => {
    const userName = currentUser ? (currentUser.displayName || currentUser.email.split('@')[0]) : 'Guest';
    const newMessage = {
      id: Date.now(), sender: userName, type: 'shared_insight',
      content: `Shared insights from: ${historyItem.filename}`,
      summary: historyItem.summary,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    updateGroupChats(prev => ({ ...prev, [groupId]: [...(prev[groupId] || []), newMessage] }));
    alert("✅ Successfully shared to group chat!");
  };

  return (
    <div className="app-container">
      <div className="global-blob-1" />
      <div className="global-blob-2" />
      
      {/* ⭐ Passed the sidebar states down */}
      <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="main-content">
        {/* ⭐ Passed the toggle function to Navbar */}
        <Navbar setCurrentTab={setCurrentTab} currentTab={currentTab} currentUser={currentUser} onMenuClick={() => setIsSidebarOpen(true)} />
        
        <div className="main-scroll-area">
          <div className="tab-pane fade-in" style={{ display: currentTab === 'Studio' ? 'block' : 'none' }}>
            <AudioRecorder onNewTasks={handleAddAITasks} onSaveHistory={h => updateHistory(p => [h, ...p])} onUpdateHistory={handleUpdateHistory} />
          </div>

          <div className="tab-pane fade-in" style={{ display: currentTab === 'History' ? 'block' : 'none' }}>
            <History historyData={meetingHistory} onDeleteHistory={handleDeleteHistory} onUpdateHistory={handleUpdateHistory} groups={groups} onShareToGroup={handleShareToGroup} currentUser={currentUser} />
          </div>

          <div className="tab-pane fade-in" style={{ display: currentTab === 'Schedule' ? 'block' : 'none' }}>
            <Schedule meetings={globalMeetings} setMeetings={updateMeetings} groups={groups} sharedGroupMeetings={sharedGroupMeetings} setSharedGroupMeetings={updateSharedMeetings} currentUser={currentUser} />
          </div>

          <div className="tab-pane fade-in" style={{ display: currentTab === 'Tasks' ? 'block' : 'none' }}>
            <Tasks tasks={globalTasks} setTasks={updateTasks} />
          </div>

          <div className="tab-pane fade-in" style={{ display: currentTab === 'Groups' ? 'block' : 'none' }}>
            <Groups groups={groups} setGroups={updateGroupsList} chats={groupChats} setChats={updateGroupChats} sharedGroupMeetings={sharedGroupMeetings} personalMeetings={globalMeetings} setPersonalMeetings={updateMeetings} currentUser={currentUser} />
          </div>

          <div className="tab-pane fade-in" style={{ display: currentTab === 'Profile' ? 'block' : 'none' }}>
            <Profile currentUser={currentUser} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;