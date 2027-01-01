import React, { useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import { Mail, UserCircle, Settings, ShieldAlert, ArrowRight } from 'lucide-react';

export default function OnboardingBanner() {
  const { user, authenticated, emailVerified, hasProfile, hasPreferences, profileStatus } = useContext(AuthContext);
  const location = useLocation();

  if (!authenticated) return null;
  if (profileStatus === 'active') return null;
  if (['admin', 'staff'].includes(user?.role) && location.pathname.startsWith('/admin')) return null;

  let config = null;

  if (!emailVerified) {
    config = {
      titleEng: 'Verify your email to continue.',
      titleUrdu: 'اپنا ای میل تصدیق کریں تاکہ آپ آگے بڑھ سکیں۔',
      descEng: 'Please check your inbox for the verification link.',
      descUrdu: 'براہ کرم تصدیقی لنک کے لیے اپنا ان باکس چیک کریں۔',
      icon: <Mail className="w-5 h-5 text-amber-700" />,
      link: '/verify-email',
      buttonText: 'Verify Email',
      bgColor: 'bg-[#FEF9E7]',
      borderColor: 'border-[#F3D77D]',
      iconBg: 'bg-[#FEF2C8] border-[#F3D77D]',
    };
  } else if (!hasProfile) {
    config = {
      titleEng: 'Complete Your Matrimonial Profile.',
      titleUrdu: 'اپنا رشتہ پروفائل مکمل کریں۔',
      descEng: 'Complete your basic information to start finding suitable rishtas.',
      descUrdu: 'مناسب رشتے تلاش کرنے کے لیے اپنی بنیادی معلومات مکمل کریں۔',
      icon: <UserCircle className="w-5 h-5 text-[#6B4E96]" />,
      link: '/profile/edit',
      buttonText: 'Create Profile',
      bgColor: 'bg-[#F7F3FA]',
      borderColor: 'border-[#E2D4EE]',
      iconBg: 'bg-[#E9DFF2] border-[#D8C8E8]',
    };
  } else if (!hasPreferences) {
    config = {
      titleEng: 'Set Partner Preferences.',
      titleUrdu: 'شریک حیات کی ترجیحات سیٹ کریں۔',
      descEng: 'Tell us what you are looking for in a partner.',
      descUrdu: 'ہمیں بتائیں کہ آپ شریک حیات میں کیا خصوصیات تلاش کر رہے ہیں۔',
      icon: <Settings className="w-5 h-5 text-emerald-700" />,
      link: '/profile/preferences',
      buttonText: 'Set Preferences',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      iconBg: 'bg-emerald-100/80 border-emerald-200',
    };
  } else if (profileStatus !== 'active') {
    config = {
      titleEng: 'Activate Your Profile.',
      titleUrdu: 'اپنا پروفائل ایکٹیویٹ کریں۔',
      descEng: 'Review and activate your profile to make it visible to others.',
      descUrdu: 'اپنا پروفائل ایکٹیویٹ کریں تاکہ دوسرے آپ کو دیکھ سکیں۔',
      icon: <ShieldAlert className="w-5 h-5 text-blue-700" />,
      link: '/profile',
      buttonText: 'Activate Now',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      iconBg: 'bg-blue-100/80 border-blue-200',
    };
  }

  if (!config) return null;
  if (location.pathname === config.link) return null;

  return (
    <div className={`mb-5 sm:mb-6 rounded-2xl border ${config.borderColor} ${config.bgColor} shadow-xs overflow-hidden flex flex-col md:flex-row items-stretch md:items-center justify-between p-4 sm:p-5 gap-3.5 sm:gap-4`}>
      <div className="flex items-start md:items-center gap-3.5 w-full">
        <div className={`hidden sm:flex p-2.5 rounded-xl border ${config.iconBg} shrink-0 items-center justify-center`}>
          {config.icon}
        </div>
        <div className="w-full min-w-0 space-y-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3">
            <h3 className="font-bold text-[#29243A] text-sm sm:text-base">{config.titleEng}</h3>
            <h3 className="font-bold text-[#29243A] font-urdu text-sm sm:text-base text-right" dir="rtl">{config.titleUrdu}</h3>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-3">
            <p className="text-xs sm:text-sm text-[#77717E]">{config.descEng}</p>
            <p className="text-xs sm:text-sm text-[#77717E] font-urdu text-right" dir="rtl">{config.descUrdu}</p>
          </div>
        </div>
      </div>

      <Link
        to={config.link}
        className="lp-btn-yellow shrink-0 w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm"
      >
        <span>{config.buttonText}</span>
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
