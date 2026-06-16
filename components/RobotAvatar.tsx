
import React from 'react';

interface RobotAvatarProps {
  isThinking: boolean;
  isSpeaking: boolean;
}

export const RobotAvatar: React.FC<RobotAvatarProps> = ({ isThinking, isSpeaking }) => {
  return (
    <div className="relative w-32 h-32 mx-auto mb-6">
      {/* Dynamic glowing background element */}
      <div className={`absolute inset-0 rounded-full transition-all duration-300 ${
        isThinking 
          ? 'scale-125 bg-purple-500/10 animate-pulse' 
          : isSpeaking 
            ? 'scale-110 bg-emerald-500/15 animate-ping' 
            : 'scale-100 bg-sky-500/10 animate-pulse'
      }`} />
      
      {/* Main Avatar body container with floating/pulsing effects */}
      <div className={`relative flex items-center justify-center w-full h-full glass rounded-3xl border-2 transition-all duration-300 ${
        isThinking 
          ? 'border-purple-400/50 shadow-[0_0_25px_rgba(168,85,247,0.35)]' 
          : isSpeaking 
            ? 'border-emerald-400/50 shadow-[0_0_25px_rgba(52,211,153,0.35)] scale-105'
            : 'border-sky-400/50 shadow-[0_0_15px_rgba(56,189,248,0.2)]'
      } animate-float`}>
        <svg 
          viewBox="0 0 100 100" 
          className={`w-20 h-20 transition-colors duration-300 ${
            isThinking ? 'text-purple-400' : isSpeaking ? 'text-emerald-400' : 'text-sky-400'
          }`}
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2.5"
        >
          {/* Head frame */}
          <rect x="25" y="20" width="50" height="45" rx="10" />
          
          {/* Antennas and signal top */}
          <line x1="50" y1="20" x2="50" y2="10" />
          <circle 
            cx="50" 
            cy="8" 
            r="3" 
            fill="currentColor" 
            className={isSpeaking ? 'animate-ping' : isThinking ? 'animate-bounce' : ''} 
          />
          
          {/* Eyes with digital feedback layout */}
          <circle 
            cx="41" 
            cy="38" 
            r="4.5" 
            fill="currentColor" 
            className={isThinking ? 'animate-bounce' : isSpeaking ? 'animate-pulse' : ''} 
          />
          <circle 
            cx="59" 
            cy="38" 
            r="4.5" 
            fill="currentColor" 
            className={isThinking ? 'animate-bounce' : isSpeaking ? 'animate-pulse' : ''} 
          />
          
          {/* Speaker-mouth wave representation */}
          {isSpeaking ? (
            <path 
              d="M38 52 Q44 60 50 52 T62 52" 
              stroke="currentColor" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              fill="none"
              className="animate-pulse"
            />
          ) : isThinking ? (
            <line 
              x1="38" 
              y1="52" 
              x2="62" 
              y2="52" 
              stroke="currentColor" 
              strokeWidth="3" 
              strokeLinecap="round" 
            />
          ) : (
            <path 
              d="M38 50 Q50 58 62 50" 
              stroke="currentColor" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              fill="none"
            />
          )}
        </svg>
      </div>
    </div>
  );
};

