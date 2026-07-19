import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Mascot from './components/Mascot';
import Dashboard from './components/Dashboard';
const Profile = React.lazy(() => import('./views/Profile'));
const Friends = React.lazy(() => import('./views/Friends'));
import { LogOut, Trophy, Flame, ShieldAlert, Sparkles } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('landing'); // 'landing' | 'dashboard' | 'focus'
  const [todayDay, setTodayDay] = useState(null);
  const [dayStarted, setDayStarted] = useState(false);


  // Auth form states
  const [isLogin, setIsLogin] = useState(true);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Initialize: Set auth header and fetch user / today's planner
  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchTodayData();
    } else {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
      setTodayDay(null);
      setDayStarted(false);
      setCurrentView('landing');
    }
  }, [token]);

  // Fetch today's planner and user info
  const fetchTodayData = async () => {
    try {
      // Find today's date local format
      const localDate = getLocalDateString();
      const response = await axios.get(`${API_BASE}/day/today?date=${localDate}`);
      if (response.data && response.data.started) {
        setTodayDay(response.data.day);
        setDayStarted(true);
      } else {
        setTodayDay(null);
        setDayStarted(false);
      }
      
      // Load user profile details or extract name from JWT if desired
      // We can also extract the user name and streak from the login response.
      // If we need a quick profile endpoint we can use it, but since we return user details on login/signup,
      // let's cache user details in localStorage or update dynamically.
      const cachedUser = localStorage.getItem('user');
      if (cachedUser) {
        const parsed = JSON.parse(cachedUser);
        // Sync with database streak from todayDay if available
        if (response.data && response.data.day && response.data.day.userId) {
          parsed.streak = response.data.streak !== undefined ? response.data.streak : parsed.streak;
        }
        setUser(parsed);
      }
      
      setCurrentView('dashboard');
    } catch (error) {
      if (error.response && error.response.status === 404) {
        // Day not started yet - this is fine!
        setTodayDay(null);
        setDayStarted(false);
        const cachedUser = localStorage.getItem('user');
        if (cachedUser) setUser(JSON.parse(cachedUser));
        setCurrentView('dashboard');
      } else {
        // Token might be invalid
        setToken('');
      }
    }
  };

  // Helper to get local date string YYYY-MM-DD
  const getLocalDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Handle Authentication submit
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/signup';
      const payload = isLogin
        ? { email: authEmail, password: authPassword }
        : { name: authName, email: authEmail, password: authPassword };

      const response = await axios.post(`${API_BASE}${endpoint}`, payload);
      const { token, user: userData } = response.data;

      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      setToken(token); // Triggers useEffect for state loading
    } catch (error) {
      console.error('Auth error:', error);
      setAuthError(error.response?.data?.message || 'Authentication failed. Please check your inputs.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('user');
  };



  // Render Landing Page
  if (currentView === 'landing') {
    return (
      <div className="min-h-screen bg-brand-dark-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {/* Decorative Gradients */}
        <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-brand-purple-600/10 blur-[120px]"></div>
        <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-brand-orange-600/10 blur-[120px]"></div>

        <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-2 gap-12 items-center z-10">
          
          {/* Left Column: Product Info & Mascot */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-6">
            <div className="flex items-center space-x-3 bg-brand-dark-900 border border-slate-800 px-4 py-2 rounded-full">
              <Sparkles className="w-5 h-5 text-brand-orange-500 animate-spin" />
              <span className="text-sm font-semibold tracking-wider text-slate-300">GAMIFIED DAILY PRODUCTIVITY</span>
            </div>
            
            <h1 className="text-5xl md:text-6xl font-black leading-tight tracking-tight bg-gradient-to-r from-brand-purple-500 via-pink-500 to-brand-orange-500 bg-clip-text text-transparent">
              Race Your Day. <br />Crush Your Focus.
            </h1>

            <p className="text-lg text-slate-400 max-w-md">
              Plan your day, lock in your tasks, and focus on the dashboard timeline race. Track sessions in the sidebar widget, extend time when needed, and maintain your streak with your digital companion, Glow!
            </p>

          </div>

          {/* Right Column: Auth Form with Orbiting Mascot */}
          <div className="relative">
            {/* Orbiting Mascot Wrapper */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20 animate-orbit">
              <Mascot state="idle" size={135} className="drop-shadow-[0_0_20px_rgba(168,85,247,0.5)] pointer-events-auto cursor-pointer hover:scale-110 transition-transform" />
            </div>

            <div className="bg-brand-dark-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10">
            <div className="absolute -top-1.5 -left-1.5 w-8 h-8 border-t-2 border-l-2 border-brand-orange-500 rounded-tl-xl"></div>
            <div className="absolute -bottom-1.5 -right-1.5 w-8 h-8 border-b-2 border-r-2 border-brand-purple-500 rounded-br-xl"></div>
            
            <h2 className="text-2xl font-bold mb-2">
              {isLogin ? 'Welcome Back!' : 'Start the Race'}
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              {isLogin ? 'Log in to sync your progress & defend your streak.' : 'Create an account to start earning daily streaks.'}
            </p>

            {authError && (
              <div className="mb-4 p-3 bg-red-950/50 border border-red-500/50 rounded-xl flex items-center space-x-2 text-red-400 text-sm">
                <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Your Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g. Alex"
                    className="w-full bg-brand-dark-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full bg-brand-dark-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-brand-dark-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 hover:from-brand-purple-500 hover:to-brand-orange-500 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-brand-purple-500/20 active:scale-95 disabled:opacity-50"
              >
                {authLoading ? 'Authenticating...' : isLogin ? 'Log In' : 'Sign Up'}
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-slate-400">
              {isLogin ? "Don't have an account?" : 'Already registered?'} {' '}
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setAuthError('');
                }}
                className="text-brand-orange-500 hover:text-brand-orange-400 font-semibold underline transition-colors"
              >
                {isLogin ? 'Create one now' : 'Log in here'}
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Render Core Dashboard or Focus Mode
  return (
    <div className="min-h-screen bg-brand-dark-950 flex flex-col">
      <header className="bg-brand-dark-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3 select-none pointer-events-none">
          <Mascot state="idle" size={38} className="-mt-1" />
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-brand-purple-500 to-brand-orange-500 bg-clip-text text-transparent">
            DayRace
          </span>
        </div>

        {/* Dynamic Navigation tabs */}
        <nav className="flex items-center space-x-1 bg-brand-dark-950 p-1 rounded-xl border border-slate-850">
          <button
            onClick={() => setCurrentView('dashboard')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              currentView === 'dashboard'
                ? 'bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 text-white shadow-md'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900/40'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setCurrentView('friends')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              currentView === 'friends'
                ? 'bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 text-white shadow-md'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900/40'
            }`}
          >
            Friends
          </button>
          <button
            onClick={() => setCurrentView('profile')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              currentView === 'profile'
                ? 'bg-gradient-to-r from-brand-purple-600 to-brand-orange-600 text-white shadow-md'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900/40'
            }`}
          >
            Profile
          </button>
        </nav>

        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2 bg-brand-dark-950 px-3 py-1.5 rounded-full border border-slate-800">
            <Flame className="w-5 h-5 text-brand-orange-500 fill-brand-orange-500 animate-pulse" />
            <span className="text-sm font-bold text-slate-300">{user?.streak || 0} Day Streak</span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-bold">{user?.name}</p>
              <p className="text-xs text-slate-400">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-slate-300 hover:text-red-400"
              title="Log Out"
              aria-label="Log Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <React.Suspense fallback={
          <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500 text-sm">
            <div className="w-8 h-8 border-2 border-slate-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <span>Loading...</span>
          </div>
        }>
          {currentView === 'dashboard' && (
            <Dashboard
              todayDay={todayDay}
              dayStarted={dayStarted}
              onDayStarted={fetchTodayData}
              apiBase={API_BASE}
            />
          )}
          {currentView === 'friends' && (
            <Friends
              apiBase={API_BASE}
            />
          )}
          {currentView === 'profile' && (
            <Profile
              apiBase={API_BASE}
            />
          )}
        </React.Suspense>
      </main>
    </div>
  );
}
