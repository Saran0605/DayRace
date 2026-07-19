import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Mascot from '../components/Mascot';
import { Award, CheckCircle2, XCircle, Calendar, Clock, Flame, ArrowLeft } from 'lucide-react';

export default function Profile({ apiBase }) {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    setLoading(true);
    try {
      const statsRes = await axios.get(`${apiBase}/user/stats`);
      const historyRes = await axios.get(`${apiBase}/user/history`);
      setStats(statsRes.data);
      setHistory(historyRes.data);
    } catch (err) {
      console.error('Error fetching profile stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-4">
        <div className="w-12 h-12 border-4 border-brand-purple-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm font-semibold">Loading stats & logs...</p>
      </div>
    );
  }

  const { totalCompleted = 0, totalFailed = 0, weeklyStats = [], monthlyStats = [] } = stats || {};

  // Find max value in weekly/monthly stats for scaling charts
  const maxWeeklyVal = Math.max(...weeklyStats.map(s => Math.max(s.completed, s.failed)), 1);
  const maxMonthlyVal = Math.max(...monthlyStats.map(s => Math.max(s.completed, s.failed)), 1);

  const renderHeatmap = () => {
    // Generate dates for the last 12 weeks (84 days)
    const daysToRender = [];
    const today = new Date();
    
    // Map history to quick-lookup date map
    const completionMap = {};
    history.forEach(day => {
      const doneCount = day.tasks.filter(t => t.status === 'done').length;
      completionMap[day.date] = doneCount;
    });

    // Go back 83 days to cover exactly 12 full weeks of columns (84 days total)
    for (let i = 83; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const dayNum = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${dayNum}`;
      
      const count = completionMap[dateStr] || 0;
      daysToRender.push({
        dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count
      });
    }

    // Group into 12 columns of 7 days
    const weeks = [];
    for (let i = 0; i < 12; i++) {
      weeks.push(daysToRender.slice(i * 7, (i + 1) * 7));
    }

    return (
      <div className="bg-brand-dark-900 border border-slate-800/60 rounded-3xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-200 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-brand-orange-500" />
            <span>Task Completion Heatmap</span>
          </h3>
          <span className="text-xs text-slate-500 font-semibold font-mono">Last 12 Weeks</span>
        </div>

        <div className="flex justify-center md:justify-start items-start space-x-2 pt-2">
          {/* Day of week labels */}
          <div className="grid grid-rows-7 gap-1 text-[9px] text-slate-500 font-bold uppercase pr-1 select-none pt-0.5">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Grid columns */}
          <div className="flex-1 flex space-x-1.5 overflow-x-auto pb-2">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1">
                {week.map((day, dIdx) => {
                  let bgColor = 'bg-slate-950 border-slate-900'; // 0 tasks completed
                  if (day.count > 0 && day.count <= 2) {
                    bgColor = 'bg-brand-purple-900/40 border-brand-purple-800/20 text-white';
                  } else if (day.count > 2 && day.count <= 4) {
                    bgColor = 'bg-brand-purple-600/60 border-brand-purple-500/50 text-white';
                  } else if (day.count > 4) {
                    bgColor = 'bg-gradient-to-tr from-brand-purple-600 to-brand-orange-500 border-brand-orange-400 text-white';
                  }

                  return (
                    <div
                      key={dIdx}
                      className={`w-3.5 h-3.5 rounded-[3px] border transition-all duration-300 hover:scale-125 hover:z-50 hover:border-slate-100 cursor-pointer relative group ${bgColor}`}
                    >
                      {/* Grid Square Tooltip */}
                      <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:block bg-slate-950 border border-slate-800 rounded-lg p-2 text-[9px] text-slate-300 font-bold whitespace-nowrap shadow-2xl z-30">
                        <p className="text-white font-black">{day.label}</p>
                        <p className="text-brand-orange-400 mt-0.5">{day.count} Task{day.count !== 1 ? 's' : ''} Done</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end space-x-2 text-[9px] font-bold text-slate-400 select-none pr-1">
          <span>Less</span>
          <div className="w-2.5 h-2.5 rounded-[2px] bg-slate-950 border border-slate-900"></div>
          <div className="w-2.5 h-2.5 rounded-[2px] bg-brand-purple-900/40 border border-brand-purple-800/20"></div>
          <div className="w-2.5 h-2.5 rounded-[2px] bg-brand-purple-600/60 border border-brand-purple-500/50"></div>
          <div className="w-2.5 h-2.5 rounded-[2px] bg-gradient-to-tr from-brand-purple-600 to-brand-orange-500 border-brand-orange-400"></div>
          <span>More</span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 bg-brand-dark-950 p-6 md:p-8 max-w-6xl w-full mx-auto space-y-8 overflow-y-auto max-h-[90vh]">
      {/* Profile Header card */}
      <div className="relative bg-gradient-to-r from-brand-purple-950/20 to-brand-orange-950/20 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-center md:justify-between gap-6 shadow-xl transition-all duration-300 hover:border-brand-purple-500/40 hover:shadow-[0_0_30px_rgba(168,85,247,0.15)]">
        <div className="flex items-center space-x-6">
          <Mascot state={totalCompleted > totalFailed ? 'celebrate' : 'idle'} size={120} />
          <div>
            <span className="text-xs font-bold text-brand-orange-500 uppercase tracking-widest">PRODUCTIVITY PROFILE</span>
            <h2 className="text-3xl font-black text-white mt-1">Your Focus History</h2>
            <p className="text-slate-400 text-sm mt-1 max-w-md">
              Review your weekly and monthly statistics, task logs, and check your race status.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
          <div className="bg-brand-dark-900 border border-slate-800/80 px-5 py-4 rounded-2xl text-center">
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">COMPLETED TASKS</span>
            <span className="text-3xl font-black text-green-400">{totalCompleted}</span>
          </div>
          <div className="bg-brand-dark-900 border border-slate-800/80 px-5 py-4 rounded-2xl text-center">
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">FAILED TASKS</span>
            <span className="text-3xl font-black text-red-400">{totalFailed}</span>
          </div>
        </div>
      </div>

      {/* Contribution Heatmap */}
      {renderHeatmap()}

      {/* Graphs Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Weekly Chart */}
        <div className="bg-brand-dark-900 border border-slate-800/60 rounded-3xl p-6 shadow-md flex flex-col transition-all duration-300 hover:border-brand-purple-500/30 hover:shadow-[0_0_25px_rgba(168,85,247,0.12)]">
          <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-brand-purple-500" />
            <span>Weekly Performance</span>
          </h3>

          {/* SVG Weekly Bar Chart */}
          <div className="flex-1 flex items-end justify-between h-48 px-2 border-b border-slate-800 pb-3">
            {weeklyStats.map((day, idx) => {
              const compHeight = (day.completed / maxWeeklyVal) * 100;
              const failHeight = (day.failed / maxWeeklyVal) * 100;

              return (
                <div key={idx} className="flex flex-col items-center space-y-2 w-12 group relative">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-slate-900 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-300 font-bold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 shadow-xl min-w-[80px] text-center">
                    <p className="text-green-400">✓ {day.completed} Done</p>
                    <p className="text-red-400">✗ {day.failed} Failed</p>
                  </div>

                  {/* Bars */}
                  <div className="w-full flex justify-center items-end space-x-1 h-36">
                    <div 
                      style={{ height: `${Math.max(compHeight, 4)}%` }} 
                      className={`w-3.5 rounded-t-md transition-all duration-500 ${
                        day.completed > 0 ? 'bg-gradient-to-t from-green-600 to-green-400' : 'bg-slate-800'
                      }`}
                    ></div>
                    <div 
                      style={{ height: `${Math.max(failHeight, 4)}%` }} 
                      className={`w-3.5 rounded-t-md transition-all duration-500 ${
                        day.failed > 0 ? 'bg-gradient-to-t from-red-600 to-red-400' : 'bg-slate-800'
                      }`}
                    ></div>
                  </div>

                  {/* Label */}
                  <span className="text-xs font-bold text-slate-400">{day.label}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center space-x-6 mt-4 text-xs font-bold">
            <div className="flex items-center space-x-1.5">
              <div className="w-3 h-3 bg-green-500 rounded-sm"></div>
              <span className="text-slate-400">Completed Tasks</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <div className="w-3 h-3 bg-red-500 rounded-sm"></div>
              <span className="text-slate-400">Failed Tasks</span>
            </div>
          </div>
        </div>

        {/* Monthly Chart */}
        <div className="bg-brand-dark-900 border border-slate-800/60 rounded-3xl p-6 shadow-md flex flex-col transition-all duration-300 hover:border-brand-orange-500/30 hover:shadow-[0_0_25px_rgba(249,115,22,0.12)]">
          <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center space-x-2">
            <Award className="w-5 h-5 text-brand-orange-500" />
            <span>Monthly Performance (By Week)</span>
          </h3>

          {/* SVG Monthly Bar Chart */}
          <div className="flex-1 flex items-end justify-around h-48 px-2 border-b border-slate-800 pb-3">
            {monthlyStats.map((week, idx) => {
              const compHeight = (week.completed / maxMonthlyVal) * 100;
              const failHeight = (week.failed / maxMonthlyVal) * 100;

              return (
                <div key={idx} className="flex flex-col items-center space-y-2 w-16 group relative">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-slate-900 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-300 font-bold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 shadow-xl min-w-[80px] text-center">
                    <p className="text-green-400">✓ {week.completed} Done</p>
                    <p className="text-red-400">✗ {week.failed} Failed</p>
                  </div>

                  {/* Bars */}
                  <div className="w-full flex justify-center items-end space-x-1.5 h-36">
                    <div 
                      style={{ height: `${Math.max(compHeight, 4)}%` }} 
                      className={`w-5 rounded-t-md transition-all duration-500 ${
                        week.completed > 0 ? 'bg-gradient-to-t from-green-600 to-green-400' : 'bg-slate-850'
                      }`}
                    ></div>
                    <div 
                      style={{ height: `${Math.max(failHeight, 4)}%` }} 
                      className={`w-5 rounded-t-md transition-all duration-500 ${
                        week.failed > 0 ? 'bg-gradient-to-t from-red-600 to-red-400' : 'bg-slate-850'
                      }`}
                    ></div>
                  </div>

                  {/* Label */}
                  <span className="text-xs font-bold text-slate-400">{week.label}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center space-x-6 mt-4 text-xs font-bold">
            <div className="flex items-center space-x-1.5">
              <div className="w-3 h-3 bg-green-500 rounded-sm"></div>
              <span className="text-slate-400">Completed Tasks</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <div className="w-3 h-3 bg-red-500 rounded-sm"></div>
              <span className="text-slate-400">Failed Tasks</span>
            </div>
          </div>
        </div>
      </div>

      {/* Task History logs */}
      <div className="bg-brand-dark-900 border border-slate-800/60 rounded-3xl p-6 shadow-md">
        <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center space-x-2">
          <Clock className="w-5 h-5 text-brand-purple-500" />
          <span>Timeline History Logs</span>
        </h3>

        {history.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm italic">
            No productivity days have been logged yet. Start today to create logs!
          </div>
        ) : (
          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2">
            {history.map((day, idx) => {
              const completedCount = day.tasks.filter(t => t.status === 'done').length;
              const totalCount = day.tasks.length;

              return (
                <div key={idx} className="p-5 bg-brand-dark-950 border border-slate-850 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm font-bold text-white font-mono">{day.date}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        day.dayStatus === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                        day.dayStatus === 'partial' ? 'bg-brand-orange-500/10 text-brand-orange-400 border border-brand-orange-500/20' :
                        'bg-brand-purple-500/10 text-brand-purple-400 border border-brand-purple-500/20'
                      }`}>
                        {day.dayStatus}
                      </span>
                    </div>

                    {/* Task execution summaries */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {day.tasks.map((task, tIdx) => (
                        <div 
                          key={tIdx} 
                          className={`flex items-center space-x-1 px-2.5 py-0.5 rounded-lg border text-[10px] font-bold ${
                            task.status === 'done' ? 'bg-green-500/5 border-green-500/20 text-green-400' :
                            task.status === 'failed' ? 'bg-red-500/5 border-red-500/20 text-red-400' :
                            'bg-slate-900 border-slate-800 text-slate-500'
                          }`}
                        >
                          {task.status === 'done' ? <CheckCircle2 className="w-3 h-3" /> : 
                           task.status === 'failed' ? <XCircle className="w-3 h-3" /> : 
                           <Clock className="w-3 h-3" />}
                          <span>{task.taskName} ({task.duration}m)</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-xs text-slate-500 block">Score</span>
                    <span className="text-sm font-black text-slate-300">
                      {completedCount} / {totalCount} Tasks
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
