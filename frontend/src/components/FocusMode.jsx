import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Mascot from './Mascot';
import { ShieldAlert, ExternalLink, Play, CheckCircle2, Clock } from 'lucide-react';

export default function FocusMode({ task, onTaskComplete, apiBase, date }) {
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [isFullscreenBlocked, setIsFullscreenBlocked] = useState(false);
  
  // Timer states
  const [timeLeft, setTimeLeft] = useState(task.duration * 60); // In seconds
  const [bufferTimeLeft, setBufferTimeLeft] = useState(20 * 60); // 20 minute buffer in seconds
  const [isTimerFinished, setIsTimerFinished] = useState(false);
  
  // Strike states
  const [strikes, setStrikes] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [failedReason, setFailedReason] = useState('');

  // Refs for tracking focus switch
  const isOpeningLink = useRef(false);
  const taskEnded = useRef(false);
  const timerInterval = useRef(null);
  const bufferInterval = useRef(null);

  // Attempt to enter fullscreen on component mount
  useEffect(() => {
    enterFullscreen();

    // Fullscreen change listener
    const handleFullscreenChange = () => {
      if (document.fullscreenElement) {
        setFullscreenActive(true);
        setIsFullscreenBlocked(false);
      } else {
        setFullscreenActive(false);
        // If the task has not finished, exiting fullscreen triggers immediate failure
        if (!taskEnded.current) {
          triggerFailure('Exited Fullscreen Mode');
        }
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      clearInterval(timerInterval.current);
      clearInterval(bufferInterval.current);
      // Ensure we exit fullscreen on unmount if we are still in it
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => {});
      }
    };
  }, []);

  // Enter Fullscreen handler
  const enterFullscreen = () => {
    const docEl = document.documentElement;
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen()
        .then(() => {
          setFullscreenActive(true);
          setIsFullscreenBlocked(false);
        })
        .catch(err => {
          console.warn('Fullscreen request blocked/failed:', err);
          setIsFullscreenBlocked(true);
        });
    } else {
      setIsFullscreenBlocked(true);
    }
  };

  // Main countdown timer
  useEffect(() => {
    if (!fullscreenActive) return; // Only run timer if fullscreen is active

    timerInterval.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerInterval.current);
          setIsTimerFinished(true);
          startBufferTimer();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerInterval.current);
  }, [fullscreenActive]);

  // Buffer timer starting after primary timer finishes
  const startBufferTimer = () => {
    bufferInterval.current = setInterval(() => {
      setBufferTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(bufferInterval.current);
          triggerFailure('Failed to complete within the 20-minute finish buffer.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Visibility & Blur listeners (Enforce focus)
  useEffect(() => {
    if (!fullscreenActive || taskEnded.current) return;

    const handleFocusLoss = () => {
      if (isOpeningLink.current) {
        // Blur was caused by clicking one of the provided links, ignore!
        return;
      }

      // Distraction detected!
      setStrikes(prevStrikes => {
        const newStrikes = prevStrikes + 1;
        
        // Log strike to backend
        axios.post(`${apiBase}/day/task/${task.taskId}/strike`, {
          date,
          strikes: newStrikes
        }).catch(err => console.error('Error logging strike:', err));

        if (newStrikes >= 2) {
          triggerFailure('Second Distraction Strike Logged');
          return newStrikes;
        } else {
          setShowWarning(true);
          // Auto close warning modal in 5 seconds
          setTimeout(() => setShowWarning(false), 5000);
          return newStrikes;
        }
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleFocusLoss();
      }
    };

    const handleWindowBlur = () => {
      handleFocusLoss();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [fullscreenActive, strikes]);

  // Trigger task complete
  const handleFinishTask = async () => {
    taskEnded.current = true;
    clearInterval(timerInterval.current);
    clearInterval(bufferInterval.current);
    
    try {
      const res = await axios.post(`${apiBase}/day/task/${task.taskId}/complete`, { date });
      // Exit fullscreen and notify parent component
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
      onTaskComplete(res.data.day, res.data.streak);
    } catch (err) {
      console.error('Error completing task:', err);
    }
  };

  // Trigger task fail
  const triggerFailure = async (reason) => {
    if (taskEnded.current) return;
    taskEnded.current = true;
    clearInterval(timerInterval.current);
    clearInterval(bufferInterval.current);
    setFailedReason(reason);

    try {
      const res = await axios.post(`${apiBase}/day/task/${task.taskId}/fail`, {
        date,
        strikes: strikes + 1
      });
      
      // Delay briefly to show failed state to user before exiting focus
      setTimeout(async () => {
        if (document.fullscreenElement) {
          try {
            await document.exitFullscreen();
          } catch(e) {}
        }
        onTaskComplete(res.data.day, res.data.streak);
      }, 3000);
    } catch (err) {
      console.error('Error failing task:', err);
    }
  };

  // Open resource link with focus bypass
  const handleLinkClick = (url) => {
    isOpeningLink.current = true;
    window.open(url, '_blank');
    
    // Reset bypass shortly after window opens
    setTimeout(() => {
      isOpeningLink.current = false;
    }, 1500);
  };

  // Format time (seconds -> MM:SS)
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Render Fullscreen Blocked overlay
  if (isFullscreenBlocked || !fullscreenActive) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center space-y-6 max-w-lg mx-auto">
        <Mascot state="sweating" size={150} />
        <h2 className="text-3xl font-black text-slate-100">Ready to Lock In?</h2>
        <p className="text-slate-400 text-sm">
          Focus mode runs in Fullscreen. To enforce concentration, any attempt to exit fullscreen, switch tabs, or lose focus will result in task failure.
        </p>
        <button
          onClick={enterFullscreen}
          className="px-8 py-4 bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 hover:from-brand-purple-500 hover:to-brand-orange-500 text-white font-black rounded-2xl transition-all shadow-lg active:scale-95 text-base flex items-center space-x-2"
        >
          <Play className="w-5 h-5 fill-white" />
          <span>Enter Fullscreen Focus</span>
        </button>
      </div>
    );
  }

  // Render failure state preview
  if (taskEnded.current && failedReason) {
    return (
      <div className="min-h-screen bg-brand-dark-950 flex flex-col items-center justify-center p-8 text-center space-y-6">
        <Mascot state="failed" size={180} />
        <h1 className="text-4xl font-extrabold text-red-500">TASK FAILED</h1>
        <p className="text-lg text-slate-400 max-w-md">
          Reason: <span className="text-red-400 font-bold">{failedReason}</span>
        </p>
        <p className="text-xs text-slate-500 animate-pulse">Returning to Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark-950 text-white flex flex-col justify-between p-8 relative overflow-hidden">
      
      {/* Decorative background blur */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[70%] rounded-full bg-brand-purple-600/5 blur-[120px] pointer-events-none"></div>

      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 z-10">
        <div>
          <span className="text-xs font-bold text-brand-orange-500 uppercase tracking-widest">Active Focus Task</span>
          <h2 className="text-2xl font-black">{task.taskName}</h2>
        </div>

        {/* Strikes Counter */}
        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-2xl">
          <ShieldAlert className={`w-5 h-5 ${strikes > 0 ? 'text-red-500 animate-bounce' : 'text-slate-500'}`} />
          <span className="text-sm font-bold text-slate-300">Strikes: {strikes} / 2</span>
        </div>
      </div>

      {/* Center Countdown Panel */}
      <div className="flex flex-col items-center justify-center text-center space-y-8 z-10">
        
        {/* Mascot representation */}
        <Mascot state={isTimerFinished ? 'celebrate' : strikes > 0 ? 'sweating' : 'idle'} size={160} />

        {/* Big Digital Timer */}
        <div className="space-y-2">
          <div className={`text-7xl md:text-9xl font-black font-mono tracking-tighter ${
            isTimerFinished 
              ? 'bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent animate-bounce' 
              : timeLeft < 60 
                ? 'text-red-500 animate-pulse'
                : 'text-white'
          }`}>
            {isTimerFinished ? 'TIME\'S UP!' : formatTime(timeLeft)}
          </div>
          
          <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-center space-x-2">
            <Clock className="w-4 h-4 text-brand-orange-500" />
            <span>
              {isTimerFinished 
                ? `BUFFER EXPIRES IN ${formatTime(bufferTimeLeft)}` 
                : 'COUNTDOWN ACTIVE'}
            </span>
          </p>
        </div>

        {/* Active Action Button */}
        {isTimerFinished ? (
          <button
            onClick={handleFinishTask}
            className="px-8 py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-black rounded-2xl transition-all shadow-lg shadow-green-500/20 active:scale-95 text-base flex items-center space-x-2"
          >
            <CheckCircle2 className="w-5 h-5 fill-white" />
            <span>Finish Task</span>
          </button>
        ) : (
          <div className="text-xs text-slate-500 italic max-w-xs">
            Complete the countdown to unlock the Finish button. Keep focus locked!
          </div>
        )}
      </div>

      {/* Bottom distraction free message */}
      <div className="border-t border-slate-800/80 pt-6 z-10 text-center max-w-xl mx-auto">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
          🔒 DISTRACTION SHIELD ACTIVE
        </p>
        <p className="text-[11px] text-slate-400">
          Focus entirely on completing the task. Any exit from this fullscreen interface will record a strike and trigger failure. Stay locked in!
        </p>
      </div>

      {/* Strike Warning Pop-up */}
      {showWarning && (
        <div className="fixed inset-0 bg-red-950/90 flex items-center justify-center p-6 z-50 animate-fade-in">
          <div className="bg-slate-900 border-2 border-red-500 p-8 rounded-3xl text-center space-y-4 max-w-md shadow-2xl">
            <ShieldAlert className="w-16 h-16 text-red-500 mx-auto animate-bounce" />
            <h3 className="text-2xl font-black text-red-500">DISTRACTION DETECTED!</h3>
            <p className="text-sm text-slate-350">
              You clicked away or changed tabs. (Strikes: <span className="text-red-400 font-bold">{strikes} / 2</span>).
            </p>
            <p className="text-xs text-red-400 font-semibold uppercase tracking-wider">
              Swapping tabs or losing focus one more time will immediately fail this task!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
