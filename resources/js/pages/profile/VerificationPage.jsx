import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import VerificationSection from '../../components/profile/VerificationSection';
import SEOHead from '../../components/seo/SEOHead';

export default function VerificationPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      <SEOHead title="Identity Verification — RaabtaNow" />

      {/* Header with back navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E7E0EE]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link 
              to="/dashboard" 
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#6941A5] hover:text-[#29243A] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
          <h1 className="text-[28px] sm:text-[34px] font-[750] text-[#29243A] tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-[#6941A5]" />
            <span>Identity &amp; Trust Verification</span>
          </h1>
          <p className="text-[15px] text-[#514B5D] mt-1">
            Submit your government CNIC and live selfie to earn the ID Submitted badge.
          </p>
        </div>
      </div>

      {/* Main Verification Section */}
      <VerificationSection />
    </div>
  );
}
