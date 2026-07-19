import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Mascot from '../components/Mascot';
import { Search, UserPlus, Flame, Users, CheckCircle2, Clock, XCircle } from 'lucide-react';

export default function Friends({ apiBase }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [friendsList, setFriendsList] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    setLoadingFriends(true);
    try {
      const res = await axios.get(`${apiBase}/user/friends`);
      setFriendsList(res.data);
    } catch (err) {
      console.error('Error fetching friends list:', err);
    } finally {
      setLoadingFriends(false);
    }
  };

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setMessage('');
      return;
    }

    const timer = setTimeout(() => {
      triggerSearch(searchQuery);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const triggerSearch = async (query) => {
    setIsSearching(true);
    setMessage('');
    try {
      const res = await axios.get(`${apiBase}/user/search?username=${query}`);
      setSearchResults(res.data);
      if (res.data.length === 0) {
        setMessage('No users found with that username.');
      }
    } catch (err) {
      console.error('Error searching users:', err);
      setMessage('Failed to search users.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    triggerSearch(searchQuery);
  };

  const handleAddFriend = async (friendId) => {
    setMessage('');
    try {
      await axios.post(`${apiBase}/user/friends/add`, { friendId });
      // Update searches status to isFriend
      setSearchResults(prev => prev.map(u => u._id === friendId ? { ...u, isFriend: true } : u));
      // Reload friends list
      fetchFriends();
    } catch (err) {
      console.error('Error adding friend:', err);
      setMessage(err.response?.data?.message || 'Failed to add friend.');
    }
  };

  // Helper to render mini progress dots for friends
  const renderMiniProgress = (tasks) => {
    if (!tasks || tasks.length === 0) {
      return <p className="text-[11px] text-slate-500 italic mt-1.5">No tasks started today.</p>;
    }

    return (
      <div className="flex items-center space-x-1.5 mt-2 bg-brand-dark-950 p-2 rounded-xl border border-slate-850">
        {tasks.map((task, idx) => {
          const status = task.status;
          return (
            <div 
              key={idx}
              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-black ${
                status === 'done' ? 'bg-green-500 text-white' :
                status === 'failed' ? 'bg-red-500 text-white' :
                status === 'active' ? 'bg-brand-orange-500 text-white animate-pulse' :
                'bg-slate-800 text-slate-500'
              }`}
              title={`${task.taskName}: ${status}`}
            >
              {status === 'done' ? '✓' :
               status === 'failed' ? '✗' :
               status === 'active' ? '●' : '○'}
            </div>
          );
        })}
        <span className="text-[10px] text-slate-400 pl-1 font-bold">
          {tasks.filter(t => t.status === 'done').length}/{tasks.length} Done
        </span>
      </div>
    );
  };

  return (
    <div className="flex-1 bg-brand-dark-950 p-6 md:p-8 max-w-6xl w-full mx-auto space-y-8 overflow-y-auto max-h-[90vh]">
      
      {/* Social header card */}
      <div className="relative bg-gradient-to-r from-brand-purple-950/20 to-brand-orange-950/20 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="flex items-center space-x-6">
          <Mascot state="idle" size={100} />
          <div>
            <span className="text-xs font-bold text-brand-orange-500 uppercase tracking-widest">SOCIAL LOBBY</span>
            <h2 className="text-3xl font-black text-white mt-1">Friend Network</h2>
            <p className="text-slate-400 text-sm mt-1 max-w-md">
              Search for your friends, add them to your list, and compare your daily progress lines.
            </p>
          </div>
        </div>
        
        <div className="bg-brand-dark-900 border border-slate-800/80 px-6 py-4 rounded-2xl flex items-center space-x-3">
          <Users className="w-6 h-6 text-brand-purple-500" />
          <div>
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">TOTAL FRIENDS</span>
            <span className="text-2xl font-black text-slate-200">{friendsList.length}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column: Search & Discover */}
        <div className="md:col-span-5 bg-brand-dark-900 border border-slate-800/60 rounded-3xl p-6 shadow-md h-fit space-y-6">
          <h3 className="text-lg font-bold text-slate-200 flex items-center space-x-2">
            <Search className="w-5 h-5 text-brand-orange-500" />
            <span>Discover Friends</span>
          </h3>

          <form onSubmit={handleSearch} className="flex space-x-2">
            <label htmlFor="friend-search-input" className="sr-only">Search friends by username</label>
            <input
              id="friend-search-input"
              type="text"
              required
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by username..."
              className="flex-1 bg-brand-dark-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-purple-500 transition-colors"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold rounded-xl text-xs transition-colors border border-slate-850"
            >
              {isSearching ? '...' : 'Search'}
            </button>
          </form>

          {message && <p className="text-xs text-brand-orange-500 font-bold italic">{message}</p>}

          {/* Search results list */}
          {searchResults.length > 0 && (
            <div className="space-y-3 pt-2">
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Search Results ({searchResults.length}):</span>
              <div className="space-y-2 max-h-[30vh] overflow-y-auto pr-1">
                {searchResults.map((result) => (
                  <div key={result._id} className="p-3.5 bg-brand-dark-950 border border-slate-850 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-200">{result.name}</p>
                      <p className="text-xs text-slate-450 flex items-center space-x-1 mt-0.5">
                        <Flame className="w-3.5 h-3.5 text-brand-orange-500 fill-brand-orange-500" />
                        <span>Streak: {result.streak}</span>
                      </p>
                    </div>

                    {result.isFriend ? (
                      <span className="text-[10px] bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-lg text-slate-400 font-bold">
                        Already Friends
                      </span>
                    ) : (
                      <button
                        onClick={() => handleAddFriend(result._id)}
                        className="px-3 py-1 bg-brand-purple-600 hover:bg-brand-purple-500 text-white rounded-lg text-xs font-bold transition-all flex items-center space-x-1 active:scale-95"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Friends Progress Lines */}
        <div className="md:col-span-7 bg-brand-dark-900 border border-slate-800/60 rounded-3xl p-6 shadow-md flex flex-col min-h-[40vh]">
          <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center space-x-2">
            <Users className="w-5 h-5 text-brand-purple-500" />
            <span>Active Friends Feed</span>
          </h3>

          {loadingFriends ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500 text-sm">
              <div className="w-8 h-8 border-2 border-slate-500 border-t-transparent rounded-full animate-spin mb-3"></div>
              <span>Updating feeds...</span>
            </div>
          ) : friendsList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3">
              <p className="text-slate-500 text-sm italic">You haven't added any friends yet.</p>
              <p className="text-xs text-slate-600 max-w-xs">
                Search for other registered users by username on the left panel to build your leaderboard!
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-2">
              {friendsList.map((friend) => (
                <div key={friend._id} className="p-4 bg-brand-dark-950 border border-slate-850 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center space-x-2.5">
                      <p className="text-sm font-black text-white">{friend.name}</p>
                      <div className="flex items-center space-x-1 px-2 py-0.5 bg-brand-orange-500/10 border border-brand-orange-500/20 rounded-lg text-[10px] font-bold text-brand-orange-400">
                        <Flame className="w-3 h-3 fill-brand-orange-500" />
                        <span>Streak: {friend.streak}</span>
                      </div>
                    </div>
                    {/* Progress dots mapping */}
                    {renderMiniProgress(friend.tasks)}
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block">Status</span>
                    <span className={`text-xs font-bold ${friend.tasks.length > 0 ? 'text-green-400' : 'text-slate-400'}`}>
                      {friend.tasks.length > 0 ? 'Planning Active' : 'Offline / Setup Pending'}
                    </span>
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
