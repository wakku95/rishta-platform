import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../hooks/useAuth';
import { getProfile, activateProfile, hideProfile, getProfilePreview } from '../../api/profile';
import Card from '../../components/ui/Card';
import SocialMediaPublicationCard from '../../components/profile/SocialMediaPublicationCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ShareProfileButton from '../../components/ui/ShareProfileButton';
import Alert from '../../components/ui/Alert';
import LoadingState from '../../components/ui/LoadingState';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Modal from '../../components/ui/Modal';
import SectionDecorations from '../../components/ui/SectionDecorations';
import VerificationSection from '../../components/profile/VerificationSection';
import {
  User,
  HeartHandshake,
  Calendar,
  MapPin,
  GraduationCap,
  Briefcase,
  Ruler,
  Users,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
  Edit,
  Sliders,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Lock,
  Check,
  X,
} from 'lucide-react';

export default function ProfilePage() {
  const { user, emailVerified, refreshUser } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: profile = null, isLoading: loading } = useQuery({
    queryKey: ['myProfile'],
    queryFn: async () => {
      try {
        const res = await getProfile();
        return res.data;
      } catch (err) {
        if (err.response?.status === 404) return null;
        throw err;
      }
    },
  });

  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Public Preview Modal state
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const [confirmModal, setConfirmModal] = useState({
    open: false,
    title: '',
    message: '',
    action: null,
    confirmVariant: 'primary',
  });

  const handleOpenPreview = async () => {
    setPreviewModalOpen(true);
    setPreviewLoading(true);
    try {
      const res = await getProfilePreview();
      if (res.data) {
        setPreviewData(res.data);
      }
    } catch (err) {
      if (err.response?.status !== 404) {
        console.error('Failed to load profile preview:', err);
      }
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleActivate = async () => {
    setActionLoading(true);
    setActionSuccess('');
    setError('');
    try {
      const res = await activateProfile();
      queryClient.setQueryData(['myProfile'], res.data);
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      await refreshUser();
      setActionSuccess('Your matrimonial profile is now active and discoverable.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not activate profile.');
    } finally {
      setActionLoading(false);
      setConfirmModal({ ...confirmModal, open: false });
    }
  };

  const handleHide = async () => {
    setActionLoading(true);
    setActionSuccess('');
    setError('');
    try {
      const res = await hideProfile();
      queryClient.setQueryData(['myProfile'], res.data);
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      await refreshUser();
      setActionSuccess('Your profile has been hidden from search results.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not hide profile.');
    } finally {
      setActionLoading(false);
      setConfirmModal({ ...confirmModal, open: false });
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <LoadingState text="Loading your matrimonial profile..." />
      </div>
    );
  }

  // EMPTY STATE: User does not have a profile yet
  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Card className="p-8 sm:p-12 text-center space-y-6 lp-card">
          <div className="w-16 h-16 mx-auto rounded-2xl brand-logo-gradient flex items-center justify-center text-white shadow-xl shadow-[#E11D74]/20 border border-white/20">
            <HeartHandshake className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-2 max-w-md mx-auto">
            <h1 className="text-[28px] sm:text-[34px] font-[750] text-[#29243A] tracking-tight">
              Create Your Matrimonial Profile
            </h1>
            <p className="text-[15.5px] sm:text-base text-[#514B5D] font-[450] leading-relaxed">
              Create your profile using structured options. Your personal contact details and private introduction remain strictly protected.
            </p>
          </div>

          <div className="pt-2">
            <Link to="/profile/edit">
              <Button
                variant="primary"
                size="lg"
                icon={Sparkles}
                iconPosition="right"
                className="px-8 py-3.5"
              >
                Create My Profile
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const completion = profile.completion_percentage ?? 0;
  const preferences = profile.preferences;

  // Activation checklist calculations
  const isEmailOk = Boolean(emailVerified);
  const isBasicComplete = Boolean(
    profile.gender &&
    profile.date_of_birth &&
    profile.religion &&
    (profile.religion === 'Islam' ? profile.sect : true) &&
    profile.city &&
    profile.education &&
    profile.profession &&
    profile.marital_status &&
    profile.height &&
    profile.managed_by
  );
  const isPreferencesSet = Boolean(
    preferences &&
    preferences.preferred_gender &&
    preferences.min_age &&
    preferences.max_age
  );
  const canActivate = isEmailOk && isBasicComplete && isPreferencesSet;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <Badge variant="success" size="md" className="font-bold">Active & Discoverable</Badge>;
      case 'hidden':
        return <Badge variant="warning" size="md" className="font-bold">Hidden from Search</Badge>;
      default:
        return <Badge variant="neutral" size="md" className="font-bold">Draft Profile</Badge>;
    }
  };

  const getManagedByLabel = (key) => {
    const map = {
      myself: 'Myself (Candidate)',
      parent: 'Parent (Father / Mother)',
      sibling: 'Brother / Sister',
      guardian: 'Guardian',
      family: 'Other Family Member',
    };
    return map[key] || key;
  };

  const getMaritalStatusLabel = (key) => {
    const map = {
      never_married: 'Never Married',
      divorced: 'Divorced',
      widowed: 'Widowed',
      separated: 'Separated',
      married: 'Married (2nd / 3rd Marriage)',
    };
    return map[key] || key;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Feedback Alerts */}
      {actionSuccess && (
        <Alert variant="success" title="Success" className="border border-emerald-500/40 shadow-xs">
          {actionSuccess}
        </Alert>
      )}

      {error && (
        <Alert variant="danger" title="Notice" className="border border-rose-500/40 shadow-xs">
          {error}
        </Alert>
      )}

      {/* Header Banner */}
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-[#F7F3FA] via-white to-[#FFFDF9] rounded-3xl p-6 sm:p-8 shadow-[0_12px_36px_-12px_rgba(41,36,58,0.08)] border border-[#E7E0EE] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <SectionDecorations variant="hub" />
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider bg-[#E9DFF2] text-[#29243A] px-3 py-1 rounded-lg border border-[#D8CAE8] font-bold">
              {profile.profile_code}
            </span>
            {getStatusBadge(profile.profile_status)}
            <Badge variant={(user?.unlock_credits ?? 0) > 0 ? 'gold' : 'neutral'} size="md" className="font-semibold">
              Unlock Credits: {user?.unlock_credits ?? 0}
            </Badge>
          </div>
          <h1 className="text-[28px] sm:text-[34px] font-[750] tracking-tight text-[#29243A] leading-tight">
            {profile.profession} ({profile.age} yrs)
          </h1>
          <p className="text-[15px] text-[#514B5D] font-[450]">
            {profile.city}, {profile.country || 'Pakistan'} • Managed by <strong className="text-[#30283D] font-semibold">{getManagedByLabel(profile.managed_by)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Public Profile Preview Button */}
          <Button
            variant="secondary"
            size="md"
            icon={Eye}
            onClick={handleOpenPreview}
            className="font-bold shadow-sm"
          >
            Public Preview
          </Button>

          {/* Share Own Public Profile Button */}
          <ShareProfileButton
            profile={profile}
            mode="button"
            size="md"
            label="Share My Profile"
            isOwnProfile={true}
            className="font-bold shadow-sm"
          />

          <Link to="/profile/edit">
            <Button variant="secondary" size="md" icon={Edit} className="font-bold shadow-sm">
              Edit Biodata
            </Button>
          </Link>

          {profile.profile_status === 'draft' && (
            <Button
              variant="gold"
              size="md"
              icon={CheckCircle2}
              loading={actionLoading}
              onClick={() => {
                if (!canActivate) {
                  setError('Please complete the activation requirements below before activating.');
                  return;
                }
                setConfirmModal({
                  open: true,
                  title: 'Activate Matrimonial Profile',
                  message: 'Your profile will become active and discoverable to compatible matches. You can hide it at any time.',
                  action: handleActivate,
                  confirmVariant: 'primary',
                });
              }}
              className="font-bold shadow-sm"
            >
              Activate Profile
            </Button>
          )}

          {profile.profile_status === 'active' && (
            <Button
              variant="secondary"
              size="md"
              icon={EyeOff}
              loading={actionLoading}
              onClick={() => {
                setConfirmModal({
                  open: true,
                  title: 'Hide Profile from Search',
                  message: 'When hidden, your profile will not appear in search or discovery.',
                  action: handleHide,
                  confirmVariant: 'danger',
                });
              }}
              className="font-bold border-stone-300 text-stone-800 shadow-sm"
            >
              Hide Profile
            </Button>
          )}

          {profile.profile_status === 'hidden' && (
            <Button
              variant="gold"
              size="md"
              icon={Eye}
              loading={actionLoading}
              onClick={handleActivate}
              className="font-bold shadow-sm"
            >
              Unhide & Activate
            </Button>
          )}
        </div>
      </div>

      {/* Activation Requirements Checklist Card (Shown when Draft or Hidden) */}
      {profile.profile_status !== 'active' && (
        <Card className="p-6 lp-card space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E7E0EE]">
            <h2 className="text-[19px] font-bold text-[#30283D] flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#9D174D]" />
              Profile Activation Requirements
            </h2>
            <span className="text-xs font-semibold text-[#625B6E]">
              {canActivate ? 'All Requirements Met ✓' : 'Incomplete'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13.5px] font-medium">
            <div className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
              isEmailOk ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {isEmailOk ? <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <X className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
              <div>
                <span className="font-semibold block text-[#29243A]">1. Verified Email</span>
                <span>{isEmailOk ? 'Email address verified' : 'Email verification required'}</span>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
              isBasicComplete ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {isBasicComplete ? <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <X className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
              <div>
                <span className="font-semibold block text-[#29243A]">2. Basic Biodata (60%)</span>
                <span>{isBasicComplete ? 'All 10 core fields filled' : 'Complete all 10 core fields'}</span>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
              isPreferencesSet ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {isPreferencesSet ? <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <X className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
              <div>
                <span className="font-semibold block text-[#29243A]">3. Partner Preferences (30%)</span>
                <span>{isPreferencesSet ? 'Preferences configured' : 'Set partner preferences'}</span>
              </div>
            </div>
          </div>

          <p className="text-[13.5px] text-[#625B6E]">
            💡 <em>Note:</em> &ldquo;About Candidate&rdquo; and &ldquo;Family Background&rdquo; (10%) are optional and not required to activate your profile.
          </p>
        </Card>
      )}

      {/* Completion Meter Card */}
      <Card className="p-6 lp-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#6941A5]" />
            <h2 className="text-[18px] font-bold text-[#30283D]">Profile Completion Score</h2>
          </div>
          <span className="text-sm font-bold text-[#6941A5]">{completion}% / 100%</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-3 bg-[#F3EFF8] rounded-full overflow-hidden border border-[#E2D9EC]">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              completion >= 90
                ? 'bg-emerald-500'
                : completion >= 60
                ? 'bg-amber-500'
                : 'bg-gradient-to-r from-magenta-500 to-purple-600'
            }`}
            style={{ width: `${completion}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1 font-normal">
          <span>• <strong className="text-slate-300">Basic Biodata:</strong> 60% (10 fields @ 6% each)</span>
          <span>• <strong className="text-slate-300">About &amp; Family Bio:</strong> 10% (Admin Reviewed)</span>
          <span>• <strong className="text-slate-300">Partner Preferences:</strong> 30% (8 match criteria)</span>
        </div>
      </Card>

      {/* Biodata Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Main Biodata Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card: Public Matrimonial Biodata */}
          <Card className="p-6 sm:p-8 bg-navy-800 border border-slate-750 shadow-md space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-750">
              <div>
                <h2 className="text-lg font-serif font-extrabold text-white">
                  Public Matrimonial Biodata
                </h2>
                <p className="text-xs text-slate-400 font-normal">
                  Standardized fields visible during prospective match discovery.
                </p>
              </div>
              <Link to="/profile/edit">
                <Button variant="ghost" size="sm" icon={Edit} className="text-magenta-400 hover:text-magenta-300 font-bold">
                  Edit
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <User className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">Gender</span>
                  <span className="text-sm font-bold text-white capitalize">{profile.gender}</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <Calendar className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">Age</span>
                  <span className="text-sm font-bold text-white">
                    {profile.age} years old <span className="text-xs text-slate-400 font-normal">(DOB: {profile.date_of_birth})</span>
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <Ruler className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">Height</span>
                  <span className="text-sm font-bold text-white">{profile.height_formatted}</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <MapPin className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">City & Location</span>
                  <span className="text-sm font-bold text-white">
                    {profile.is_overseas ? '🌍 ' : ''}{profile.city}, {profile.country || 'Pakistan'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <GraduationCap className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">Highest Education</span>
                  <span className="text-sm font-bold text-white">{profile.education}</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <Briefcase className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">Profession</span>
                  <span className="text-sm font-bold text-white">{profile.profession}</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <Users className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">
                    {profile.religion === 'Islam' ? 'Religion & Sect' : 'Religion'}
                  </span>
                  <span className="text-sm font-bold text-white">
                    {profile.religion}{profile.religion === 'Islam' && profile.sect ? ` (${profile.sect})` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-750 border border-slate-700">
                <HeartHandshake className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase">Marital Status</span>
                  <span className="text-sm font-bold text-white">
                    {getMaritalStatusLabel(profile.marital_status)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Card: About Candidate & Family Background (Admin Reviewed) */}
          <Card className="p-6 sm:p-8 bg-navy-800 border border-slate-750 shadow-md space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-750">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-magenta-400" />
                <h2 className="text-lg font-serif font-extrabold text-white">
                  About Candidate &amp; Family Background
                </h2>
              </div>
              <span className="text-xs font-bold text-cyan-300 bg-cyan-950/40 px-2.5 py-1 rounded-full border border-cyan-500/30 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Reviewed
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-magenta-950/30 border border-magenta-500/30 text-xs text-magenta-200 font-normal">
              🔒 <strong className="text-white font-semibold">Privacy Assurance:</strong> Your Contact Details, Phone Number, Email, Full DOB, Exact Address, and Photos are strictly confidential and never visible publicly (contact details are released only after mutual rishta acceptance and unlock). Your &ldquo;About Candidate&rdquo; and &ldquo;Family Background&rdquo; statements are displayed publicly only after Admin review.
            </div>

            <div className="space-y-4">
              <div className="bg-navy-750 p-4 rounded-xl border border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    About Candidate
                  </span>
                  {profile.about && (
                    profile.is_about_approved ? (
                      <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                        Approved by Admin ✓
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                        Under Admin Review
                      </span>
                    )
                  )}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed font-normal whitespace-pre-line">
                  {profile.about || <em className="text-slate-500">No personal statement entered yet.</em>}
                </p>
              </div>

              <div className="bg-navy-750 p-4 rounded-xl border border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    Family Background
                  </span>
                  {profile.family_background && (
                    profile.is_family_background_approved ? (
                      <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                        Approved by Admin ✓
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                        Under Admin Review
                      </span>
                    )
                  )}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed font-normal whitespace-pre-line">
                  {profile.family_background || <em className="text-slate-500">No family background details entered yet.</em>}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar Column: Partner Preferences & Management */}
        <div className="space-y-6">
          <SocialMediaPublicationCard profile={profile} isActive={canActivate} />
          
          {/* Profile Management Info */}
          <Card className="p-6 bg-navy-800 border border-slate-750 shadow-md space-y-4">
            <h2 className="text-base font-serif font-extrabold text-white pb-2 border-b border-slate-750">
              Profile Management
            </h2>
            <div className="space-y-3">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase block">Managed By</span>
                <span className="text-sm font-extrabold text-white">
                  {getManagedByLabel(profile.managed_by)}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-normal leading-relaxed">
                Indicates whether proposals are handled by the candidate directly or family elders.
              </p>
            </div>
          </Card>

          {/* Partner Preferences Card */}
          <Card className="p-6 bg-navy-800 border border-slate-750 shadow-md space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-750">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-magenta-400" />
                <h2 className="text-base font-serif font-extrabold text-white">
                  Partner Preferences
                </h2>
              </div>
              <Link to="/profile/preferences">
                <Button variant="ghost" size="sm" icon={Edit} className="text-magenta-400 hover:text-magenta-300 font-bold">
                  {preferences ? 'Edit' : 'Add'}
                </Button>
              </Link>
            </div>

            {preferences ? (
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase block">Looking For</span>
                  <span className="font-bold text-white capitalize">
                    {preferences.preferred_gender === 'female' ? 'Bride (Female)' : 'Groom (Male)'}
                  </span>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase block">Age Range</span>
                  <span className="font-bold text-white">
                    {preferences.min_age} to {preferences.max_age} years
                  </span>
                </div>

                {preferences.preferred_cities?.length > 0 && (
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase block">Preferred Cities</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {preferences.preferred_cities.map((city) => (
                        <span key={city} className="text-xs bg-navy-750 text-slate-200 font-medium px-2.5 py-0.5 rounded-lg border border-slate-700">
                          {city}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {preferences.preferred_religion && (
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase block">Preferred Religion</span>
                    <span className="font-bold text-white">{preferences.preferred_religion}</span>
                  </div>
                )}

                {preferences.preferred_religion === 'Islam' && preferences.preferred_sect && (
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase block">Preferred Sect</span>
                    <span className="font-bold text-white">{preferences.preferred_sect}</span>
                  </div>
                )}

                {preferences.preferred_education && (
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase block">Preferred Education</span>
                    <span className="font-bold text-white">{preferences.preferred_education}</span>
                  </div>
                )}

                {preferences.preferred_marital_status?.length > 0 && (
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase block">Marital Status</span>
                    <span className="font-bold text-white">
                      {preferences.preferred_marital_status.map(getMaritalStatusLabel).join(', ')}
                    </span>
                  </div>
                )}

                {(preferences.min_height || preferences.max_height) && (
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase block">Height Range</span>
                    <span className="font-bold text-white">
                      {preferences.min_height ? `${preferences.min_height} cm` : 'Any'} – {preferences.max_height ? `${preferences.max_height} cm` : 'Any'}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-4 text-center space-y-3">
                <p className="text-xs text-slate-400 font-normal">
                  You have not configured your partner preferences yet.
                </p>
                <Link to="/profile/preferences">
                  <Button variant="secondary" size="sm" icon={Sliders} className="font-bold w-full">
                    Set Partner Preferences
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Trust & Verification Badges Section */}
      <VerificationSection />

      {/* Confirmation Modal */}
      <ConfirmDialog
        isOpen={confirmModal.open}
        open={confirmModal.open}
        title={confirmModal.title}
        description={confirmModal.message}
        message={confirmModal.message}
        confirmText="Confirm"
        variant={confirmModal.confirmVariant}
        confirmVariant={confirmModal.confirmVariant}
        isLoading={actionLoading}
        loading={actionLoading}
        onConfirm={confirmModal.action}
        onClose={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
      />

      {/* Public Profile Preview Modal */}
      <Modal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title="Public Profile Preview"
        subtitle="This preview shows exactly what other members and families will see during search and discovery."
        maxWidth="max-w-xl"
        footer={
          <Button
            variant="primary"
            size="md"
            onClick={() => setPreviewModalOpen(false)}
            className="font-bold shadow-lg shadow-magenta-500/25"
          >
            Close Preview
          </Button>
        }
      >
        {previewLoading ? (
          <div className="py-8">
            <LoadingState text="Loading public preview..." />
          </div>
        ) : previewData ? (
          <div className="space-y-5">
            {/* Privacy Notice Banner */}
            <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-xs text-emerald-300 font-normal space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Privacy Protection Active
              </p>
              <p className="leading-relaxed">
                Full Date of Birth, Contact Details, Email, Phone Number, Exact Address, and Photos are strictly <strong>excluded</strong> from public view. Your &ldquo;About Candidate&rdquo; and &ldquo;Family Background&rdquo; statements are only shown publicly once approved by Admin.
              </p>
            </div>

            {/* Simulated Public Profile Card */}
            <div className="rounded-2xl border border-slate-750 bg-navy-750 p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-700">
                <div>
                  <span className="font-mono text-xs uppercase tracking-wider bg-navy-900 text-magenta-300 px-2.5 py-1 rounded border border-slate-700 font-bold">
                    {previewData.profile_code}
                  </span>
                  <h3 className="font-serif text-xl font-extrabold text-white mt-2">
                    {previewData.profession} • {previewData.age} years old
                  </h3>
                </div>
                {getStatusBadge(previewData.profile_status)}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Gender</span>
                  <span className="font-extrabold text-white capitalize">{previewData.gender}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Location</span>
                  <span className="font-extrabold text-white">{previewData.city}, Pakistan</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Height</span>
                  <span className="font-extrabold text-white">{previewData.height_formatted}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Education</span>
                  <span className="font-extrabold text-white">{previewData.education}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">
                    {previewData.religion === 'Islam' ? 'Faith & Sect' : 'Religion'}
                  </span>
                  <span className="font-extrabold text-white">
                    {previewData.religion}{previewData.religion === 'Islam' && previewData.sect ? ` (${previewData.sect})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Marital Status</span>
                  <span className="font-extrabold text-white">{getMaritalStatusLabel(previewData.marital_status)}</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-750">
                  <span className="text-slate-400 font-bold block uppercase">Managed By</span>
                  <span className="font-extrabold text-white">{getManagedByLabel(previewData.managed_by)}</span>
                </div>
              </div>

              {/* Approved About Candidate (or pending notice) */}
              {(previewData.about || profile.about) && (
                <div className="pt-3 border-t border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      About Candidate
                    </span>
                    {previewData.about ? (
                      <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                        Visible Publicly ✓
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                        Under Admin Review
                      </span>
                    )}
                  </div>
                  {previewData.about ? (
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                      {previewData.about}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      Currently hidden from public view until approved by Admin.
                    </p>
                  )}
                </div>
              )}

              {/* Approved Family Background (or pending notice) */}
              {(previewData.family_background || profile.family_background) && (
                <div className="pt-3 border-t border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Family Background
                    </span>
                    {previewData.family_background ? (
                      <span className="text-[10px] font-semibold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                        Visible Publicly ✓
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                        Under Admin Review
                      </span>
                    )}
                  </div>
                  {previewData.family_background ? (
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                      {previewData.family_background}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      Currently hidden from public view until approved by Admin.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

