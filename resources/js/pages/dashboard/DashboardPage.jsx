import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useUnlockPricing } from '../../hooks/useUnlockPricing';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import SectionDecorations from '../../components/ui/SectionDecorations';
import { User, Mail, Phone, Clock, CheckCircle2, AlertTriangle, Sparkles, LogOut, ArrowRight, ShieldCheck, Trash2, Ticket } from 'lucide-react';
import SEOHead from '../../components/seo/SEOHead';
import VerificationSection from '../../components/profile/VerificationSection';

export default function DashboardPage() {
  const { user, emailVerified, logout, updateUserPhone, deleteAccount } = useAuth();
  const { feeLabel } = useUnlockPricing(user?.contact_unlock_fee, user?.contact_unlock_original_fee);
  const navigate = useNavigate();

  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneSaving, setPhoneSaving] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [phoneSuccess, setPhoneSuccess] = useState('');

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const isCustomerAccount = user && user.role !== 'admin' && user.role !== 'staff';

  const handleSavePhone = async (e) => {
    e.preventDefault();
    setPhoneSaving(true);
    setPhoneError('');
    setPhoneSuccess('');
    try {
      await updateUserPhone(phoneInput);
      setPhoneSuccess('Phone number saved successfully.');
      setTimeout(() => {
        setIsPhoneModalOpen(false);
        setPhoneSuccess('');
      }, 1000);
    } catch (err) {
      setPhoneError(err.response?.data?.errors?.phone?.[0] || err.response?.data?.message || 'Failed to update phone number.');
    } finally {
      setPhoneSaving(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError('');

    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm permanent account deletion.');
      return;
    }

    setDeleteLoading(true);
    try {
      await deleteAccount(deletePassword);
      setIsDeleteModalOpen(false);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(
        err.response?.data?.errors?.password?.[0] ||
          err.response?.data?.message ||
          'Could not delete account. Please try again.'
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <SEOHead
        title="Dashboard | RaabtaNow"
        isIndexable={false}
      />
      {/* Welcome Banner */}
      <div className="relative isolate bg-gradient-to-br from-[#F7F3FA] via-white to-[#FFFDF9] rounded-3xl p-6 sm:p-8 shadow-[0_12px_36px_-12px_rgba(41,36,58,0.08)] border border-[#E7E0EE] overflow-hidden">
        <SectionDecorations variant="hero" />
        <div className="relative z-10 max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E9DFF2] text-xs font-semibold text-[#29243A]">
            <Sparkles className="w-3.5 h-3.5 text-[#C9961A]" />
            <span>Matrimonial Session Active</span>
          </div>
          <h1 className="text-[28px] sm:text-[36px] md:text-[40px] font-[750] text-[#29243A] tracking-tight leading-tight">
            Assalam-o-Alaikum, {user?.name || 'User'}
          </h1>
          <p className="text-[15.5px] sm:text-base text-[#514B5D] leading-relaxed font-[450]">
            Welcome to RaabtaNow. Your account is secure and private. Manage your profile, partner preferences, and rishta proposals from here.
          </p>
        </div>
      </div>

      {/* Verification Action Banner if not verified */}
      {!emailVerified && (
        <Alert
          variant="warning"
          title="Action Required: Email Verification Pending"
          className="shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-2">
            <p className="text-[14.5px] text-amber-900 leading-relaxed font-medium">
              Your registered email (<strong>{user?.email}</strong>) has not been verified yet. Unverified accounts cannot exchange contact details or unlock matrimonial inquiries.
            </p>
            <Link to="/verify-email" className="shrink-0">
              <Button size="md" variant="gold" icon={ArrowRight} iconPosition="right" className="shadow-xs">
                Verify Email Now
              </Button>
            </Link>
          </div>
        </Alert>
      )}

      {/* Old User Reminder: Add Phone Number */}
      {!user?.phone && (
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-200">
              <Phone className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-[15.5px] font-semibold text-[#30283D]">Add WhatsApp / Contact Number</h4>
                <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Admin Only • Confidential
                </span>
              </div>
              <p className="text-[14px] text-[#514B5D] leading-relaxed">
                Enable RaabtaNow support team to assist you faster with proposal inquiries. Never displayed publicly to other candidates.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="success"
            onClick={() => {
              setPhoneInput(user?.phone || '');
              setPhoneError('');
              setPhoneSuccess('');
              setIsPhoneModalOpen(true);
            }}
            className="whitespace-nowrap shrink-0"
          >
            + Add Number Now
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Account Details Card */}
        <Card className="lg:col-span-2 p-6 sm:p-8 lp-card space-y-6">
          <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#E7E0EE]">
            <div>
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#30283D] tracking-tight">Your Account Profile</h2>
              <p className="text-[13.5px] font-medium text-[#625B6E] mt-0.5">Core authentication and identity credentials</p>
            </div>
            <Badge variant={user?.status === 'active' ? 'success' : 'danger'} size="md" className="font-semibold">
              {user?.status === 'active' ? 'Account Active' : 'Account Suspended'}
            </Badge>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-[#FAF8FC] border border-[#E7E0EE]">
              <div className="w-11 h-11 rounded-xl bg-[#E9DFF2] border border-[#D8CAE8] flex items-center justify-center text-[#6941A5] shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#625B6E] uppercase tracking-wider">Registered Full Name</p>
                <p className="text-[16px] font-semibold text-[#29243A] truncate">{user?.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-[#FAF8FC] border border-[#E7E0EE]">
              <div className="w-11 h-11 rounded-xl bg-[#F4EFFA] border border-[#DFD3EE] flex items-center justify-center text-[#6941A5] shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#625B6E] uppercase tracking-wider">Email Address</p>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <p className="text-[16px] font-semibold text-[#29243A] truncate">{user?.email}</p>
                  {emailVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Unverified
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-[#FAF8FC] border border-[#E7E0EE]">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#625B6E] uppercase tracking-wider">
                    WhatsApp / Contact Number <span className="text-[11px] text-emerald-700 lowercase font-medium">(confidential)</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneInput(user?.phone || '');
                      setPhoneError('');
                      setPhoneSuccess('');
                      setIsPhoneModalOpen(true);
                    }}
                    className="text-[13.5px] text-[#6941A5] hover:text-[#29243A] font-semibold underline cursor-pointer"
                  >
                    {user?.phone ? 'Edit Number' : '+ Add Number'}
                  </button>
                </div>
                <p className="text-[16px] font-semibold text-[#29243A] truncate font-mono mt-0.5">
                  {user?.phone ? (
                    <span className="text-emerald-800 font-mono">📞 {user.phone}</span>
                  ) : (
                    <span className="text-[#777080] text-sm font-normal italic">Not provided yet</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-[#FAF8FC] border border-[#E7E0EE]">
              <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#625B6E] uppercase tracking-wider">Registration Date</p>
                <p className="text-[16px] font-semibold text-[#29243A]">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: 'long' }) : 'Recently Registered'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-[#FAF8FC] border border-[#E7E0EE]">
              <div className="w-11 h-11 rounded-xl bg-[#FEF7E0] border border-[#F3D77D] flex items-center justify-center text-[#8A6508] shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#625B6E] uppercase tracking-wider">Contact Unlock Credits</p>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <p className="text-[16px] font-semibold text-[#29243A]">
                    {user?.unlock_credits ?? 0} {(user?.unlock_credits ?? 0) === 1 ? 'Credit' : 'Credits'} Available
                  </p>
                  {(user?.unlock_credits ?? 0) > 0 ? (
                    <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Ready to unlock accepted proposals
                    </span>
                  ) : (
                    <span className="text-[13px] text-[#625B6E]">
                      1 credit unlocks 1 accepted proposal without paying {feeLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E7E0EE] flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[13.5px] font-medium text-[#625B6E]">Sign out securely when finished:</span>
            <Button
              variant="secondary"
              size="md"
              icon={LogOut}
              onClick={logout}
              className="w-full sm:w-auto"
            >
              Log Out of Account
            </Button>
          </div>
        </Card>

        {/* Matrimonial Profile Card */}
        <div className="space-y-6">
          <Card className="p-6 lp-card space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E9DFF2] text-[#6941A5] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-[19px] font-semibold text-[#30283D]">Matrimonial Biodata</h3>
            </div>
            <p className="text-[14.5px] text-[#514B5D] font-[450] leading-relaxed">
              Create and manage your private matrimonial profile, partner preferences, and discovery status.
            </p>
            <Link to="/profile" className="block pt-1">
              <Button
                variant="primary"
                size="md"
                icon={ArrowRight}
                iconPosition="right"
                className="w-full"
              >
                Go to My Profile
              </Button>
            </Link>
          </Card>
        </div>
      </div>

      {/* Trust & Verification Badges Section */}
      <VerificationSection />

      {/* Danger Zone: Permanent Account Deletion (Customers Only) */}
      {isCustomerAccount && (
        <Card className="p-6 sm:p-8 bg-white border border-rose-200 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-rose-700 font-semibold text-[15.5px]">
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Delete Account Permanently</span>
              </div>
              <p className="text-[14.5px] text-[#514B5D] leading-relaxed max-w-2xl">
                Permanently remove your RaabtaNow account, matrimonial biodata, proposals, shortlists, verification documents, and all active web &amp; mobile sessions. If you only want to pause visibility temporarily, use <strong className="text-[#29243A]">Hide Profile</strong> on <Link to="/profile" className="text-[#6941A5] hover:text-[#29243A] font-semibold underline">My Profile</Link> instead.
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="md"
              icon={Trash2}
              onClick={() => {
                setDeletePassword('');
                setDeleteConfirmText('');
                setDeleteError('');
                setIsDeleteModalOpen(true);
              }}
              className="shrink-0"
            >
              Delete Account
            </Button>
          </div>
        </Card>
      )}

      {/* Delete Account Confirmation Modal (Portaled & Mobile-Safe) */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => !deleteLoading && setIsDeleteModalOpen(false)}
        title="Confirm Permanent Account Deletion"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-[13.5px] text-rose-900 leading-relaxed space-y-1">
            <p className="font-bold text-rose-800">This action cannot be undone.</p>
            <p>
              Your account, matrimonial profile, shortlists, rishta requests, verification documents, and active mobile app sessions will be permanently deleted.
            </p>
          </div>

          {deleteError && (
            <Alert variant="danger" className="text-xs">
              {deleteError}
            </Alert>
          )}

          <form onSubmit={handleDeleteAccount} className="space-y-4">
            <Input
              label='Type "DELETE" to confirm'
              name="confirm_delete"
              type="text"
              placeholder="DELETE"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              required
              autoFocus
            />

            <Input
              label="Current Password"
              name="password"
              type="password"
              placeholder="Enter your account password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleteLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                size="sm"
                isLoading={deleteLoading}
                icon={Trash2}
              >
                Permanently Delete
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Update Phone Modal (Portaled & Mobile-Safe) */}
      <Modal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        title={user?.phone ? 'Update Contact Number' : 'Add WhatsApp / Phone'}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[13.5px] text-emerald-900 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-700 inline mr-1.5 -mt-0.5" />
            <strong>Confidential:</strong> Your phone number is strictly visible to the RaabtaNow support team to assist you. It is never shown to prospective candidates.
          </div>

          {phoneSuccess && (
            <Alert variant="success">{phoneSuccess}</Alert>
          )}

          {phoneError && (
            <Alert variant="danger">{phoneError}</Alert>
          )}

          <form onSubmit={handleSavePhone} className="space-y-4">
            <Input
              label="Mobile / WhatsApp Number"
              name="phone"
              type="tel"
              placeholder="e.g. 03001234567 or +923001234567"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              autoFocus
              required
              helperText="Pakistan mobile format (7 to 25 digits with optional country code)."
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsPhoneModalOpen(false)}
                disabled={phoneSaving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="success"
                size="sm"
                loading={phoneSaving}
              >
                Save Number
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
