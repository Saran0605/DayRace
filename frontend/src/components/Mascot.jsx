import React from 'react';

const Mascot = React.memo(function Mascot({ state = 'idle', size = 150, className = '' }) {
  // Determine gradient / face theme based on state
  let primaryColor = 'from-brand-purple-500 to-brand-orange-500';
  let faceColor = 'bg-brand-dark-900';
  let animationClass = 'animate-bounce-slow';

  if (state === 'failed' || state === 'eod_partial') {
    primaryColor = 'from-slate-500 to-slate-700';
    faceColor = 'bg-slate-900';
    animationClass = 'animate-none';
  } else if (state === 'sweating') {
    primaryColor = 'from-brand-purple-500 to-amber-500';
    animationClass = 'animate-pulse';
  } else if (state === 'celebrate' || state === 'success' || state === 'eod_success') {
    primaryColor = 'from-brand-purple-600 via-pink-500 to-brand-orange-500';
    animationClass = 'animate-bounce';
  }

  // Render SVG elements based on state
  const renderFaceElements = () => {
    switch (state) {
      case 'success':
      case 'celebrate':
        return (
          <>
            {/* Sparkly / happy eyes */}
            <path d="M 35 45 Q 42 35 50 45" stroke="#22c55e" strokeWidth="4" fill="none" strokeLinecap="round" className="animate-pulse" />
            <path d="M 70 45 Q 78 35 86 45" stroke="#22c55e" strokeWidth="4" fill="none" strokeLinecap="round" className="animate-pulse" />
            {/* Happy open mouth */}
            <path d="M 50 65 Q 60 75 70 65" stroke="#22c55e" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Cheeks */}
            <circle cx="33" cy="55" r="4" fill="#f43f5e" opacity="0.6" />
            <circle cx="87" cy="55" r="4" fill="#f43f5e" opacity="0.6" />
          </>
        );
      case 'sweating':
        return (
          <>
            {/* Worried eyes */}
            <path d="M 38 48 Q 45 42 50 48" stroke="#f59e0b" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M 70 48 Q 75 42 82 48" stroke="#f59e0b" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Flat mouth */}
            <line x1="50" y1="62" x2="70" y2="62" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
            {/* Sweat drops */}
            <path d="M 85 35 C 85 35 83 39 80 40 C 78 41 81 44 83 43 C 85 42 86 38 86 38 Z" fill="#38bdf8" className="animate-bounce" />
            <path d="M 82 28 C 82 28 80 32 77 33 C 75 34 78 37 80 36 C 82 35 83 31 83 31 Z" fill="#38bdf8" className="animate-bounce" />
          </>
        );
      case 'failed':
        return (
          <>
            {/* X eyes */}
            <path d="M 38 40 L 48 50 M 48 40 L 38 50" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
            <path d="M 72 40 L 82 50 M 82 40 L 72 50" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
            {/* Sad downturned mouth */}
            <path d="M 52 68 Q 60 58 68 68" stroke="#ef4444" strokeWidth="4" fill="none" strokeLinecap="round" />
          </>
        );
      case 'eod_success':
        return (
          <>
            {/* Star eyes */}
            <path d="M 37 45 L 43 45 L 40 40 Z" fill="#eab308" />
            <circle cx="43" cy="48" r="3" fill="#eab308" />
            <path d="M 77 45 L 83 45 L 80 40 Z" fill="#eab308" />
            <circle cx="77" cy="48" r="3" fill="#eab308" />
            {/* Big smiley open mouth */}
            <path d="M 48 60 Q 60 75 72 60 Z" fill="#eab308" />
            {/* Crown on head */}
            <path d="M 45 5 L 50 15 L 60 5 L 70 15 L 75 5 L 70 25 L 50 25 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1" transform="translate(-10, -5)" />
          </>
        );
      case 'eod_partial':
        return (
          <>
            {/* Asymmetrical eyes (one dot, one wavy line) */}
            <circle cx="43" cy="45" r="4" fill="#94a3b8" />
            <path d="M 70 45 Q 76 49 82 45" stroke="#94a3b8" strokeWidth="3" fill="none" strokeLinecap="round" />
            {/* Shrug mouth */}
            <path d="M 52 64 Q 60 69 68 60" stroke="#94a3b8" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        );
      case 'idle':
      default:
        return (
          <>
            {/* Friendly blinking eyes */}
            <circle cx="43" cy="45" r="5" fill="#c084fc" className="animate-pulse" />
            <circle cx="77" cy="45" r="5" fill="#c084fc" className="animate-pulse" />
            {/* Cute simple smile */}
            <path d="M 52 60 Q 60 67 68 60" stroke="#f97316" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </>
        );
    }
  };

  return (
    <div 
      role="img" 
      aria-label={`Glow productivity companion - state: ${state}`}
      className={`relative flex flex-col items-center select-none ${className}`} 
      style={{ width: size, height: size }}
    >
      {/* Outer Floating Orb Shadow */}
      <div className="absolute bottom-1 w-3/4 h-2 bg-black/40 rounded-full blur-[4px] animate-pulse-slow"></div>

      {/* Floating Robot Body */}
      <div className={`relative w-full h-[90%] rounded-full bg-gradient-to-tr ${primaryColor} p-1.5 shadow-2xl flex items-center justify-center ${animationClass}`}>
        
        {/* Antenna */}
        <div className="absolute -top-3 left-[calc(50%-4px)] w-2 h-4 bg-slate-400 rounded-t">
          {/* Antenna light */}
          <div className={`absolute -top-2 -left-1 w-4 h-4 rounded-full ${state === 'failed' ? 'bg-red-500' : 'bg-brand-orange-500 animate-ping'} opacity-75`}></div>
          <div className={`absolute -top-2 -left-1 w-4 h-4 rounded-full ${state === 'failed' ? 'bg-red-600' : 'bg-brand-orange-500'}`}></div>
        </div>

        {/* Outer Face Container */}
        <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden flex items-center justify-center relative">
          
          {/* Inner Electronic Face Screen */}
          <svg viewBox="0 0 120 100" className="w-[85%] h-[85%]">
            {/* Grid overlay for tech look */}
            <defs>
              <pattern id="grid" width="8" height="8" patternUnits="userSpaceOnUse">
                <path d="M 8 0 L 0 0 0 8" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {/* Conditionally rendered eyes/mouth */}
            {renderFaceElements()}
          </svg>
        </div>

        {/* Left ear/speaker */}
        <div className="absolute top-1/2 -left-2 -translate-y-1/2 w-2.5 h-6 bg-slate-700 rounded-l-md border-y border-l border-slate-500"></div>
        {/* Right ear/speaker */}
        <div className="absolute top-1/2 -right-2 -translate-y-1/2 w-2.5 h-6 bg-slate-700 rounded-r-md border-y border-r border-slate-500"></div>
      </div>
    </div>
  );
});

export default Mascot;
