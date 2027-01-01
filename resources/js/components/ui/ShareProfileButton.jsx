import React, { useState } from 'react';
import { Share2, Check, Copy, AlertCircle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

/**
 * Reusable Matrimonial Profile Share Button (Mobile Native Share + Desktop WhatsApp / Copy Link Modal).
 */
export default function ShareProfileButton({
  profile,
  mode = 'button', // 'icon' | 'button'
  size = 'sm',     // 'sm' | 'md'
  label = 'Share Profile',
  isOwnProfile = false,
  className = '',
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);

  if (!profile?.profile_code) return null;

  const origin = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://raabtanow.com';

  const profileUrl = `${origin}/profiles/${profile.profile_code}`;

  const genderLabel = profile.gender
    ? `${String(profile.gender).charAt(0).toUpperCase()}${String(profile.gender).slice(1)}`
    : null;

  const cleanField = (val) => {
    if (!val) return null;
    const lower = String(val).trim().toLowerCase();
    if (!lower || ['other', 'prefer not to say', 'n/a', 'none'].includes(lower)) return null;
    return String(val).trim();
  };

  const summaryParts = [
    profile.age ? `${profile.age} yrs` : null,
    genderLabel,
    cleanField(profile.profession) || cleanField(profile.education),
    cleanField(profile.city),
  ].filter(Boolean);

  const summaryLine = summaryParts.length > 0
    ? `${summaryParts.join(' • ')}`
    : `Candidate #${profile.profile_code}`;

  const shareTitle = `Matrimonial Profile #${profile.profile_code} | RaabtaNow`;
  const shareMessage = isOwnProfile
    ? `Assalam-o-Alaikum, view matrimonial biodata #${profile.profile_code} (${summaryLine}) on RaabtaNow:`
    : `Assalam-o-Alaikum, please check this matrimonial profile on RaabtaNow — Candidate #${profile.profile_code} (${summaryLine}):`;

  const fullWhatsAppText = `${shareMessage}\n${profileUrl}`;
  const whatsAppUrl = `https://wa.me/?text=${encodeURIComponent(fullWhatsAppText)}`;

  const isMobileDevice = () => {
    if (typeof navigator === 'undefined') return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  };

  const handleShareClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const shouldWarnInactiveOwn = isOwnProfile && profile.profile_status && profile.profile_status !== 'active';

    if (!shouldWarnInactiveOwn && isMobileDevice() && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareMessage,
          url: profileUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }
      }
    }

    setModalOpen(true);
  };

  const copyToClipboard = async (textToCopy, type) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }

      if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2200);
      } else {
        setCopiedFull(true);
        setTimeout(() => setCopiedFull(false), 2200);
      }
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  return (
    <>
      {mode === 'icon' ? (
        <button
          type="button"
          onClick={handleShareClick}
          title="Share profile link (WhatsApp / copy link)"
          aria-label={`Share profile #${profile.profile_code}`}
          className={`w-9 h-9 inline-flex items-center justify-center rounded-xl border bg-white border-[#DDD5E7] text-[#51475D] hover:text-[#29243A] hover:bg-[#E9DFF2] hover:border-[#CDBDE0] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C84C] focus-visible:ring-offset-1 ${className}`}
        >
          <Share2 className="w-[18px] h-[18px]" />
        </button>
      ) : (
        <Button
          type="button"
          variant="secondary"
          size={size}
          icon={Share2}
          onClick={handleShareClick}
          className={`font-semibold ${className}`}
        >
          {label}
        </Button>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Share Profile #${profile.profile_code}`}
        subtitle="Send this public matrimonial biodata to family or guardians"
        maxWidth="max-w-md"
      >
        <div
          className="space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          {isOwnProfile && profile.profile_status && profile.profile_status !== 'active' && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Your profile is currently <strong>{profile.profile_status}</strong>. Activate your profile first so anyone opening this link can view your biodata.
              </span>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#F7F3FA] border border-[#E9DFF2] space-y-1">
            <div className="text-xs font-bold text-[#6B4E96] uppercase tracking-wider">
              Candidate #{profile.profile_code}
            </div>
            <div className="text-sm font-bold text-[#29243A]">
              {summaryLine}
            </div>
            <div className="text-[11px] text-[#77717E] truncate">
              {profileUrl}
            </div>
          </div>

          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-keep-white="true"
            onClick={() => setModalOpen(false)}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-5.824 4.74-10.563 10.564-10.563 5.826 0 10.564 4.738 10.564 10.564 0 5.826-4.74 10.542-10.191 10.942z" />
            </svg>
            <span>Share on WhatsApp</span>
          </a>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={copiedLink ? Check : Copy}
              onClick={() => copyToClipboard(profileUrl, 'link')}
              className="w-full justify-center"
            >
              {copiedLink ? 'Link Copied!' : 'Copy Profile Link'}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={copiedFull ? Check : Copy}
              onClick={() => copyToClipboard(fullWhatsAppText, 'full')}
              className="w-full justify-center"
            >
              {copiedFull ? 'Message Copied!' : 'Copy with Details'}
            </Button>
          </div>

          <p className="text-[11px] text-[#77717E] text-center">
            Only public biodata is shared. Private photos and phone numbers remain protected.
          </p>
        </div>
      </Modal>
    </>
  );
}
