import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import SectionDecorations from '../../components/ui/SectionDecorations';
import { MailCheck, CheckCircle2, RefreshCw, Send, LogOut, ArrowRight } from 'lucide-react';

export default function VerifyEmailPage() {
  const { user, emailVerified, resendVerification, refreshUser, logout } = useAuth();
  const [searchParams] = useSearchParams();

  const isVerifiedFromQuery = searchParams.get('verified') === '1' || searchParams.get('verified') === 'already';
  const hasError = searchParams.get('error');

  const [resendStatus, setResendStatus] = useState({
    sent: false,
    message: '',
    error: '',
    loading: false,
  });

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleResend = async () => {
    setResendStatus({ sent: false, message: '', error: '', loading: true });
    try {
      const res = await resendVerification();
      setResendStatus({
        sent: true,
        message: res.message || 'A fresh verification link has been dispatched to your email address.',
        error: '',
        loading: false,
      });
    } catch (err) {
      if (err.response?.status === 429) {
        setResendStatus({
          sent: false,
          message: '',
          error: 'Please wait a few minutes before requesting another verification email.',
          loading: false,
        });
      } else {
        setResendStatus({
          sent: false,
          message: '',
          error: err.response?.data?.message || 'Could not send verification email. Please try again.',
          loading: false,
        });
      }
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setIsRefreshing(false);
    }
  };

  const isFullyVerified = emailVerified || isVerifiedFromQuery;

  return (
    <div className="relative isolate min-h-[75vh] flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8 overflow-hidden">
      <SectionDecorations variant="faq" />
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div
            className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm border ${
              isFullyVerified
                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                : 'bg-[#E9DFF2] text-[#6B4E96] border-[#DDD0EA]'
            }`}
          >
            {isFullyVerified ? (
              <CheckCircle2 className="w-7 h-7" />
            ) : (
              <MailCheck className="w-7 h-7" />
            )}
          </div>
          <h1 className="text-[30px] sm:text-[34px] font-[750] tracking-tight text-[#29243A]">
            {isFullyVerified ? 'Email Verified' : 'Verify Your Email'}
          </h1>
          <p className="text-[15px] font-[450] text-[#514B5D]">
            {isFullyVerified
              ? 'Your account identity is verified and in good standing.'
              : 'Please confirm your email address to unlock full matrimonial features.'}
          </p>
        </div>

        <Card className="p-6 sm:p-8 bg-white border border-[#E7E0EE] shadow-[0_12px_36px_rgba(41,36,58,0.07)] space-y-5">
          {hasError && (
            <Alert variant="danger" title="Verification Issue">
              {hasError === 'expired'
                ? 'Your email verification link has expired. Please dispatch a fresh link below.'
                : 'The verification link signature is invalid or altered. Please request a new link.'}
            </Alert>
          )}

          {isFullyVerified ? (
            <div className="space-y-5 text-center">
              <Alert variant="success" title="Status: Verified">
                Your email address has been successfully confirmed. You can now access your dashboard.
              </Alert>

              <Link to="/dashboard" className="block w-full">
                <Button
                  variant="primary"
                  size="lg"
                  icon={ArrowRight}
                  iconPosition="right"
                  className="w-full justify-center text-base font-bold"
                >
                  Continue to Dashboard
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#FAF8FC] border border-[#E7E0EE] text-sm text-[#514B5D] leading-relaxed">
                <span className="text-xs font-semibold text-[#51475D] uppercase tracking-wider block mb-1">
                  Registered Email Address
                </span>
                <strong className="text-[#29243A] break-all text-base font-semibold">
                  {user?.email || 'your registered email'}
                </strong>
              </div>

              {resendStatus.sent && (
                <Alert variant="success">
                  {resendStatus.message}
                </Alert>
              )}

              {resendStatus.error && (
                <Alert variant="danger" onClose={() => setResendStatus((prev) => ({ ...prev, error: '' }))}>
                  {resendStatus.error}
                </Alert>
              )}

              <div className="pt-2 flex flex-col gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  isLoading={resendStatus.loading}
                  icon={Send}
                  onClick={handleResend}
                  className="w-full justify-center text-sm font-bold"
                >
                  Resend Verification Email
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  isLoading={isRefreshing}
                  icon={RefreshCw}
                  onClick={handleManualRefresh}
                  className="w-full justify-center font-bold"
                >
                  Refresh Verification Status
                </Button>
              </div>
            </div>
          )}

          {user && (
            <div className="pt-4 border-t border-[#E7E0EE] flex items-center justify-between text-[13.5px] text-[#625B6E]">
              <span>Signed in: <strong className="text-[#29243A] font-semibold">{user.name}</strong></span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 font-semibold text-[#6941A5] hover:text-[#29243A] underline hover:no-underline cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
