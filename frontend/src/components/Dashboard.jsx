import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Mascot from './Mascot';
import { Play, Plus, Trash2, Globe, Clock, Sparkles, CheckCircle2, XCircle, AlertCircle, Award, Trophy } from 'lucide-react';

const TaskListItem = React.memo(function TaskListItem({ task, onStartTask }) {
  const isActive = task.status === 'active';
  const isPending = task.status === 'pending';
  const isDone = task.status === 'done';
  const isFailed = task.status === 'failed';

  return (
    <div
      className={`border rounded-2xl p-5 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        isActive 
          ? 'bg-brand-purple-600/10 border-brand-purple-500/40 shadow-lg shadow-brand-purple-500/5' 
          : isDone 
            ? 'bg-green-950/5 border-green-500/20 opacity-90' 
            : isFailed 
              ? 'bg-red-950/5 border-red-500/20 opacity-80' 
              : 'bg-brand-dark-900 border-slate-800 hover:border-slate-700'
      }`}
    >
      <div className="space-y-2 flex-1">
        <div className="flex items-center space-x-3">
          <h4 className={`font-bold text-lg ${isDone ? 'line-through text-slate-500' : 'text-slate-100'}`}>
            {task.taskName}
          </h4>
          
          {isDone && <span className="bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">Completed</span>}
          {isFailed && <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">Failed</span>}
          {isActive && <span className="bg-brand-purple-500/20 text-brand-purple-400 border border-brand-purple-500/30 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider animate-pulse">Running</span>}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400 text-xs font-medium">
          <span className="flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{task.startTime} ({task.duration} min)</span>
          </span>
          
          {task.links && task.links.length > 0 && (
            <span className="flex items-center space-x-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>{task.links.length} Link{task.links.length > 1 ? 's' : ''} locked</span>
            </span>
          )}

          {task.distractionStrikes > 0 && (
            <span className="flex items-center space-x-1 text-amber-500 font-bold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{task.distractionStrikes} Strike{task.distractionStrikes > 1 ? 's' : ''}</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isPending && (
          <button
            onClick={() => onStartTask(task.taskId)}
            className="px-5 py-2.5 bg-brand-purple-600 hover:bg-brand-purple-500 text-white font-bold rounded-xl transition-all shadow-md flex items-center space-x-2 active:scale-95 text-sm"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Start Focus</span>
          </button>
        )}
        
        {isActive && (
          <span className="px-4 py-2 bg-brand-orange-500/10 border border-brand-orange-500/20 text-brand-orange-400 rounded-xl text-xs font-bold animate-pulse">
            Running in Widget
          </span>
        )}
      </div>
    </div>
  );
});

export default function Dashboard({ todayDay, dayStarted, onDayStarted, onEnterFocus, apiBase }) {
  // Helper to get local time string "HH:MM"
  const getCurrentTimeStr = (offsetMinutes = 0) => {
    const now = new Date();
    if (offsetMinutes > 0) {
      now.setMinutes(now.getMinutes() + offsetMinutes);
    }
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  };

  // Modal state
  const [showStartDayModal, setShowStartDayModal] = useState(false);
  const [tasksInput, setTasksInput] = useState([
    { taskName: '', startTime: getCurrentTimeStr(5), duration: 30, links: [], aiSuggestions: [], aiLoading: false }
  ]);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AI Task structuring states
  const [rawTextInput, setRawTextInput] = useState('');
  const [isStructuring, setIsStructuring] = useState(false);

  // Single task addition states (Add task anytime)
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [singleTaskInput, setSingleTaskInput] = useState({
    taskName: '',
    startTime: '12:00',
    duration: 30,
    links: [],
    aiSuggestions: [],
    aiLoading: false
  });
  const [singleFormError, setSingleFormError] = useState('');
  const [isSingleSubmitting, setIsSingleSubmitting] = useState(false);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // Fetch Leaderboard on mount
  useEffect(() => {
    fetchLeaderboard();
  }, [todayDay]);

  // Enforce 5-minute start policy for pending tasks
  useEffect(() => {
    if (!dayStarted || !todayDay) return;

    const checkAutoFails = async () => {
      const now = new Date();
      const currentH = now.getHours();
      const currentM = now.getMinutes();
      const currentTotalMinutes = currentH * 60 + currentM;

      let stateChanged = false;

      for (const task of todayDay.tasks) {
        if (task.status === 'pending') {
          const [startH, startM] = task.startTime.split(':').map(Number);
          const startTotalMinutes = startH * 60 + startM;

          // If current local time is more than 5 minutes past scheduled start time
          if (currentTotalMinutes > startTotalMinutes + 5) {
            try {
              const localDate = getLocalDateString();
              await axios.post(`${apiBase}/day/task/${task.taskId}/fail`, {
                date: localDate,
                strikes: 0
              });
              stateChanged = true;
              console.log(`[Policy Enforcement] Auto-failed task "${task.taskName}" due to 5-minute start delay.`);
            } catch (err) {
              console.error('Error auto-failing late task:', err);
            }
          }
        }
      }

      if (stateChanged) {
        onDayStarted(); // Refresh state from API
      }
    };

    // Run check immediately on load/refresh
    checkAutoFails();

    // Check periodically every 20 seconds
    const interval = setInterval(checkAutoFails, 20000);
    return () => clearInterval(interval);
  }, [dayStarted, todayDay]);

  const fetchLeaderboard = async () => {
    setLeaderboardLoading(true);
    try {
      const localDate = getLocalDateString();
      const res = await axios.get(`${apiBase}/user/friends?date=${localDate}`);
      setLeaderboard(res.data);
    } catch (err) {
      console.error('Error loading friends leaderboard:', err);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  // Initialize single task form time to current time + 5 minutes
  useEffect(() => {
    if (showAddTaskModal) {
      const now = new Date();
      now.setMinutes(now.getMinutes() + 5);
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      setSingleTaskInput({
        taskName: '',
        startTime: `${h}:${m}`,
        duration: 30,
        links: [],
        aiSuggestions: [],
        aiLoading: false
      });
      setSingleFormError('');
    }
  }, [showAddTaskModal]);

  // Fetch AI suggestions for single task
  const fetchSingleAISuggestions = async () => {
    const taskName = singleTaskInput.taskName;
    if (!taskName.trim()) return;

    setSingleTaskInput(prev => ({ ...prev, aiLoading: true }));

    try {
      const res = await axios.post(`${apiBase}/ai/suggest-links`, { taskName });
      const suggestions = res.data.suggestions || [];
      setSingleTaskInput(prev => ({
        ...prev,
        aiSuggestions: suggestions,
        aiLoading: false
      }));
    } catch (err) {
      console.error('Error fetching suggestions:', err);
      setSingleTaskInput(prev => ({ ...prev, aiLoading: false }));
    }
  };

  // Toggle suggested link in single task
  const toggleSingleSuggestedLink = (suggestion) => {
    const isAdded = singleTaskInput.links.some(l => l.url === suggestion.url);
    const updatedLinks = isAdded
      ? singleTaskInput.links.filter(l => l.url !== suggestion.url)
      : [...singleTaskInput.links, suggestion];
    
    setSingleTaskInput(prev => ({ ...prev, links: updatedLinks }));
  };

  // Handle single task input change
  const handleSingleInputChange = (field, value) => {
    setSingleTaskInput(prev => ({ ...prev, [field]: value }));
  };

  // Submit single task
  const handleAddSingleTaskSubmit = async (e) => {
    e.preventDefault();
    setSingleFormError('');

    if (!singleTaskInput.taskName.trim() || !singleTaskInput.startTime || !singleTaskInput.duration) {
      setSingleFormError('Please fill out all fields.');
      return;
    }

    // Time validation (must be in the future)
    const now = new Date();
    const currentH = now.getHours();
    const currentM = now.getMinutes();
    const currentTotalMinutes = currentH * 60 + currentM;

    const [h, m] = singleTaskInput.startTime.split(':').map(Number);
    if ((h * 60 + m) < currentTotalMinutes) {
      const timeStr = String(currentH).padStart(2, '0') + ':' + String(currentM).padStart(2, '0');
      setSingleFormError(`Task start time must be in the future (after ${timeStr}).`);
      return;
    }

    setIsSingleSubmitting(true);
    try {
      const localDate = getLocalDateString();
      await axios.post(`${apiBase}/day/task/add`, {
        date: localDate,
        taskName: singleTaskInput.taskName,
        startTime: singleTaskInput.startTime,
        duration: Number(singleTaskInput.duration),
        links: singleTaskInput.links
      });
      setShowAddTaskModal(false);
      onDayStarted(); // Reload day data
    } catch (err) {
      console.error('Error adding single task:', err);
      setSingleFormError(err.response?.data?.message || 'Failed to add task.');
    } finally {
      setIsSingleSubmitting(false);
    }
  };

  // Call backend to structure raw daily text into formatted tasks
  const handleAIStructureTasks = async () => {
    if (!rawTextInput.trim()) return;
    setIsStructuring(true);
    setFormError('');
    try {
      const localTime = getCurrentTimeStr();
      const res = await axios.post(`${apiBase}/ai/structure-tasks`, {
        rawText: rawTextInput,
        currentTime: localTime
      });
      
      if (res.data && Array.isArray(res.data.tasks)) {
        setTasksInput(res.data.tasks.map(t => ({
          taskName: t.taskName,
          startTime: t.startTime,
          duration: t.duration,
          links: [],
          aiSuggestions: [],
          aiLoading: false
        })));
      }
    } catch (err) {
      console.error('Error structuring tasks:', err);
      setFormError('Failed to structure tasks using AI. You can still input them manually.');
    } finally {
      setIsStructuring(false);
    }
  };

  // Add a task row in the plan form
  const handleAddTaskRow = () => {
    // Propose start time based on last task end time + some gap
    let nextTime = getCurrentTimeStr(5);
    if (tasksInput.length > 0) {
      const lastTask = tasksInput[tasksInput.length - 1];
      if (lastTask.startTime) {
        const [hours, minutes] = lastTask.startTime.split(':').map(Number);
        const totalMinutes = hours * 60 + minutes + Number(lastTask.duration || 30) + 15; // 15 mins gap
        
        const now = new Date();
        const currentTotal = now.getHours() * 60 + now.getMinutes();
        const targetMinutes = Math.max(totalMinutes, currentTotal + 5);

        const nextH = String(Math.floor(targetMinutes / 60) % 24).padStart(2, '0');
        const nextM = String(targetMinutes % 60).padStart(2, '0');
        nextTime = `${nextH}:${nextM}`;
      }
    }
    setTasksInput([
      ...tasksInput,
      { taskName: '', startTime: nextTime, duration: 30, links: [], aiSuggestions: [], aiLoading: false }
    ]);
  };

  // Delete a task row
  const handleDeleteTaskRow = (index) => {
    if (tasksInput.length === 1) return;
    setTasksInput(tasksInput.filter((_, idx) => idx !== index));
  };

  // Handle inputs in the plan form
  const handleInputChange = (index, field, value) => {
    const updated = [...tasksInput];
    updated[index][field] = value;
    setTasksInput(updated);
  };

  // Call AI suggestions for a task
  const fetchAISuggestions = async (index) => {
    const taskName = tasksInput[index].taskName;
    if (!taskName.trim()) return;

    const updated = [...tasksInput];
    updated[index].aiLoading = true;
    setTasksInput(updated);

    try {
      const res = await axios.post(`${apiBase}/ai/suggest-links`, { taskName });
      const suggestions = res.data.suggestions || [];
      
      const resUpdated = [...tasksInput];
      resUpdated[index].aiSuggestions = suggestions;
      resUpdated[index].aiLoading = false;
      setTasksInput(resUpdated);
    } catch (err) {
      console.error('Error fetching suggestions:', err);
      const errUpdated = [...tasksInput];
      errUpdated[index].aiLoading = false;
      setTasksInput(errUpdated);
    }
  };

  // Toggle adding suggested link
  const toggleSuggestedLink = (taskIndex, suggestion) => {
    const updated = [...tasksInput];
    const isAdded = updated[taskIndex].links.some(l => l.url === suggestion.url);
    
    if (isAdded) {
      updated[taskIndex].links = updated[taskIndex].links.filter(l => l.url !== suggestion.url);
    } else {
      updated[taskIndex].links.push(suggestion);
    }
    setTasksInput(updated);
  };

  // Submit day configuration
  const handleStartDaySubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    // Validations
    const invalidTask = tasksInput.some(t => !t.taskName.trim() || !t.startTime || !t.duration);
    if (invalidTask) {
      setFormError('Please fill out all fields for all tasks.');
      return;
    }

    // Time validation (must be in the future)
    const now = new Date();
    const currentH = now.getHours();
    const currentM = now.getMinutes();
    const currentTotalMinutes = currentH * 60 + currentM;

    const hasPastTask = tasksInput.some(t => {
      const [h, m] = t.startTime.split(':').map(Number);
      return (h * 60 + m) < currentTotalMinutes;
    });

    if (hasPastTask) {
      const timeStr = String(currentH).padStart(2, '0') + ':' + String(currentM).padStart(2, '0');
      setFormError(`All tasks must start in the future (after current local time: ${timeStr}).`);
      return;
    }

    setIsSubmitting(true);
    try {
      const localDate = getLocalDateString();
      await axios.post(`${apiBase}/day/start`, {
        date: localDate,
        tasks: tasksInput.map(t => ({
          taskName: t.taskName,
          startTime: t.startTime,
          duration: Number(t.duration),
          links: t.links
        }))
      });
      setShowStartDayModal(false);
      onDayStarted(); // Refresh parent day details
    } catch (err) {
      console.error('Error starting day:', err);
      setFormError(err.response?.data?.message || 'Failed to initialize the day. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Trigger ending the day manually
  const handleEndDayManually = async () => {
    if (!window.confirm('Are you sure you want to end the day early? Remaining active/pending tasks will be marked as failed.')) return;
    try {
      const localDate = getLocalDateString();
      const res = await axios.post(`${apiBase}/day/end`, { date: localDate });
      onDayStarted(); // Refresh dashboard state
    } catch (err) {
      console.error('Error ending day:', err);
    }
  };

  // Helper date format
  const getLocalDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Sidebar Focus Widget states
  const [timeLeft, setTimeLeft] = useState(0);
  const [isBufferActive, setIsBufferActive] = useState(false);
  const [bufferTimeLeft, setBufferTimeLeft] = useState(20 * 60);

  const activeTask = todayDay?.tasks?.find(t => t.status === 'active');

  // Trigger task activation
  const handleStartTask = async (taskId) => {
    try {
      const localDate = getLocalDateString();
      await axios.post(`${apiBase}/day/task/${taskId}/start`, { date: localDate });
      
      // Initialize local storage countdown target
      const task = todayDay?.tasks?.find(t => t.taskId === taskId);
      const duration = task ? task.duration : 30;
      const targetTime = Date.now() + duration * 60 * 1000;
      localStorage.setItem(`task_target_${taskId}`, String(targetTime));
      localStorage.removeItem(`task_buffer_target_${taskId}`);
      
      onDayStarted(); // Refresh data
    } catch (err) {
      console.error('Error starting task:', err);
    }
  };

  // Complete active task
  const handleCompleteTask = async (taskId) => {
    try {
      const localDate = getLocalDateString();
      await axios.post(`${apiBase}/day/task/${taskId}/complete`, { date: localDate });
      
      // Clean up local storage
      localStorage.removeItem(`task_target_${taskId}`);
      localStorage.removeItem(`task_buffer_target_${taskId}`);
      
      onDayStarted(); // Refresh data
    } catch (err) {
      console.error('Error completing task:', err);
    }
  };

  // Fail active task
  const handleFailTask = async (taskId) => {
    try {
      const localDate = getLocalDateString();
      await axios.post(`${apiBase}/day/task/${taskId}/fail`, { date: localDate, strikes: 0 });
      
      // Clean up local storage
      localStorage.removeItem(`task_target_${taskId}`);
      localStorage.removeItem(`task_buffer_target_${taskId}`);
      
      onDayStarted(); // Refresh data
    } catch (err) {
      console.error('Error failing task:', err);
    }
  };

  // Auto-fail task when buffer expires
  const handleAutoFailTask = async (taskId) => {
    try {
      const localDate = getLocalDateString();
      await axios.post(`${apiBase}/day/task/${taskId}/fail`, { date: localDate, strikes: 0 });
      
      localStorage.removeItem(`task_target_${taskId}`);
      localStorage.removeItem(`task_buffer_target_${taskId}`);
      
      onDayStarted(); // Refresh data
    } catch (err) {
      console.error('Error auto-failing task:', err);
    }
  };

  // Extend duration of active task
  const handleExtendTask = async (minutes) => {
    if (!activeTask) return;
    try {
      const localDate = getLocalDateString();
      await axios.post(`${apiBase}/day/task/${activeTask.taskId}/extend`, {
        date: localDate,
        minutes
      });
      
      // Update local storage target time by adding minutes
      const localStorageKey = `task_target_${activeTask.taskId}`;
      const currentTarget = Number(localStorage.getItem(localStorageKey) || Date.now());
      localStorage.setItem(localStorageKey, String(currentTarget + minutes * 60 * 1000));
      
      // Clear buffer target if active
      localStorage.removeItem(`task_buffer_target_${activeTask.taskId}`);
      setIsBufferActive(false);

      onDayStarted(); // Reload data
    } catch (err) {
      console.error('Error extending task:', err);
    }
  };

  // Timer Effect
  useEffect(() => {
    if (!activeTask) {
      setTimeLeft(0);
      setIsBufferActive(false);
      return;
    }

    const localStorageKey = `task_target_${activeTask.taskId}`;
    const localStorageBufferKey = `task_buffer_target_${activeTask.taskId}`;
    
    const updateTimer = () => {
      let target = localStorage.getItem(localStorageKey);
      if (!target) {
        const newTarget = Date.now() + activeTask.duration * 60 * 1000;
        localStorage.setItem(localStorageKey, String(newTarget));
        target = newTarget;
      }

      const diff = Math.floor((Number(target) - Date.now()) / 1000);
      if (diff > 0) {
        setTimeLeft(diff);
        setIsBufferActive(false);
      } else {
        setTimeLeft(0);
        setIsBufferActive(true);
        
        let bufferTarget = localStorage.getItem(localStorageBufferKey);
        if (!bufferTarget) {
          const newBufferTarget = Date.now() + 20 * 60 * 1000; // 20 mins buffer
          localStorage.setItem(localStorageBufferKey, String(newBufferTarget));
          bufferTarget = newBufferTarget;
        }
        
        const bufferDiff = Math.floor((Number(bufferTarget) - Date.now()) / 1000);
        if (bufferDiff > 0) {
          setBufferTimeLeft(bufferDiff);
        } else {
          setBufferTimeLeft(0);
          handleAutoFailTask(activeTask.taskId);
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeTask]);

  // Format time helper (seconds -> MM:SS)
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Calculate stats & Mascot expressions
  const tasks = todayDay?.tasks || [];
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const failedTasks = tasks.filter(t => t.status === 'failed').length;

  const getLeaderboardData = () => {
    const cachedUser = localStorage.getItem('user');
    const user = cachedUser ? JSON.parse(cachedUser) : null;
    
    const me = todayDay ? {
      _id: todayDay.userId,
      name: user ? `${user.name} (You)` : 'You',
      streak: user ? user.streak : 0,
      tasks: todayDay.tasks,
      isMe: true
    } : null;

    // Filter out duplicates if any
    const friends = leaderboard.filter(f => f._id !== todayDay?.userId);
    
    const data = me ? [me, ...friends] : friends;
    
    // Sort racers in descending order of streaks
    data.sort((a, b) => b.streak - a.streak);
    
    return data;
  };

  // Mascot expression evaluator
  const getMascotExpression = () => {
    if (!dayStarted) return 'idle';
    
    const allEnded = tasks.every(t => t.status === 'done' || t.status === 'failed');
    if (allEnded) {
      return todayDay?.dayStatus === 'success' ? 'eod_success' : 'eod_partial';
    }
    
    if (failedTasks > 0) return 'failed';

    const hasStrikes = tasks.some(t => t.distractionStrikes > 0);
    if (hasStrikes) return 'sweating';

    if (completedTasks > 0) return 'celebrate';

    return 'idle';
  };

  // Render a progress line (SVG nodes or connected dots) for any user's task list
  const renderProgressLine = (userTasks, size = 'normal', isSelf = false) => {
    if (!userTasks || userTasks.length === 0) {
      return <div className="text-xs text-slate-500 italic">No tasks planned</div>;
    }

    const isLarge = size === 'normal';
    const total = userTasks.length;
    
    // Find how many completed for the width of progress line
    const doneCount = userTasks.filter(t => t.status === 'done').length;
    const progressPercent = total > 0 ? (doneCount / total) * 100 : 0;

    return (
      <div className={`relative flex items-center justify-between w-full z-0 ${isLarge ? 'px-6 py-8' : 'px-2 py-4'}`}>
        {/* Background connector line */}
        <div className={`absolute top-1/2 -translate-y-1/2 left-6 right-6 h-[3px] bg-slate-800 z-0`}></div>
        
        {/* Dynamic completed connector line */}
        <div 
          className={`absolute top-1/2 -translate-y-1/2 left-6 h-[3px] bg-gradient-to-r from-brand-purple-500 to-brand-orange-500 z-0 transition-all duration-700`}
          style={{ width: `calc(${progressPercent}% - ${progressPercent > 90 ? '48px' : '24px'})` }}
        ></div>



        {/* Task Nodes */}
        {userTasks.map((t, idx) => {
          let nodeColor = 'bg-slate-800 border-slate-700';
          let icon = null;
          let pulse = '';

          if (t.status === 'done') {
            nodeColor = 'bg-gradient-to-tr from-green-500 to-emerald-600 border-emerald-400 text-white';
          } else if (t.status === 'failed') {
            nodeColor = 'bg-gradient-to-tr from-red-600 to-rose-700 border-rose-500 text-white animate-shake';
          } else if (t.status === 'active') {
            nodeColor = 'bg-brand-purple-600 border-brand-purple-400 text-white';
            pulse = 'ring-4 ring-brand-purple-500/30 animate-pulse';
          }

          return (
            <div key={idx} className="flex flex-col items-center z-10 relative group">
              {/* Tooltip on hover */}
              {isLarge && (
                <div className="absolute bottom-full mb-3 hidden group-hover:flex flex-col items-center bg-slate-900 border border-slate-700 p-2.5 rounded-xl text-xs w-48 shadow-2xl z-50 transition-opacity">
                  <div className="font-bold truncate w-full text-center text-slate-100">{t.taskName}</div>
                  <div className="flex items-center space-x-2 text-slate-400 mt-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{t.startTime} ({t.duration}m)</span>
                  </div>
                  <span className={`mt-1.5 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                    t.status === 'done' ? 'bg-green-500/10 text-green-400' :
                    t.status === 'failed' ? 'bg-red-500/10 text-red-400' :
                    t.status === 'active' ? 'bg-brand-purple-500/10 text-brand-purple-400' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {t.status}
                  </span>
                </div>
              )}

              {/* Node Circle */}
              <div className={`rounded-full flex items-center justify-center font-bold select-none transition-all duration-300 relative ${pulse} ${
                isLarge 
                  ? 'w-10 h-10 border-2 text-sm cursor-pointer' 
                  : 'w-6 h-6 border text-[9px]'
              } ${nodeColor}`}>
                {t.status === 'done' ? '✓' : t.status === 'failed' ? '✕' : idx + 1}
                
                {/* Racer Car sitting directly underneath circle */}
                {doneCount === idx && (
                  <div 
                    className={`absolute left-1/2 -translate-x-1/2 select-none pointer-events-none z-20 animate-bounce ${
                      isLarge ? 'text-2xl top-12' : 'text-sm top-7'
                    }`}
                    style={{ filter: 'drop-shadow(0 0 6px rgba(249, 115, 22, 0.6))' }}
                  >
                    🏎️
                  </div>
                )}
              </div>

              {/* Mini Label underneath for large display */}
              {isLarge && (
                <span className="text-[10px] text-slate-400 font-semibold mt-2 max-w-[70px] truncate text-center">
                  {t.taskName}
                </span>
              )}
            </div>
          );
        })}

        {/* EOD Final node */}
        <div className="flex flex-col items-center z-10 relative">
          <div className={`rounded-full flex items-center justify-center font-black select-none border-2 relative ${
            isLarge ? 'w-12 h-12 text-[10px] px-1' : 'w-7 h-7 text-[8px]'
          } ${
            userTasks.every(t => t.status === 'done' || t.status === 'failed')
              ? userTasks.every(t => t.status === 'done')
                ? 'bg-gradient-to-tr from-yellow-400 to-amber-500 border-yellow-300 text-slate-900 animate-bounce'
                : 'bg-slate-800 border-slate-700 text-slate-400'
              : 'bg-slate-950 border-slate-800 text-slate-500'
          }`}>
            EOD
            
            {/* Finished flag sitting directly underneath EOD circle when doneCount === total */}
            {doneCount === total && (
              <div 
                className={`absolute left-1/2 -translate-x-1/2 select-none pointer-events-none z-20 animate-bounce ${
                  isLarge ? 'text-2xl top-14' : 'text-sm top-8'
                }`}
                style={{ filter: 'drop-shadow(0 0 6px rgba(234, 179, 8, 0.6))' }}
              >
                🏁
              </div>
            )}
          </div>
          {isLarge && <span className="text-[10px] text-slate-500 font-bold mt-2">Finish</span>}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      {/* Left Column: Mascot & Main status */}
      <div className="lg:col-span-2 space-y-8">
        
        {/* Top Status Card */}
        <div className="bg-brand-dark-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl flex flex-col md:flex-row items-center md:items-start gap-8 relative overflow-hidden transition-all duration-300 hover:border-brand-purple-500/40 hover:shadow-[0_0_30px_rgba(168,85,247,0.15)]">
          {/* Glowing background */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-brand-purple-500/5 rounded-full blur-3xl"></div>
          
          <div className="flex-shrink-0 flex flex-col items-center">
            <Mascot state={getMascotExpression()} size={160} />
            <span className="mt-4 font-extrabold text-sm uppercase tracking-widest text-brand-orange-500 bg-brand-orange-500/10 px-3 py-1 rounded-full animate-pulse">
              {getMascotExpression() === 'idle' && 'GLOW: IDLE'}
              {getMascotExpression() === 'sweating' && 'GLOW: NERVOUS'}
              {getMascotExpression() === 'failed' && 'GLOW: DISTRACTED'}
              {getMascotExpression() === 'celebrate' && 'GLOW: PUMPED'}
              {getMascotExpression() === 'eod_success' && 'GLOW: CHAMPION!'}
              {getMascotExpression() === 'eod_partial' && 'GLOW: DONE'}
            </span>
          </div>

          <div className="flex-1 space-y-4 text-center md:text-left w-full">
            <h2 className="text-3xl font-black tracking-tight">
              {!dayStarted ? "Ready for Today's Race?" : "Today's Progress"}
            </h2>
            <p className="text-slate-400 text-sm max-w-lg">
              {!dayStarted 
                ? "Set up your checklist, parse your raw tasks using the AI Wizard, and begin your daily race. Defend your streak from failures!"
                : "Focus session is active. Track your countdown clock inside the sidebar widget. Finish your tasks on time to advance along the race track!"}
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
              {!dayStarted ? (
                <button
                  onClick={() => setShowStartDayModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 hover:from-brand-purple-500 hover:to-brand-orange-500 text-white font-bold rounded-2xl transition-all shadow-lg hover:shadow-brand-purple-500/25 active:scale-95 flex items-center space-x-2.5"
                >
                  <Plus className="w-5 h-5" />
                  <span>Start My Day</span>
                </button>
              ) : (
                <>
                  <div className="text-xs bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-slate-300 font-semibold">
                    Completed: <span className="text-green-400 font-bold">{completedTasks}</span> / {totalTasks}
                  </div>
                  {failedTasks > 0 && (
                    <div className="text-xs bg-red-950/20 border border-red-500/30 px-3 py-1.5 rounded-xl text-red-400 font-semibold">
                      Failed: <span className="font-bold">{failedTasks}</span>
                    </div>
                  )}
                  {/* End Day early button if tasks not completed */}
                  {!tasks.every(t => t.status === 'done' || t.status === 'failed') && (
                    <button
                      onClick={handleEndDayManually}
                      className="px-4 py-1.5 bg-slate-800 hover:bg-red-950/40 border border-slate-700 hover:border-red-500/30 text-slate-300 hover:text-red-400 text-xs font-bold rounded-xl transition-all"
                    >
                      End Day Early
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Progress Line visualization */}
        {dayStarted && (
          <div className="bg-brand-dark-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl transition-all duration-300 hover:border-brand-orange-500/30 hover:shadow-[0_0_30px_rgba(249,115,22,0.1)]">
            <h3 className="text-lg font-bold tracking-tight mb-4 flex items-center space-x-2">
              <Award className="w-5 h-5 text-brand-orange-500" />
              <span>Visual Race Route</span>
            </h3>
            {renderProgressLine(tasks, 'normal', true)}
          </div>
        )}

        {/* Active Task List */}
        {dayStarted && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xl font-bold tracking-tight">Today's Schedule</h3>
              <button
                onClick={() => setShowAddTaskModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 hover:from-brand-purple-500 hover:to-brand-orange-500 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-95 flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Task</span>
              </button>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              {tasks.map((task) => (
                <TaskListItem
                  key={task.taskId}
                  task={task}
                  onStartTask={handleStartTask}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Leaderboard */}
      <div className="space-y-6">
        {/* Active Task Focus Widget */}
        {dayStarted && activeTask && (
          <div className="bg-brand-dark-900 border-2 border-brand-purple-500/50 rounded-3xl p-6 shadow-2xl relative overflow-hidden space-y-5 animate-fade-in transition-all duration-300 hover:border-brand-purple-400 hover:shadow-[0_0_35px_rgba(168,85,247,0.25)]">
            {/* Pulsing indicator */}
            <div className="absolute top-4 right-4 flex items-center space-x-1.5">
              <span className="w-2 bg-brand-orange-500 h-2 rounded-full animate-ping"></span>
              <span className="text-[10px] font-bold text-brand-orange-400 uppercase tracking-wider">LIVE WORK SESSION</span>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">CURRENT ACTIVE TASK</span>
              <h3 className="text-xl font-extrabold text-white tracking-tight">{activeTask.taskName}</h3>
            </div>

            {/* Giant Countdown Clock */}
            <div className="text-center bg-brand-dark-950 border border-slate-850 rounded-2xl py-6 space-y-1">
              <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                {isBufferActive ? '⚠️ finish buffer time left' : 'focus time remaining'}
              </span>
              <div className={`text-5xl font-black font-mono tracking-tighter ${
                isBufferActive ? 'text-red-500 animate-pulse' : 'text-slate-100'
              }`}>
                {isBufferActive ? formatTime(bufferTimeLeft) : formatTime(timeLeft)}
              </div>
            </div>

            {/* Extend Buttons */}
            <div className="space-y-2">
              <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider">Need more time? Extend duration:</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleExtendTask(5)}
                  className="py-2 bg-slate-800 hover:bg-slate-755 text-slate-250 border border-slate-750 rounded-xl text-xs font-bold transition-all active:scale-95"
                >
                  +5 Minutes
                </button>
                <button
                  type="button"
                  onClick={() => handleExtendTask(10)}
                  className="py-2 bg-slate-800 hover:bg-slate-755 text-slate-255 border border-slate-750 rounded-xl text-xs font-bold transition-all active:scale-95"
                >
                  +10 Minutes
                </button>
              </div>
            </div>

            {/* Finish/Fail Actions */}
            <div className="flex items-center gap-3 pt-2 border-t border-slate-850">
              <button
                type="button"
                onClick={() => handleFailTask(activeTask.taskId)}
                className="flex-1 py-2.5 bg-red-950/20 hover:bg-red-950/40 border border-red-500/20 hover:border-red-500/40 text-red-400 font-bold rounded-xl text-xs transition-all active:scale-95 flex items-center justify-center space-x-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Fail Task</span>
              </button>
              <button
                type="button"
                onClick={() => handleCompleteTask(activeTask.taskId)}
                className="flex-1 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold rounded-xl text-xs transition-all shadow-md active:scale-95 flex items-center justify-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Finish Task</span>
              </button>
            </div>
          </div>
        )}

        <div className="bg-brand-dark-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6 transition-all duration-300 hover:border-brand-purple-500/30 hover:shadow-[0_0_30px_rgba(168,85,247,0.12)]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="text-xl font-bold tracking-tight flex items-center space-x-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>Friends Leaderboard</span>
            </h3>
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Friends Race</span>
          </div>

          {leaderboardLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-6 h-6 border-2 border-brand-orange-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs text-slate-500">Checking feeds...</span>
            </div>
          ) : getLeaderboardData().length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs italic space-y-2">
              <p>No active racers today.</p>
              <p className="text-[9px] text-slate-600 font-bold">Go to the Friends tab to discover & add friends to compare streaks!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {getLeaderboardData().map((item, index) => {
                const isMe = item.isMe;
                
                return (
                  <div key={index} className={`p-4 rounded-2xl border transition-all ${
                    isMe 
                      ? 'bg-brand-purple-600/5 border-brand-purple-500/30' 
                      : 'bg-brand-dark-950 border-slate-800/80'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2.5">
                        <span className={`text-xs font-black w-5 h-5 flex items-center justify-center rounded ${
                          index === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                          index === 1 ? 'bg-slate-400/20 text-slate-300' :
                          index === 2 ? 'bg-amber-600/20 text-amber-500' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {index + 1}
                        </span>
                        
                        <span className={`text-sm font-bold truncate max-w-[120px] ${isMe ? 'text-brand-purple-400' : 'text-slate-200'}`}>
                          {item.name}
                        </span>
                      </div>

                      <span className="text-xs font-bold text-slate-400 flex items-center space-x-1">
                        <span className="text-brand-orange-500">🔥</span>
                        <span>{item.streak}</span>
                      </span>
                    </div>

                    {/* Miniature Progress Line for this user */}
                    {renderProgressLine(item.tasks, 'mini')}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal Backdrop / Wizard to Start Day */}
      {showStartDayModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-brand-dark-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-3xl w-full shadow-2xl relative my-8">
            <h3 className="text-2xl font-black mb-1">Plan Your Race</h3>
            <p className="text-slate-400 text-xs mb-6">
              Create your list of tasks. Input them manually below or use the AI Wizard to parse your day automatically.
            </p>

            {/* AI Task Parser wizard */}
            <div className="bg-brand-dark-950 p-5 rounded-2xl border border-slate-800 space-y-4 mb-6">
              <h4 className="font-bold text-sm text-brand-orange-500 flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4" />
                <span>AI Task Parser Wizard</span>
              </h4>
              <p className="text-[11px] text-slate-400">
                Paste your raw, unstructured plan below (e.g. "code auth at 11:30 for 45m, then review PRs at 1pm, gym at 5pm"). The AI will automatically separate, schedule, and sort the tasks chronologically for you!
              </p>
              <label htmlFor="ai-raw-text" className="sr-only">Raw schedule text description</label>
              <textarea
                id="ai-raw-text"
                value={rawTextInput}
                onChange={(e) => setRawTextInput(e.target.value)}
                placeholder="e.g. Code auth at 11:30 for 45m, review PRs at 1pm, gym at 5pm for 1h"
                rows="3"
                className="w-full bg-brand-dark-900 border border-slate-850 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors placeholder:text-slate-600"
              />
              <button
                type="button"
                onClick={handleAIStructureTasks}
                disabled={isStructuring || !rawTextInput.trim()}
                className="w-full py-2.5 bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 hover:from-brand-purple-500 hover:to-brand-orange-500 text-white font-bold rounded-xl text-xs transition-all shadow-md disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {isStructuring ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Structuring daily timeline...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Structure Daily Timeline with AI</span>
                  </>
                )}
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-red-400 text-xs font-bold">
                {formError}
              </div>
            )}

            <form onSubmit={handleStartDaySubmit} className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
              {tasksInput.map((row, index) => (
                <div key={index} className="p-4 bg-brand-dark-950 rounded-2xl border border-slate-800 space-y-4 relative">
                  
                  {/* Row Header with Delete button */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Task #{index + 1}</span>
                    {tasksInput.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTaskRow(index)}
                        className="text-slate-500 hover:text-red-400 p-1 rounded-lg transition-colors"
                        aria-label={`Delete task number ${index + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Input Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-6">
                      <label htmlFor={`wizard-task-name-${index}`} className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Task Name</label>
                      <input
                        id={`wizard-task-name-${index}`}
                        type="text"
                        required
                        value={row.taskName}
                        onChange={(e) => handleInputChange(index, 'taskName', e.target.value)}
                        placeholder="e.g. Code auth system"
                        className="w-full bg-brand-dark-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label htmlFor={`wizard-task-time-${index}`} className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Start Time</label>
                      <input
                        id={`wizard-task-time-${index}`}
                        type="time"
                        required
                        min={getCurrentTimeStr()}
                        value={row.startTime}
                        onChange={(e) => handleInputChange(index, 'startTime', e.target.value)}
                        className="w-full bg-brand-dark-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label htmlFor={`wizard-task-duration-${index}`} className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Duration (min)</label>
                      <input
                        id={`wizard-task-duration-${index}`}
                        type="number"
                        min="1"
                        max="480"
                        required
                        value={row.duration}
                        onChange={(e) => handleInputChange(index, 'duration', Number(e.target.value))}
                        className="w-full bg-brand-dark-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddTaskRow}
                className="w-full py-2.5 border border-dashed border-slate-700 hover:border-slate-500 text-slate-400 hover:text-slate-300 rounded-2xl transition-colors font-bold text-sm flex items-center justify-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Task Row</span>
              </button>
            </form>

            <div className="mt-8 flex items-center justify-end space-x-4 border-t border-slate-800 pt-6">
              <button
                type="button"
                onClick={() => setShowStartDayModal(false)}
                className="px-5 py-2.5 bg-slate-850 hover:bg-slate-800 text-slate-300 font-bold rounded-2xl text-sm transition-colors border border-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartDaySubmit}
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 hover:from-brand-purple-500 hover:to-brand-orange-500 text-white font-bold rounded-2xl text-sm transition-all shadow-md active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? 'Starting Race...' : 'Submit Day & Start'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Backdrop / Wizard to Add Single Task Anytime */}
      {showAddTaskModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-brand-dark-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-xl w-full shadow-2xl relative my-8 animate-fade-in">
            <h3 className="text-2xl font-black mb-1">Add New Task</h3>
            <p className="text-slate-400 text-xs mb-6">
              Create a new task for today's timeline. It must start in the future and will be sorted chronologically.
            </p>

            {singleFormError && (
              <div className="mb-4 p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-red-400 text-xs font-bold">
                {singleFormError}
              </div>
            )}

            <form onSubmit={handleAddSingleTaskSubmit} className="space-y-4">
              <div className="space-y-4">
                <div>
                  <label htmlFor="single-task-name" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Task Name</label>
                  <input
                    id="single-task-name"
                    type="text"
                    required
                    value={singleTaskInput.taskName}
                    onChange={(e) => handleSingleInputChange('taskName', e.target.value)}
                    placeholder="e.g. Database backup"
                    className="w-full bg-brand-dark-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="single-task-time" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Start Time</label>
                    <input
                      id="single-task-time"
                      type="time"
                      required
                      min={getCurrentTimeStr()}
                      value={singleTaskInput.startTime}
                      onChange={(e) => handleSingleInputChange('startTime', e.target.value)}
                      className="w-full bg-brand-dark-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="single-task-duration" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Duration (min)</label>
                    <input
                      id="single-task-duration"
                      type="number"
                      min="1"
                      max="480"
                      required
                      value={singleTaskInput.duration}
                      onChange={(e) => handleSingleInputChange('duration', Number(e.target.value))}
                      className="w-full bg-brand-dark-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-end space-x-4 border-t border-slate-800 pt-6">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="px-5 py-2.5 bg-slate-850 hover:bg-slate-800 text-slate-300 font-bold rounded-2xl text-sm transition-colors border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSingleSubmitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 hover:from-brand-purple-500 hover:to-brand-orange-500 text-white font-bold rounded-2xl text-sm transition-all shadow-md active:scale-95 disabled:opacity-50"
                >
                  {isSingleSubmitting ? 'Adding...' : 'Add Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
