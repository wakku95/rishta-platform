import React, { useState } from 'react';
import { X, Sparkles, ShieldCheck, Bell, Zap, QrCode, Smartphone } from 'lucide-react';

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.raabtanow.app';

/**
 * Non-intrusive Google Play Store Promotion Banner + On-Demand Modal.
 * Never auto-opens over page content on initial load (avoids mobile interstitial penalties).
 */
export default function AppDownloadModal() {
  const [isOpen, setIsOpen] = useState(false);

  const handleClose = () => {
    setIsOpen(false);
  };

  if (!isOpen) {
    return (
      <div className="rounded-2xl bg-navy-850/90 border border-magenta-500/25 px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-9 h-9 rounded-xl bg-magenta-500/15 border border-magenta-500/30 flex items-center justify-center text-magenta-400 shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold text-white">
              RaabtaNow Official Android App
            </p>
            <p className="text-[11px] text-slate-400">
              Get instant proposal notifications and faster rishta browsing on Google Play.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-magenta-600 hover:bg-magenta-500 text-white text-xs font-bold transition-colors"
          >
            Download App
          </a>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-navy-800 hover:bg-navy-750 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR Code</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[150] overflow-y-auto overscroll-contain p-4 sm:p-6 flex items-center justify-center min-h-[100dvh] animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={handleClose}
      />

      {/* Modal Container: Perfectly centered with safe vertical margins & max-h */}
      <div className="relative my-auto w-full max-w-md bg-gradient-to-b from-navy-850 to-navy-950 rounded-3xl border border-magenta-500/30 shadow-2xl shadow-magenta-900/40 overflow-hidden z-10 flex flex-col max-h-[85dvh] sm:max-h-[88dvh]">
        {/* Subtle decorative glow */}
        <div className="absolute -top-16 -left-16 w-40 h-40 bg-magenta-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-40 h-40 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-3 right-3 z-20 p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer border border-white/10"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="p-5 pb-2 text-center relative z-10">
          {/* App Icon + Badge */}
          <div className="relative inline-block mb-2.5">
            <img
              src="/images/raabtanow-app-icon.png"
              alt="RaabtaNow Android App"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shadow-xl shadow-magenta-500/30 border-2 border-white/20 object-cover mx-auto"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/images/raabtanow-icon-transparent.png';
              }}
            />
            <span className="absolute -bottom-1 -right-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-emerald-500 text-slate-950 shadow-md">
              Official
            </span>
          </div>

          <div className="flex items-center justify-center gap-1.5 mb-1 text-magenta-400 text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Official Mobile Experience</span>
          </div>

          <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
            Raabta<span className="text-magenta-400">Now</span> Android App
          </h2>

          <p className="text-xs sm:text-sm text-gold-300 font-urdu mt-0.5 text-center" dir="rtl">
            خاندانی وقار اور مکمل پردہ داری کے ساتھ بااعتماد رشتے
          </p>
        </div>

        {/* Modal Body: Feature Highlights & Desktop QR */}
        <div className="px-5 py-2 space-y-2.5 relative z-10 overflow-y-auto">
          {/* 3 Compact Value Points */}
          <div className="grid grid-cols-1 gap-2">
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-navy-800/80 border border-white/5">
              <div className="w-7 h-7 rounded-lg bg-magenta-500/15 border border-magenta-500/30 flex items-center justify-center text-magenta-400 shrink-0">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <div className="text-left text-xs">
                <span className="font-bold text-white block">Instant Proposal Alerts</span>
                <span className="text-slate-400 text-[10.5px]">Never miss an incoming proposal</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-navy-800/80 border border-white/5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <div className="text-left text-xs">
                <span className="font-bold text-white block">Optional CNIC &amp; Identity Checks</span>
                <span className="text-slate-400 text-[10.5px]">Strict privacy &amp; email-screened profiles</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-navy-800/80 border border-white/5">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <div className="text-left text-xs">
                <span className="font-bold text-white block">Fast & Smooth Navigation</span>
                <span className="text-slate-400 text-[10.5px]">Biometric login & quick mobile search</span>
              </div>
            </div>
          </div>

          {/* Desktop QR Code Helper (Hidden on mobile phones, shown on sm+ screens) */}
          <div className="hidden sm:flex items-center gap-3 p-2.5 rounded-xl bg-navy-900/90 border border-slate-700/70">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(PLAY_STORE_URL)}&bgcolor=151c2c&color=ffffff`}
              alt="Scan QR code for Google Play download"
              className="w-14 h-14 rounded-lg border border-white/10 shrink-0 bg-navy-950 p-1"
            />
            <div className="text-left text-xs">
              <div className="flex items-center gap-1 font-bold text-white">
                <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                <span>On Desktop? Scan to Install</span>
              </div>
              <p className="text-[10.5px] text-slate-400 mt-0.5 leading-tight">
                Scan with your phone camera to download directly from Google Play.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer: Action Buttons */}
        <div className="p-4 sm:p-5 pt-2.5 pb-4 flex flex-col items-center gap-2 relative z-10 border-t border-white/10 bg-navy-900/70">
          {/* Official Google Play Store Button */}
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleClose}
            className="w-full inline-flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl bg-black hover:bg-slate-900 text-white border border-white/20 hover:border-magenta-500/50 shadow-xl shadow-black/50 transition-all hover:scale-[1.01] active:scale-[0.99] group cursor-pointer"
          >
            {/* Google Play Vector Logo */}
            <svg className="w-6 h-6 shrink-0" viewBox="0 0 512 512">
              <path fill="#4285F4" d="M32.5 25.1c-3.1 3.5-4.9 8.8-4.9 15.6v430.6c0 6.8 1.8 12.1 4.9 15.6l1.2 1.2 241-241.1v-2.8L33.7 23.9l-1.2 1.2z"/>
              <path fill="#FBBC04" d="M354.2 334.3l-79.5-79.5v-2.8l79.5-79.5 1.8 1 93.9 53.4c26.8 15.2 26.8 40.1 0 55.4l-93.9 53.4-1.9-.9z"/>
              <path fill="#EA4335" d="M274.7 252L32.5 494.2c8.8 9.3 23.3 10.4 39.5 1.3l282.2-160.3-79.5-83.2z"/>
              <path fill="#34A853" d="M274.7 260l79.5-83.2L72 16.5C55.8 7.4 41.3 8.5 32.5 17.8L274.7 260z"/>
            </svg>
            <div className="text-left leading-tight">
              <span className="block text-[9px] font-semibold text-slate-300 uppercase tracking-widest">
                GET IT ON
              </span>
              <span className="block text-sm sm:text-base font-bold text-white tracking-tight group-hover:text-magenta-300 transition-colors">
                Google Play
              </span>
            </div>
          </a>

          {/* Dismiss button */}
          <button
            type="button"
            onClick={handleClose}
            className="text-[11px] font-semibold text-slate-400 hover:text-white transition-colors py-0.5 cursor-pointer"
          >
            Continue on Website / ویب سائٹ پر جاری رکھیں
          </button>
        </div>
      </div>
    </div>
  );
}
