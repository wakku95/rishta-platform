import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, ShieldCheck, Bell, Zap, QrCode, Smartphone } from 'lucide-react';

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.raabtanow.app';

/**
 * Non-intrusive Google Play Store Promotion Banner + Portaled Mobile-Friendly App Modal.
 * Portaling to document.body at z-[9999] prevents parent `isolate` sections from trapping
 * the modal behind the sticky navbar or subsequent page sections while scrolling.
 */
export default function AppDownloadModal() {
  const [isOpen, setIsOpen] = useState(false);

  const handleClose = () => {
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <div className="lp-card rounded-2xl px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-3.5 text-left w-full sm:w-auto">
          <div className="w-10 h-10 rounded-xl bg-[#F7F3FA] border border-[#E9DFF2] flex items-center justify-center text-[#29243A] shrink-0">
            <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[14.5px] sm:text-[15.5px] font-semibold text-[#30283D]">
              RaabtaNow Official Android App
            </p>
            <p className="text-[13.5px] text-[#514B5D] leading-snug">
              Get instant proposal notifications and faster rishta browsing on Google Play.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="lp-btn-yellow flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-[14px] font-[650]"
          >
            Download App
          </a>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="lp-btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-[14px] font-[600] cursor-pointer shrink-0"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR &amp; Info</span>
          </button>
        </div>
      </div>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9999] overflow-y-auto overscroll-contain p-3 sm:p-6 flex items-center justify-center animate-in fade-in duration-150">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-[#29243A]/55 backdrop-blur-[3px] transition-opacity"
              onClick={handleClose}
              aria-hidden="true"
            />

            {/* Modal Card */}
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="app-download-modal-title"
              className="relative my-auto w-full max-w-md bg-white rounded-2xl sm:rounded-3xl border border-[#EEE9F1] shadow-[0_24px_54px_-12px_rgba(41,36,58,0.28)] overflow-hidden z-10 flex flex-col max-h-[88dvh] sm:max-h-[90dvh]"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={handleClose}
                className="absolute top-3 right-3 z-20 w-9 h-9 rounded-xl bg-white hover:bg-[#E9DFF2] text-[#77717E] hover:text-[#29243A] flex items-center justify-center transition-colors cursor-pointer border border-[#EEE9F1] shadow-2xs"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Scrollable Inner Content */}
              <div className="flex-1 overflow-y-auto overscroll-contain">
                {/* Header Section */}
                <div className="px-5 pt-5 pb-3 text-center bg-gradient-to-b from-[#F7F3FA] to-white border-b border-[#EEE9F1]">
                  <div className="relative inline-block mb-2">
                    <img
                      src="/images/raabtanow-app-icon.png"
                      alt="RaabtaNow Android App"
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shadow-md border border-[#EEE9F1] object-cover mx-auto"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/raabtanow-icon-transparent.png';
                      }}
                    />
                    <span
                      className="absolute -bottom-1 -right-2 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-emerald-600 text-white shadow-xs"
                      data-keep-white="true"
                    >
                      Official
                    </span>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 mb-0.5 text-[#6B4E96] text-[11px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3 text-[#C9961A]" />
                    <span>Official Mobile Experience</span>
                  </div>

                  <h2 id="app-download-modal-title" className="font-serif text-lg sm:text-xl font-extrabold text-[#29243A] tracking-tight">
                    Raabta<span className="text-[#C81E5A]">Now</span> Android App
                  </h2>

                  <p className="text-xs sm:text-sm text-[#6B4E96] font-urdu mt-0.5 text-center font-semibold" dir="rtl">
                    خاندانی وقار اور مکمل پردہ داری کے ساتھ بااعتماد رشتے
                  </p>
                </div>

                {/* Body: Feature Highlights & QR Code */}
                <div className="px-4 sm:px-5 py-3.5 space-y-3">
                  <div className="grid grid-cols-1 gap-2">
                    <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FFFDF9] border border-[#EEE9F1]">
                      <div className="w-8 h-8 rounded-lg bg-[#F7F3FA] border border-[#E9DFF2] flex items-center justify-center text-[#6B4E96] shrink-0">
                        <Bell className="w-4 h-4" />
                      </div>
                      <div className="text-left text-[13.5px] min-w-0">
                        <span className="font-semibold text-[#30283D] block">Instant Proposal Alerts</span>
                        <span className="text-[#625B6E] text-xs">Never miss an incoming family proposal</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FFFDF9] border border-[#EEE9F1]">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="text-left text-[13.5px] min-w-0">
                        <span className="font-semibold text-[#30283D] block">Optional CNIC &amp; Privacy Controls</span>
                        <span className="text-[#625B6E] text-xs">Zero public photos &amp; email-screened profiles</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FFFDF9] border border-[#EEE9F1]">
                      <div className="w-8 h-8 rounded-lg bg-[#FEF7E0] border border-[#F5C84C]/60 flex items-center justify-center text-[#8A6508] shrink-0">
                        <Zap className="w-4 h-4" />
                      </div>
                      <div className="text-left text-[13.5px] min-w-0">
                        <span className="font-semibold text-[#30283D] block">Fast &amp; Smooth Navigation</span>
                        <span className="text-[#625B6E] text-xs">Quick mobile search &amp; instant Q&amp;A updates</span>
                      </div>
                    </div>
                  </div>

                  {/* QR Code Box */}
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F3FA] border border-[#E9DFF2]">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(PLAY_STORE_URL)}&bgcolor=ffffff&color=29243A`}
                      alt="Scan QR code for Google Play download"
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#EEE9F1] shrink-0 bg-white p-1.5 shadow-2xs"
                    />
                    <div className="text-left text-xs min-w-0">
                      <div className="flex items-center gap-1 font-bold text-[#29243A]">
                        <QrCode className="w-3.5 h-3.5 text-[#6B4E96] shrink-0" />
                        <span>Scan QR to Install</span>
                      </div>
                      <p className="text-xs text-[#625B6E] mt-0.5 leading-snug">
                        Scan with any phone camera to open RaabtaNow directly on Google Play.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="shrink-0 px-4 sm:px-5 py-3.5 flex flex-col items-center gap-2 border-t border-[#EEE9F1] bg-[#FAF8FC]">
                <a
                  href={PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleClose}
                  data-keep-white="true"
                  className="w-full inline-flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl bg-[#29243A] hover:bg-[#38314E] text-white shadow-md transition-all active:scale-[0.99] cursor-pointer"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" viewBox="0 0 512 512">
                    <path fill="#4285F4" d="M32.5 25.1c-3.1 3.5-4.9 8.8-4.9 15.6v430.6c0 6.8 1.8 12.1 4.9 15.6l1.2 1.2 241-241.1v-2.8L33.7 23.9l-1.2 1.2z" />
                    <path fill="#FBBC04" d="M354.2 334.3l-79.5-79.5v-2.8l79.5-79.5 1.8 1 93.9 53.4c26.8 15.2 26.8 40.1 0 55.4l-93.9 53.4-1.9-.9z" />
                    <path fill="#EA4335" d="M274.7 252L32.5 494.2c8.8 9.3 23.3 10.4 39.5 1.3l282.2-160.3-79.5-83.2z" />
                    <path fill="#34A853" d="M274.7 260l79.5-83.2L72 16.5C55.8 7.4 41.3 8.5 32.5 17.8L274.7 260z" />
                  </svg>
                  <div className="text-left leading-tight">
                    <span className="block text-[9px] font-semibold text-white/80 uppercase tracking-widest">
                      GET IT ON
                    </span>
                    <span className="block text-sm sm:text-base font-bold text-white tracking-tight">
                      Google Play
                    </span>
                  </div>
                </a>

                <button
                  type="button"
                  onClick={handleClose}
                  className="text-[13px] font-semibold text-[#514B5D] hover:text-[#29243A] transition-colors py-0.5 cursor-pointer"
                >
                  Continue on Website / ویب سائٹ پر جاری رکھیں
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
