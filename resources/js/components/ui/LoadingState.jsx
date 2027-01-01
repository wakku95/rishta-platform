import React from 'react';
import { HeartHandshake } from 'lucide-react';

/**
 * LoadingState with animated RaabtaNow original brand logo.
 */
export default function LoadingState({
  message,
  text,
  size = 'md',
  className = '',
}) {
  const displayMsg = text || message || 'Loading...';

  const sizeMap = {
    sm: { box: 'w-8 h-8 rounded-lg', icon: 'w-4 h-4', text: 'text-xs' },
    md: { box: 'w-12 h-12 rounded-xl', icon: 'w-6 h-6', text: 'text-sm' },
    lg: { box: 'w-16 h-16 rounded-2xl', icon: 'w-8 h-8', text: 'text-base' },
  };

  const current = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center ${className}`}>
      <div className="relative mb-3.5">
        <div className="absolute -inset-2 rounded-2xl brand-logo-glow blur-md animate-pulse pointer-events-none" />
        <div className={`relative ${current.box} brand-logo-gradient flex items-center justify-center text-white shadow-lg shadow-[#E11D74]/25 border border-white/30 animate-pulse`}>
          <HeartHandshake className={`${current.icon} text-white`} />
        </div>
      </div>

      {displayMsg && (
        <p className={`${current.text} font-medium text-[#77717E] animate-pulse`}>
          {displayMsg}
        </p>
      )}
    </div>
  );
}
