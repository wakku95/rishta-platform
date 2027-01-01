import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import Modal from './Modal';
import Button from './Button';

export default function OnboardingModal() {
  const { user, authenticated, emailVerified, hasProfile, hasPreferences, profileStatus } = useContext(AuthContext);
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const isRelevantPage =
    location.pathname.startsWith('/discovery') ||
    location.pathname === '/' ||
    (location.pathname.startsWith('/profiles/') && location.pathname !== '/profile');

  useEffect(() => {
    if (authenticated && !['admin', 'staff'].includes(user?.role) && profileStatus !== 'active' && isRelevantPage) {
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  }, [authenticated, user, profileStatus, location.pathname, isRelevantPage]);

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      title={
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 w-full">
          <span>
            {!emailVerified
              ? 'Verification Required'
              : !hasProfile
                ? 'Profile Required'
                : !hasPreferences
                  ? 'Preferences Required'
                  : 'Activation Required'}
          </span>
          <span className="font-urdu text-sm sm:text-base font-bold text-[#6B4E96]" dir="rtl">
            {!emailVerified
              ? 'تصدیق درکار ہے'
              : !hasProfile
                ? 'پروفائل درکار ہے'
                : !hasPreferences
                  ? 'ترجیحات درکار ہیں'
                  : 'ایکٹیویشن درکار ہے'}
          </span>
        </div>
      }
      footer={
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 w-full">
          <Button variant="secondary" size="sm" onClick={() => setIsOpen(false)} className="w-full sm:w-auto">
            Close
          </Button>
          <Link
            to={!emailVerified ? '/verify-email' : !hasProfile ? '/profile/edit' : !hasPreferences ? '/profile/preferences' : '/profile'}
            onClick={() => setIsOpen(false)}
            className="w-full sm:w-auto"
          >
            <Button variant="primary" size="sm" className="w-full sm:w-auto">
              {!emailVerified ? 'Verify Email' : !hasProfile ? 'Create Profile' : !hasPreferences ? 'Set Preferences' : 'Go to Profile'}
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 text-[#29243A]">
          <p className="text-sm sm:text-base text-center leading-relaxed">
            {!emailVerified
              ? 'Please verify your email address to unlock full platform features.'
              : !hasProfile
                ? 'Please create your matrimonial profile to continue.'
                : !hasPreferences
                  ? 'Please set your partner preferences to continue.'
                  : 'Please activate your profile to send requests and unlock full features.'}
          </p>
          <p className="font-urdu text-center text-base sm:text-lg text-[#4B445A]" dir="rtl">
            {!emailVerified
              ? 'پلیٹ فارم کی تمام سہولیات استعمال کرنے کے لیے اپنا ای میل تصدیق کریں۔'
              : !hasProfile
                ? 'آگے بڑھنے کے لیے اپنا رشتہ پروفائل مکمل کریں۔'
                : !hasPreferences
                  ? 'آگے بڑھنے کے لیے شریک حیات کی ترجیحات سیٹ کریں۔'
                  : 'درخواستیں بھیجنے اور تمام سہولیات استعمال کرنے کے لیے اپنا پروفائل ایکٹیویٹ کریں۔'}
          </p>
        </div>
        <div className="bg-[#F7F3FA] p-3.5 rounded-xl border border-[#E9DFF2] text-xs sm:text-sm text-[#77717E] text-center">
          {!emailVerified
            ? 'Check your inbox for the verification link.'
            : !hasProfile
              ? 'You can easily create your profile in a few steps.'
              : !hasPreferences
                ? 'Tell us what you are looking for in a partner.'
                : 'You can check your exact missing requirements on your profile page.'}
        </div>
      </div>
    </Modal>
  );
}
