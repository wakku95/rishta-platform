import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  GraduationCap,
  Briefcase,
  Ruler,
  HeartHandshake,
  Lock,
  Calendar,
  AlertCircle,
  Bookmark,
  Send,
  CheckCircle,
  XCircle,
  Clock,
  Heart,
  UserPlus,
  Sparkles,
} from 'lucide-react';
import { getPublicProfile } from '../../api/discovery';
import { addToShortlist, removeFromShortlist } from '../../api/shortlist';
import { sendRishtaRequest, acceptRequest, declineRequest, cancelRequest } from '../../api/requests';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import CopyButton from '../../components/ui/CopyButton';
import LoadingState from '../../components/ui/LoadingState';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ContactUnlockModal from '../../components/requests/ContactUnlockModal';
import SendProposalModal from '../../components/requests/SendProposalModal';
import AcceptProposalModal from '../../components/requests/AcceptProposalModal';
import CandidateInquiryModal from './CandidateInquiryModal';
import SEOHead from '../../components/seo/SEOHead';
import {
  getCityLandingSlug,
  getProfessionLandingSlug,
  getSectLandingSlug,
} from '../../data/seoLandingPages';
import useAuth from '../../hooks/useAuth';

export default function CandidateDetailPage() {
  const { profileCode } = useParams();
  const navigate = useNavigate();
  const { user, authenticated, profileStatus, emailVerified, hasProfile, hasPreferences } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Action states
  const [isShortlisted, setIsShortlisted] = useState(false);
  const [shortlistLoading, setShortlistLoading] = useState(false);
  const [activeRequest, setActiveRequest] = useState(null);

  // Dialog & modal states
  const [showSendModal, setShowSendModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [confirmDeclineOpen, setConfirmDeclineOpen] = useState(false);
  const [confirmAcceptOpen, setConfirmAcceptOpen] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [showInactiveModal, setShowInactiveModal] = useState(false);
  const [showInquiryModal, setShowInquiryModal] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [profileCode]);

  const fetchProfile = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await getPublicProfile(profileCode);
      if (res.data) {
        setProfile(res.data);
        if (res.data.viewer_context) {
          setIsShortlisted(Boolean(res.data.viewer_context.is_shortlisted));
          setActiveRequest(res.data.viewer_context.active_request);
        }
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setError('This candidate profile is no longer active or could not be found.');
      } else if (err.response?.status === 403) {
        setError(err.response.data.message || 'Email verification is required to view candidate profiles.');
      } else {
        setError('Failed to load candidate profile. Please check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleShortlist = async () => {
    if (!authenticated) {
      navigate(`/register?redirect=${encodeURIComponent(`/profiles/${profileCode}`)}`);
      return;
    }

    if (shortlistLoading) return;
    setShortlistLoading(true);
    try {
      if (isShortlisted) {
        await removeFromShortlist(profileCode);
        setIsShortlisted(false);
      } else {
        await addToShortlist(profileCode);
        setIsShortlisted(true);
      }
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to update shortlist.' });
    } finally {
      setShortlistLoading(false);
    }
  };

  const handleInitiateRequestClick = () => {
    if (!authenticated) {
      navigate(`/register?redirect=${encodeURIComponent(`/profiles/${profileCode}`)}`);
      return;
    }

    if (activeRequest) {
      if (!activeRequest.is_sender) {
        setActionFeedback({
          type: 'info',
          message: 'This candidate has already sent you a proposal! Please accept or respond to their proposal above instead of sending a new one.',
        });
      } else {
        setActionFeedback({
          type: 'info',
          message: 'You already have an active proposal with this candidate. Track its progress under Proposals.',
        });
      }
      return;
    }

    if (profileStatus !== 'active') {
      setShowInactiveModal(true);
      return;
    }

    setShowSendModal(true);
  };

  const handleSendRequest = async () => {
    setActionLoading(true);
    setActionFeedback(null);
    try {
      const res = await sendRishtaRequest(profileCode);
      setShowSendModal(false);
      setActionFeedback({ type: 'success', message: 'Rishta request sent successfully!' });
      // Update active request in view
      if (res.data) {
        setActiveRequest({
          request_code: res.data.request_code,
          status: res.data.status,
          is_sender: true,
          created_at: res.data.created_at,
          expires_at: res.data.expires_at,
        });
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send Rishta request.';
      setActionFeedback({ type: 'error', message: msg });
      setShowSendModal(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptRequest = async () => {
    if (!activeRequest) return;
    setActionLoading(true);
    try {
      const res = await acceptRequest(activeRequest.request_code);
      setConfirmAcceptOpen(false);
      setActionFeedback({ type: 'success', message: 'Rishta request accepted!' });
      setActiveRequest({
        ...activeRequest,
        status: 'accepted',
      });
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to accept request.' });
      setConfirmAcceptOpen(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeclineRequest = async () => {
    if (!activeRequest) return;
    setActionLoading(true);
    try {
      await declineRequest(activeRequest.request_code);
      setConfirmDeclineOpen(false);
      setActionFeedback({ type: 'info', message: 'Rishta request declined.' });
      setActiveRequest(null);
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to decline request.' });
      setConfirmDeclineOpen(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!activeRequest) return;
    setActionLoading(true);
    try {
      await cancelRequest(activeRequest.request_code);
      setConfirmCancelOpen(false);
      setActionFeedback({ type: 'info', message: 'Rishta request cancelled.' });
      setActiveRequest(null);
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to cancel request.' });
      setConfirmCancelOpen(false);
    } finally {
      setActionLoading(false);
    }
  };

  const formatMaritalStatus = (status) => {
    switch (status) {
      case 'never_married':
        return 'Never Married';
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
        return 'Self (Candidate)';
      case 'parent':
        return 'Parent';
      case 'sibling':
        return 'Brother / Sister';
      case 'guardian':
        return 'Guardian';
      case 'family':
        return 'Family Member';
      default:
        return managed;
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <LoadingState text="Loading candidate matrimonial profile..." />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="font-serif text-2xl font-extrabold text-white">Profile Unavailable</h2>
        <p className="text-sm text-slate-400 font-medium">{error}</p>
        <div className="pt-2">
          <Link to="/search">
            <Button variant="primary" icon={ArrowLeft}>
              Back to Candidate Search
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const faithDisplay = (profile.religion === 'Islam' && profile.sect)
    ? `${profile.religion} (${profile.sect})`
    : profile.religion;

  const citySlug = getCityLandingSlug(profile.city);
  const professionSlug = getProfessionLandingSlug(profile.profession);
  const sectSlug = profile.religion === 'Islam' ? getSectLandingSlug(profile.sect) : null;

  const cleanVal = (v) => {
    if (!v) return null;
    const lower = String(v).trim().toLowerCase();
    if (!lower || ['other', 'prefer not to say', 'n/a', 'none', 'no religion'].includes(lower)) return null;
    return String(v).trim();
  };
  const cleanSect = profile.religion === 'Islam' ? cleanVal(profile.sect) : null;
  const cleanProf = cleanVal(profile.profession);
  const cleanCity = cleanVal(profile.city);
  const cleanEdu = cleanVal(profile.education);

  const seoTitleParts = [
    profile.age ? `${profile.age} Yrs` : null,
    cleanSect,
    profile.gender ? `${profile.gender.charAt(0).toUpperCase()}${profile.gender.slice(1)}` : 'Candidate',
    cleanProf ? `(${cleanProf})` : null,
    cleanCity ? `in ${cleanCity}` : null,
  ].filter(Boolean);
  const seoDescParts = [
    profile.age ? `${profile.age} Yrs` : null,
    cleanSect,
    profile.gender ? `${profile.gender.charAt(0).toUpperCase()}${profile.gender.slice(1)}` : 'Candidate',
    cleanEdu,
    cleanProf,
    cleanCity ? `based in ${cleanCity}` : null,
  ].filter(Boolean);
  const seoTitle = `${seoTitleParts.join(' ') || 'Matrimonial Profile'} | Profile ${profile.profile_code} | RaabtaNow`;
  const seoDesc = `View matrimonial biodata for ${seoDescParts.join(', ') || `Candidate #${profile.profile_code}`}. Explore serious Pakistani marriage proposals privately on RaabtaNow.`;

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        canonicalPath={`/profiles/${profile.profile_code}`}
        isIndexable={true}
      />
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-magenta-400 hover:text-magenta-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Search Results
        </Link>
      </div>

      {actionFeedback && (
        <Alert
          variant={actionFeedback.type === 'error' ? 'danger' : actionFeedback.type === 'success' ? 'success' : 'info'}
          dismissible
          onClose={() => setActionFeedback(null)}
        >
          {actionFeedback.message}
        </Alert>
      )}

      {/* Main Candidate Header Card */}
      <Card className="p-4 sm:p-6 lg:p-8 bg-navy-800 border border-slate-750 shadow-xl space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 sm:pb-6 border-b border-slate-750/80">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Matrimonial Biodata
              </span>
              {profile.verifications?.identity_verified && (
                profile.verifications?.identity_holder_type === 'guardian' ? (
                  <Badge
                    variant="cyan"
                    size="sm"
                    title="Parent or Guardian CNIC & live selfie reviewed by Admin for family accountability (candidate photo not collected)."
                    className="inline-flex items-center gap-1 text-[11px] !bg-cyan-500/20 !text-cyan-300 !border-cyan-400/50 font-bold"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      Parent / Guardian ID Submitted
                      {profile.verifications?.guardian_relation
                        ? ` (${profile.verifications.guardian_relation.charAt(0).toUpperCase()}${profile.verifications.guardian_relation.slice(1)})`
                        : ''}
                    </span>
                  </Badge>
                ) : (
                  <Badge variant="success" size="sm" className="inline-flex items-center gap-1 text-[11px] bg-emerald-500/20 text-emerald-300 border-emerald-500/40">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>ID Submitted</span>
                  </Badge>
                )
              )}
              {profile.verifications?.education_verified && (
                <Badge variant="success" size="sm" className="inline-flex items-center gap-1 text-[11px] bg-purple-500/20 text-purple-300 border-purple-500/40">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Education Submitted</span>
                </Badge>
              )}
              {profile.verifications?.email_verified && (
                <Badge variant="secondary" size="sm" className="inline-flex items-center gap-1 text-[11px] bg-slate-800/80 text-slate-300 border-slate-700/80">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>Email Verified</span>
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Candidate #{profile.profile_code}
              </h1>
              <CopyButton text={profile.profile_code} iconSize="w-5 h-5" label="candidate profile number" />
            </div>
            <p className="text-xs sm:text-sm text-slate-400 font-medium mt-1">
              Profile managed by <strong className="text-white">{formatManagedBy(profile.managed_by)}</strong>
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end">
            <span className="text-2xl sm:text-3xl font-serif font-extrabold text-white">
              {profile.age} years
            </span>
            {citySlug && !profile.is_overseas ? (
              <Link
                to={`/${citySlug}`}
                className="text-xs font-semibold text-magenta-400 hover:text-magenta-300 capitalize flex items-center gap-1 mt-0.5 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                {profile.city}, {profile.country || 'Pakistan'}
              </Link>
            ) : (
              <span className="text-xs font-semibold text-magenta-400 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                {profile.is_overseas ? '🌍 ' : ''}{profile.city}, {profile.country || 'Pakistan'}
              </span>
            )}
          </div>
        </div>

        {/* Action Bar (Shortlist & Rishta Request) */}
        <div className="p-3 sm:p-4 bg-navy-850 rounded-2xl border border-slate-700/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant={isShortlisted ? 'secondary' : 'outline'}
              size="sm"
              icon={Bookmark}
              loading={shortlistLoading}
              onClick={handleToggleShortlist}
              className={isShortlisted ? 'bg-magenta-500/20 border-magenta-500/40 text-magenta-300 font-semibold w-full sm:w-auto justify-center' : 'font-semibold w-full sm:w-auto justify-center'}
            >
              {isShortlisted ? 'Shortlisted' : 'Save to Shortlist'}
            </Button>
          </div>

          {/* Rishta Request Action Context */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {!activeRequest ? (
              <Button
                variant="primary"
                size="sm"
                icon={Send}
                onClick={handleInitiateRequestClick}
                className="font-bold w-full sm:w-auto justify-center shadow-md bg-gradient-to-r from-magenta-600 to-purple-600 hover:from-magenta-500 hover:to-purple-500"
              >
                Send Proposal / تجویز بھیجیں
              </Button>
            ) : activeRequest.status === 'pending' && activeRequest.is_sender ? (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                {activeRequest.admin_status === 'pending_review' ? (
                  <Badge variant="warning" size="sm" className="inline-flex items-center gap-1 font-semibold">
                    <Clock className="w-3 h-3" />
                    <span>Under Admin Review / زیرِ جائزہ</span>
                  </Badge>
                ) : (
                  <Badge variant="info" size="sm" className="inline-flex items-center gap-1 font-semibold">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    <span>Delivered to Candidate / امیدوار کو ارسال</span>
                  </Badge>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmCancelOpen(true)}
                  className="whitespace-nowrap"
                >
                  Cancel Request
                </Button>
              </div>
            ) : activeRequest.status === 'pending' && !activeRequest.is_sender ? (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  variant="success"
                  size="sm"
                  icon={CheckCircle}
                  onClick={() => setConfirmAcceptOpen(true)}
                >
                  Accept Request
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={XCircle}
                  onClick={() => setConfirmDeclineOpen(true)}
                >
                  Decline
                </Button>
              </div>
            ) : activeRequest.status === 'accepted' ? (
              <div className="flex items-center gap-2">
                <Badge variant="success" size="sm" className="inline-flex items-center gap-1.5 py-1.5 px-3">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span className="font-bold">Rishta Request Accepted</span>
                </Badge>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Lock}
                  onClick={() => setShowUnlockModal(true)}
                  className="font-bold shadow-md"
                >
                  Contact & Verification
                </Button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Structured Demographics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-2">
          {/* Faith & Origin */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-navy-850 border border-slate-750 space-y-3">
            <h3 className="font-serif text-xs font-bold text-magenta-400 uppercase tracking-wider pb-1 border-b border-slate-750">
              1. Demographics & Faith
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Gender</span>
                <span className="font-bold text-white capitalize">{profile.gender}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Faith & Sect</span>
                <span className="font-bold text-white">{faithDisplay}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Country</span>
                <span className="font-bold text-white">
                  {profile.is_overseas ? `🌍 ${profile.country}` : (profile.country || 'Pakistan')}
                </span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Current City</span>
                <span className="font-bold text-white">{profile.city}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Marital Status</span>
                <span className="font-bold text-white">{formatMaritalStatus(profile.marital_status)}</span>
              </div>
            </div>
          </div>

          {/* Education & Career */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-navy-850 border border-slate-750 space-y-3">
            <h3 className="font-serif text-xs font-bold text-purple-400 uppercase tracking-wider pb-1 border-b border-slate-750">
              2. Education & Vocation
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Education</span>
                <span className="font-bold text-white">{profile.education}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Profession</span>
                <span className="font-bold text-white">{profile.profession}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Height</span>
                <span className="font-bold text-white">
                  {profile.height_formatted || `${profile.height} cm`}
                </span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400 font-medium">Listing Status</span>
                <span className="font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                  Active for Matrimonial
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Guest Conversion Teaser Banner */}
      {!authenticated && (
        <Card className="p-4 sm:p-6 lg:p-8 bg-gradient-to-r from-magenta-950/70 via-purple-950/60 to-navy-900 border border-magenta-500/40 shadow-2xl rounded-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-magenta-500/20 text-magenta-300 text-xs font-bold border border-magenta-500/30">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Free Matrimonial Registration</span>
              </div>
              <h3 className="font-serif text-lg sm:text-xl font-extrabold text-white">
                Connect with Candidate #{profile.profile_code}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                Register a free profile to shortlist this candidate, view their complete compatibility criteria, and send a formal halal Rishta proposal.
              </p>
            </div>
            <div className="flex sm:flex-col gap-2 shrink-0">
              <Link to={`/register?redirect=${encodeURIComponent(`/profiles/${profile.profile_code}`)}`}>
                <Button variant="primary" size="md" icon={UserPlus} className="font-bold shadow-lg w-full justify-center">
                  Register Free Profile
                </Button>
              </Link>
              <Link to={`/login?redirect=${encodeURIComponent(`/profiles/${profile.profile_code}`)}`}>
                <Button variant="outline" size="sm" className="w-full justify-center">
                  Log In
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Approved Candidate Bio Statement */}
      {profile.about && (
        <Card className="p-4 sm:p-6 lg:p-8 bg-navy-850 border border-slate-750 shadow-md rounded-2xl space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-white/5">
            <span className="w-2 h-2 rounded-full bg-magenta-400"></span>
            <h3 className="font-serif text-base font-bold text-white">About the Candidate</h3>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full ml-auto">
              Reviewed ✓
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal whitespace-pre-line">
            {profile.about}
          </p>
        </Card>
      )}

      {/* Approved Family Background Statement */}
      {profile.family_background && (
        <Card className="p-4 sm:p-6 lg:p-8 bg-navy-850 border border-slate-750 shadow-md rounded-2xl space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-white/5">
            <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
            <h3 className="font-serif text-base font-bold text-white">Family Background / خاندانی پس منظر</h3>
            <span className="text-[10px] font-semibold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-full ml-auto">
              Reviewed ✓
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal whitespace-pre-line">
            {profile.family_background}
          </p>
        </Card>
      )}

      {/* Private Information Protection Notice Card */}
      <Card className="p-4 sm:p-6 lg:p-8 bg-navy-850 border border-slate-750 shadow-md rounded-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy-800 border border-slate-700 flex items-center justify-center text-magenta-400 shrink-0 mt-0.5">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-bold text-white">
              Private Information Strictly Protected
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
              To protect the honor, safety, and privacy of all candidates and their families,
              phone numbers, email addresses, full date of birth, exact home addresses, and
              photographs are never publicly displayed.
            </p>
            <p className="text-xs text-slate-400 font-normal">
              Private contact details are released only after mutual rishta expression of interest,
              recipient acceptance, and explicit consent by both parties. Any About Candidate or
              Family Background text shown above has been reviewed by Admin.
            </p>
          </div>
        </div>
      </Card>

      {/* Modal: Send Structured Proposal */}
      <SendProposalModal
        isOpen={showSendModal}
        onClose={() => setShowSendModal(false)}
        candidate={profile}
        onSuccess={(newReq) => {
          setActionFeedback({
            type: 'success',
            message: 'Your proposal was submitted! It will be delivered to the candidate once approved by our moderation team.',
          });
          setActiveRequest(newReq);
          fetchProfile(true);
        }}
      />

      {/* Confirm Dialog: Cancel Request */}
      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelRequest}
        title="Cancel Rishta Request"
        message="Are you sure you want to cancel your pending Rishta request? Once cancelled, you may re-initiate if needed."
        confirmText="Yes, Cancel Request"
        cancelText="Keep Request"
        variant="danger"
        loading={actionLoading}
      />

      {/* Confirm Dialog: Decline Request */}
      <ConfirmDialog
        isOpen={confirmDeclineOpen}
        onClose={() => setConfirmDeclineOpen(false)}
        onConfirm={handleDeclineRequest}
        title="Decline Rishta Request"
        message="Are you sure you want to decline this Rishta request? Once declined, this candidate will not be able to re-request you."
        confirmText="Decline Request"
        cancelText="Review Again"
        variant="danger"
        loading={actionLoading}
      />

      {/* Modal: Accept Proposal with Q&A Response */}
      <AcceptProposalModal
        isOpen={confirmAcceptOpen}
        onClose={() => setConfirmAcceptOpen(false)}
        request={activeRequest ? { ...activeRequest, candidate_profile: profile } : null}
        onSuccess={() => {
          setActionFeedback({ type: 'success', message: 'Proposal accepted successfully!' });
          fetchProfile(true);
        }}
      />

      {/* Phase 5 Contact Unlock & Payment Modal */}
      {activeRequest && (
        <ContactUnlockModal
          isOpen={showUnlockModal}
          onClose={() => setShowUnlockModal(false)}
          requestCode={activeRequest.request_code}
          candidateProfile={profile}
          onUnlocked={() => {
            fetchProfile(true);
          }}
        />
      )}

      {/* Inactive Profile Warning Modal */}
      <Modal
        isOpen={showInactiveModal}
        onClose={() => setShowInactiveModal(false)}
        title={
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full">
            <span>{!emailVerified ? 'Verification Required' : !hasProfile ? 'Profile Required' : !hasPreferences ? 'Preferences Required' : 'Activation Required'}</span>
            <span className="font-urdu text-lg font-bold" dir="rtl">{!emailVerified ? 'تصدیق درکار ہے' : !hasProfile ? 'پروفائل درکار ہے' : !hasPreferences ? 'ترجیحات درکار ہیں' : 'ایکٹیویشن درکار ہے'}</span>
          </div>
        }
      >
        <div className="space-y-6">
          <div className="flex flex-col gap-4 text-slate-300">
            <p className="text-base text-center">
              {!emailVerified 
                ? 'Please verify your email before sending a rishta request.'
                : !hasProfile
                  ? 'Please create your matrimonial profile before sending a rishta request.'
                  : !hasPreferences
                    ? 'Please set your partner preferences before sending a rishta request.'
                    : 'Please activate your profile before sending a rishta request.'}
            </p>
            <p className="font-urdu text-center text-lg md:text-xl" dir="rtl">
              {!emailVerified
                ? 'رشتہ کی درخواست بھیجنے سے پہلے اپنا ای میل تصدیق کریں۔'
                : !hasProfile
                  ? 'رشتہ کی درخواست بھیجنے سے پہلے اپنا پروفائل مکمل کریں۔'
                  : !hasPreferences
                    ? 'رشتہ کی درخواست بھیجنے سے پہلے شریک حیات کی ترجیحات سیٹ کریں۔'
                    : 'رشتہ کی درخواست بھیجنے سے پہلے اپنا پروفائل ایکٹیویٹ کریں۔'}
            </p>
          </div>
          <div className="bg-navy-900/50 p-4 rounded-xl border border-slate-700/50 text-sm text-slate-400 text-center">
            {!emailVerified
              ? 'Check your inbox for the verification link.'
              : !hasProfile
                ? 'You can easily create your profile in a few steps.'
                : !hasPreferences
                  ? 'Tell us what you are looking for in a partner.'
                  : 'You can check your exact missing requirements on your profile page.'}
          </div>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-slate-700/50">
            <Button variant="secondary" onClick={() => setShowInactiveModal(false)}>
              Cancel
            </Button>
            <Link to={!emailVerified ? '/verify-email' : !hasProfile ? '/profile/edit' : !hasPreferences ? '/profile/preferences' : '/profile'}>
              <Button variant="primary" className="w-full sm:w-auto">
                {!emailVerified ? 'Verify Email' : !hasProfile ? 'Create Profile' : !hasPreferences ? 'Set Preferences' : 'Go to Profile'}
              </Button>
            </Link>
          </div>
        </div>
      </Modal>

      {/* Related City / Category Internal Links */}
      {(citySlug || professionSlug || sectSlug) && (
        <div className="p-4 rounded-2xl bg-navy-800/70 border border-slate-750/80 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-semibold mr-1">Explore related proposals:</span>
          {citySlug && (
            <Link
              to={`/${citySlug}`}
              className="px-3 py-1 rounded-lg bg-navy-900 border border-slate-750 hover:border-magenta-500/50 text-slate-200 hover:text-magenta-300 transition-colors"
            >
              Online Rishta in {profile.city}
            </Link>
          )}
          {professionSlug && (
            <Link
              to={`/${professionSlug}`}
              className="px-3 py-1 rounded-lg bg-navy-900 border border-slate-750 hover:border-magenta-500/50 text-slate-200 hover:text-magenta-300 transition-colors"
            >
              {profile.profession} Rishta
            </Link>
          )}
          {sectSlug && (
            <Link
              to={`/${sectSlug}`}
              className="px-3 py-1 rounded-lg bg-navy-900 border border-slate-750 hover:border-magenta-500/50 text-slate-200 hover:text-magenta-300 transition-colors"
            >
              {profile.sect} Rishta Pakistan
            </Link>
          )}
          <Link
            to="/search"
            className="px-3 py-1 rounded-lg bg-navy-900 border border-slate-750 hover:border-magenta-500/50 text-slate-200 hover:text-magenta-300 transition-colors"
          >
            All Pakistan Profiles
          </Link>
        </div>
      )}
    </div>
  );
}

