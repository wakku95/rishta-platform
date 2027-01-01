import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  EyeOff,
  IdCard,
  UsersRound,
  GraduationCap,
} from 'lucide-react';
import CopyButton from '../ui/CopyButton';
import ShareProfileButton from '../ui/ShareProfileButton';
import GenderAvatar from '../ui/GenderAvatar';
import { addToShortlist, removeFromShortlist } from '../../api/shortlist';
import useAuth from '../../hooks/useAuth';

const URDU_SCRIPT_REGEX = /[\u0600-\u06FF]/;

/**
 * Candidate profile card for "Find Matches" and discovery grids.
 * Preserves all existing data, routes, privacy rules, and actions (copy ID, shortlist, share, view biodata, hide).
 */
export default function ProfileCard({
  profile,
  isInitiallyShortlisted = false,
  onShortlistChange,
  onHide,
  currentUserProfile = null,
}) {
  if (!profile) return null;

  const navigate = useNavigate();
  const { user, authenticated } = useAuth();
  const [isShortlisted, setIsShortlisted] = useState(isInitiallyShortlisted);
  const [loadingShortlist, setLoadingShortlist] = useState(false);

  const viewerProfile = currentUserProfile || user?.profile || null;

  const handleToggleShortlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!authenticated) {
      navigate(`/register?redirect=${encodeURIComponent(`/profiles/${profile.profile_code}`)}`);
      return;
    }

    if (loadingShortlist) return;

    setLoadingShortlist(true);
    try {
      if (isShortlisted) {
        await removeFromShortlist(profile.profile_code);
        setIsShortlisted(false);
        if (onShortlistChange) onShortlistChange(profile.profile_code, false);
      } else {
        await addToShortlist(profile.profile_code);
        setIsShortlisted(true);
        if (onShortlistChange) onShortlistChange(profile.profile_code, true);
      }
    } catch (err) {
      console.error('Shortlist error:', err);
    } finally {
      setLoadingShortlist(false);
    }
  };

  const formatMaritalStatus = (status) => {
    switch (status) {
      case 'never_married':
        return 'Never married';
      case 'divorced':
        return 'Divorced';
      case 'widowed':
        return 'Widowed';
      case 'separated':
        return 'Separated';
      case 'married':
        return 'Married (2nd/3rd Marriage)';
      default:
        return status;
    }
  };

  const formatManagedBy = (managed) => {
    switch (managed) {
      case 'myself':
        return 'Self managed';
      case 'parent':
        return 'Parent managed';
      case 'sibling':
        return 'Sibling managed';
      case 'guardian':
        return 'Guardian managed';
      case 'family':
        return 'Family managed';
      default:
        return managed ? `${managed} managed` : null;
    }
  };

  const faithDisplay =
    profile.religion === 'Islam' && profile.sect
      ? `${profile.religion} · ${profile.sect}`
      : profile.religion;

  const locationDisplay = profile.is_overseas
    ? profile.location_display || [profile.city, profile.country].filter(Boolean).join(', ')
    : profile.city;

  const managedByText = formatManagedBy(profile.managed_by);

  // Match tags strictly when logged-in user's own profile matches
  const isSameCity = Boolean(
    authenticated &&
      viewerProfile?.city &&
      profile.city &&
      String(viewerProfile.city).trim().toLowerCase() === String(profile.city).trim().toLowerCase()
  );

  const isSameSect = Boolean(
    authenticated &&
      viewerProfile?.sect &&
      profile.sect &&
      String(viewerProfile.sect).trim().toLowerCase() === String(profile.sect).trim().toLowerCase()
  );

  const isNewProfile = Boolean(
    profile.created_at &&
      Date.now() - new Date(profile.created_at).getTime() <= 14 * 24 * 60 * 60 * 1000
  );

  const hasIdBadge = Boolean(profile.verifications?.identity_verified);
  const isGuardianId = profile.verifications?.identity_holder_type === 'guardian';
  const hasEducationBadge = Boolean(profile.verifications?.education_verified);

  const heightDisplay =
    profile.height_formatted || (profile.height ? `${profile.height} cm` : null);

  const aboutText = typeof profile.about === 'string' ? profile.about.trim() : '';
  const hasAbout = aboutText !== '';
  const isUrduAbout = !hasAbout || URDU_SCRIPT_REGEX.test(aboutText);

  const hasAnyTag =
    isSameCity ||
    isSameSect ||
    hasIdBadge ||
    hasEducationBadge ||
    profile.is_overseas ||
    isNewProfile;

  const headerIconBtn =
    'w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E0D2EC] bg-white hover:bg-[#EDE4F6] hover:border-[#CBB6DF] text-[#6B2F8F] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2F8F]/40';

  return (
    <article className="group flex flex-col h-full bg-white rounded-[20px] border border-[#E9DFF0] shadow-[0_12px_30px_-10px_rgba(107,47,143,0.14),0_2px_8px_-2px_rgba(35,27,51,0.05)] hover:shadow-[0_18px_36px_-12px_rgba(107,47,143,0.20)] transition-all duration-200 overflow-hidden">
      {/* ===== 4px Brand Gradient Top Accent Line ===== */}
      <div className="h-[4px] w-full bg-gradient-to-r from-[#6B2F8F] to-[#B4175A] shrink-0" aria-hidden="true" />

      {/* ===== Soft Light Lavender Header (#F5EFFA) ===== */}
      <div className="bg-[#F5EFFA] border-b border-[#EAE0F2] px-4 sm:px-5 pt-3 pb-3.5 space-y-2.5">
        {/* Top Row: Profile Code + Managed By on Left, Compact Action Icons on Top-Right */}
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] text-[#6C6280] font-medium truncate min-w-0">
            <span className="font-mono font-bold text-[#3D1756]">#{profile.profile_code}</span>
            {managedByText ? <span> · {managedByText}</span> : null}
          </p>

          <div className="flex items-center gap-1 shrink-0">
            <CopyButton
              text={profile.profile_code}
              label="profile number"
              iconSize="w-3.5 h-3.5"
              className="!w-7 !h-7 !p-0 justify-center !rounded-lg border border-[#E0D2EC] bg-white hover:!bg-[#EDE4F6] hover:border-[#CBB6DF] !text-[#6B2F8F]"
            />

            <ShareProfileButton
              profile={profile}
              mode="icon"
              className="!w-7 !h-7 !rounded-lg !border-[#E0D2EC] !bg-white hover:!bg-[#EDE4F6] hover:!border-[#CBB6DF] !text-[#6B2F8F] [&_svg]:!w-3.5 [&_svg]:!h-3.5"
            />

            <button
              type="button"
              onClick={handleToggleShortlist}
              disabled={loadingShortlist}
              aria-pressed={isShortlisted}
              aria-label={
                authenticated
                  ? isShortlisted
                    ? `Remove profile #${profile.profile_code} from shortlist`
                    : `Save profile #${profile.profile_code} to shortlist`
                  : 'Register free to shortlist this profile'
              }
              title={
                authenticated
                  ? isShortlisted
                    ? 'Saved — click to remove from shortlist'
                    : 'Save to shortlist'
                  : 'Register free to shortlist'
              }
              className={
                isShortlisted
                  ? 'w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E5B635] bg-[#F6C744] text-[#2B1A05] hover:bg-[#EBB930] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2F8F]/40 disabled:opacity-60'
                  : `${headerIconBtn} disabled:opacity-60`
              }
            >
              {isShortlisted ? (
                <BookmarkCheck className="w-3.5 h-3.5 fill-[#2B1A05]/15" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
            </button>

            {onHide && authenticated && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (window.confirm(`Hide ${profile.profile_code} from your discovery results?`)) {
                    onHide(profile.profile_code, profile);
                  }
                }}
                aria-label={`Hide profile #${profile.profile_code} from your discovery results`}
                title="Not interested / Hide"
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E0D2EC] bg-white hover:bg-rose-50 hover:border-rose-300 text-[#6B2F8F] hover:text-rose-700 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
              >
                <EyeOff className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main Row: Clean White Avatar Circle + Age/City + Gender & Right-Aligned Wrapping Badges */}
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-12 h-12 rounded-full bg-white border-2 border-[#D9C6E8] flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
            <GenderAvatar
              gender={profile.gender}
              size="md"
              className="!w-full !h-full !rounded-full !border-0 !bg-white !shadow-none block"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-[18px] sm:text-[19.5px] font-bold text-[#3D1756] leading-tight truncate">
              {profile.age} yrs{locationDisplay ? ` · ${locationDisplay}` : ''}
            </h3>

            {(profile.gender || hasAnyTag) && (
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 mt-1">
                {profile.gender && (
                  <span className="text-[12.5px] text-[#6C6280] font-medium shrink-0">
                    {String(profile.gender).toLowerCase() === 'male' ? 'Groom' : 'Bride'}
                  </span>
                )}

                {hasAnyTag && (
                  <div className="flex flex-wrap items-center justify-end gap-1 ml-auto">
                    {isSameCity && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FCE7F0] text-[#9D1450] whitespace-nowrap">
                        Same city
                      </span>
                    )}
                    {isSameSect && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FCE7F0] text-[#9D1450] whitespace-nowrap">
                        Same sect
                      </span>
                    )}
                    {!isSameCity && !isSameSect && isNewProfile && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FCE7F0] text-[#9D1450] whitespace-nowrap">
                        New profile
                      </span>
                    )}
                    {profile.is_overseas && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF9FA] text-[#0B5F73] border border-[#CBEAF0] whitespace-nowrap">
                        Overseas
                      </span>
                    )}
                    {hasIdBadge &&
                      (isGuardianId ? (
                        <span
                          title="Parent or Guardian CNIC & live selfie reviewed by Admin (candidate photo not collected)."
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF9FA] text-[#0B5F73] border border-[#CBEAF0] whitespace-nowrap"
                        >
                          <UsersRound className="w-3 h-3 shrink-0" />
                          <span>Parent / Guardian ID</span>
                        </span>
                      ) : (
                        <span
                          title="Candidate's own ID document was submitted to RaabtaNow."
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#166545] border border-[#C6EBD8] whitespace-nowrap"
                        >
                          <IdCard className="w-3 h-3 shrink-0" />
                          <span>ID Submitted</span>
                        </span>
                      ))}
                    {hasEducationBadge && (
                      <span
                        title="Education document submitted to RaabtaNow."
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white text-[#5B2A82] border border-[#E0D2EC] whitespace-nowrap"
                      >
                        <GraduationCap className="w-3 h-3 shrink-0" />
                        <span>Education Submitted</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===== Card Body ===== */}
      <div className="flex-1 flex flex-col px-4 sm:px-5 pt-4 pb-4">
        {/* 2-Column Details Grid (Clean typography, no boxes) */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 mb-4">
          {profile.education && (
            <div className="min-w-0">
              <dt className="text-[12.5px] font-medium text-[#6C6280] leading-tight">Education</dt>
              <dd
                className="text-[15px] font-bold text-[#231B33] leading-snug mt-0.5 truncate"
                title={profile.education}
              >
                {profile.education}
              </dd>
            </div>
          )}

          {profile.profession && (
            <div className="min-w-0">
              <dt className="text-[12.5px] font-medium text-[#6C6280] leading-tight">Profession</dt>
              <dd
                className="text-[15px] font-bold text-[#231B33] leading-snug mt-0.5 truncate"
                title={profile.profession}
              >
                {profile.profession}
              </dd>
            </div>
          )}

          {heightDisplay && (
            <div className="min-w-0">
              <dt className="text-[12.5px] font-medium text-[#6C6280] leading-tight">Height</dt>
              <dd className="text-[15px] font-bold text-[#231B33] leading-snug mt-0.5 truncate">
                {heightDisplay}
              </dd>
            </div>
          )}

          {profile.marital_status && (
            <div className="min-w-0">
              <dt className="text-[12.5px] font-medium text-[#6C6280] leading-tight">Marital status</dt>
              <dd className="text-[15px] font-bold text-[#231B33] leading-snug mt-0.5 truncate">
                {formatMaritalStatus(profile.marital_status)}
              </dd>
            </div>
          )}

          {faithDisplay && (
            <div className="col-span-2 min-w-0">
              <dt className="text-[12.5px] font-medium text-[#6C6280] leading-tight">Faith and sect</dt>
              <dd className="text-[15px] font-bold text-[#231B33] leading-snug mt-0.5 truncate">
                {faithDisplay}
              </dd>
            </div>
          )}
        </dl>

        {/* Bottom Stack (Pinned cleanly to bottom for equal card alignment) */}
        <div className="mt-auto space-y-2.5">
          {/* About Box (#FFF7DF, border #F3DC94, label #7A5600, compact fixed height, max 2 lines) */}
          <div className="h-[84px] rounded-2xl bg-[#FFF7DF] border border-[#F3DC94] px-3.5 py-2.5 flex flex-col">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#7A5600] mb-0.5">
              ABOUT
            </span>
            <p
              dir={hasAbout ? 'auto' : 'rtl'}
              className={`line-clamp-2 ${
                isUrduAbout
                  ? 'font-urdu text-[13.5px] leading-[1.85] text-[#231B33] text-right'
                  : 'text-[13.5px] leading-[1.45] text-[#231B33] font-medium'
              }`}
            >
              {hasAbout ? aboutText : 'ابھی کچھ نہیں لکھا'}
            </p>
          </div>

          {/* Primary Gold CTA Button (#F6C744, text #2B1A05, height 48px) */}
          <Link
            to={`/profiles/${profile.profile_code}`}
            aria-label={`View biodata of candidate #${profile.profile_code}`}
            className="w-full h-[48px] px-4 rounded-xl bg-[#F6C744] hover:bg-[#EBB930] active:scale-[0.99] text-[#2B1A05] font-bold text-[15px] inline-flex items-center justify-center gap-1.5 shadow-[0_6px_16px_-4px_rgba(246,199,68,0.55)] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] focus-visible:ring-offset-2"
          >
            <span>View candidate biodata</span>
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
