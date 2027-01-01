import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import SectionDecorations from '../../components/ui/SectionDecorations';
import { KeyRound, ArrowLeft, Send } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const response = await api.post('/auth/forgot-password', { email });
      setSuccessMessage(
        response.data.message ||
          'If an account exists with this email address, a password reset link has been dispatched.'
      );
    } catch (err) {
      if (err.response?.status === 429) {
        setError('Too many reset requests. Please wait a few minutes before trying again.');
      } else if (err.response?.status === 422) {
        setError(err.response.data.errors?.email?.[0] || 'Please enter a valid email address.');
      } else {
        setError(err.response?.data?.message || 'Unable to request password reset. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative isolate min-h-[75vh] flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8 overflow-hidden">
      <SectionDecorations variant="faq" />
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#E9DFF2] border border-[#DDD0EA] flex items-center justify-center text-[#29243A] shadow-sm">
            <KeyRound className="w-7 h-7 text-[#6B4E96]" />
          </div>
          <h1 className="text-[30px] sm:text-[34px] font-[750] tracking-tight text-[#29243A]">
            Reset Your Password
          </h1>
          <p className="text-[15px] font-[450] text-[#514B5D]">
            We will send a secure password reset link to your registered email.
          </p>
        </div>

        <Card className="p-6 sm:p-8 bg-white border border-[#E7E0EE] shadow-[0_12px_36px_rgba(41,36,58,0.07)]">
          {successMessage ? (
            <div className="space-y-6 text-center">
              <Alert variant="success" title="Reset Link Dispatched">
                {successMessage}
              </Alert>
              <p className="text-[14px] text-[#625B6E]">
                Please check your email inbox and spam folder for the password reset instructions.
              </p>
              <Link to="/login" className="block w-full">
                <Button variant="secondary" size="lg" className="w-full justify-center">
                  Return to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <Alert variant="danger" onClose={() => setError('')}>
                  {error}
                </Alert>
              )}

              <Input
                label="Registered Email Address"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="e.g. user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                helperText="Enter the email associated with your account."
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isLoading}
                icon={Send}
                className="w-full justify-center text-base font-bold"
              >
                Send Password Reset Link
              </Button>

              <div className="pt-2 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#6941A5] hover:text-[#29243A] underline hover:no-underline transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
