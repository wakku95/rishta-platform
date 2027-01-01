import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  HeartHandshake,
  CheckCircle2,
  ArrowRight,
  User,
  LogIn,
  UserPlus,
  Search,
  Sparkles,
  Users,
  Shield,
  Heart,
  Quote,
  ChevronRight,
  MapPin,
  HelpCircle,
  ChevronDown,
  Globe,
  BookOpen,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Alert from '../components/ui/Alert';
import ScrollReveal from '../components/ui/ScrollReveal';
import SEOHead from '../components/seo/SEOHead';
import AppDownloadModal from '../components/ui/AppDownloadModal';
import SectionDecorations from '../components/ui/SectionDecorations';
import MatrimonialHeroAnimation from '../components/ui/MatrimonialHeroAnimation';
import useAuth from '../hooks/useAuth';
import { useTheme } from '../contexts/ThemeContext';
import { useUnlockPricing } from '../hooks/useUnlockPricing';
import {
  cityLandingPages,
  overseasLandingPages,
  categoryLandingPages,
} from '../data/seoLandingPages';
import { guidesData } from '../data/guidesData';

export default function HomePage() {
  const { user, authenticated } = useAuth();
  const { isLight } = useTheme();
  const { feeLabel, originalFeeLabel, hasDiscount } = useUnlockPricing();
  const navigate = useNavigate();

  // Quick Discovery Filter state on Hero
  const [lookingFor, setLookingFor] = useState('female');
  const [selectedCity, setSelectedCity] = useState('');
  const [ageRange, setAgeRange] = useState('21-30');
  const [openFaq, setOpenFaq] = useState(0);

  const faqItems = [
    {
      q: 'What is RaabtaNow and how does online rishta work in Pakistan?',
      a: 'RaabtaNow is a privacy-first Pakistani matrimonial platform created to help individuals and families discover serious marriage proposals (Nikah). Unlike dating apps, RaabtaNow requires email-confirmed registrations, keeps photographs and personal contact details hidden from the public, and only reveals phone numbers when both sides mutually accept a proposal and confirm via SMS OTP.',
    },
    {
      q: 'Is it free to register, search, and send rishta requests?',
      a: 'Yes. It is free to register an account, build your matrimonial biodata, search candidates with demographic filters, shortlist profiles, and send or receive rishta proposal requests. There are no recurring monthly subscriptions.',
    },
    {
      q: 'How does RaabtaNow protect candidate privacy?',
      a: 'Privacy is our founding pillar. No public profile photos are ever shown, helping prevent photo misuse or scraping. Phone numbers, home addresses, and email addresses remain confidential. Other users only see compatibility details such as age, religion, sect, education, profession, city, and profile summary.',
    },
    {
      q: 'How does private photo viewing work?',
      a: 'Photographs are hidden from the public to respect family privacy and modesty. When both candidates mutually agree to exchange photos, private photo viewing is free after admin moderation review. Approved private photos are protected with a dynamic viewer watermark and hold-to-view controls.',
    },
    {
      q: 'When and how are contact details shared between families?',
      a: `Contact information is never shared automatically. First, Candidate A sends a formal proposal request. If Candidate B reviews the biodata and explicitly accepts, Candidate A pays a one-time fee of ${feeLabel} PKR${hasDiscount ? ` (introductory offer, regularly ${originalFeeLabel})` : ''}. Both parties then complete SMS OTP confirmation on their active mobile numbers before contact details are unlocked.`,
    },
    {
      q: 'Is RaabtaNow suitable for families and parents searching for their children?',
      a: 'Yes. RaabtaNow was built to respect Pakistani family traditions. Profiles can be registered and managed directly by candidates, parents, elder siblings, or guardians looking for a dignified, family-involved marriage search.',
    },
  ];

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const query = new URLSearchParams();
    if (lookingFor) query.append('gender', lookingFor);
    if (selectedCity) query.append('city', selectedCity);
    if (ageRange) {
      const [min, max] = ageRange.split('-');
      if (min) query.append('min_age', min);
      if (max) query.append('max_age', max);
    }
    navigate(`/search?${query.toString()}`);
  };

  const flowSteps = [
    {
      num: '1',
      title: 'Dignified Private Profile',
      desc: 'Register free and create your matrimonial biodata without exposing private contacts.',
      badge: 'Free',
      image: '/images/raabtanow/step-profile-creation.jpg',
      alt: 'Pakistani woman thoughtfully creating a dignified matrimonial biodata on a tablet',
    },
    {
      num: '2',
      title: 'Filter & Shortlist',
      desc: 'Browse serious candidates by city, education, profession, and religious compatibility.',
      badge: 'Free',
      image: '/images/raabtanow/step-search-discovery.jpg',
      alt: 'Father and son reviewing filtered matrimonial candidate profiles together',
    },
    {
      num: '3',
      title: 'Two-Way Mutual Consent',
      desc: 'Send a respectful rishta proposal. No contact information is ever shared without mutual consent.',
      badge: 'Consent',
      image: '/images/raabtanow/step-mutual-proposal.jpg',
      alt: 'Formal matrimonial proposal with gold seal representing mutual honor and consent',
    },
    {
      num: '4',
      title: 'SMS OTP Contact Unlock',
      desc: `Once mutually accepted, initiator pays ${feeLabel}${hasDiscount ? ` (was ${originalFeeLabel})` : ''} to unlock mobile contacts via SMS OTP confirmation.`,
      badge: hasDiscount ? `${feeLabel} Offer` : `${feeLabel} Fee`,
      image: '/images/raabtanow/step-contact-unlock.jpg',
      alt: 'Smartphone showing SMS confirmation code and unlocked direct WhatsApp connection',
    },
  ];

  const trustPillars = [
    {
      title: 'Zero Public Photos',
      subtitle: 'Modesty & Security First',
      desc: 'Candidate photos are never exposed publicly or indexed online. Photos are only shared privately after mutual consent and watermark protection.',
      badge: 'Protected Media',
    },
    {
      title: 'Mutual Consent Only',
      subtitle: 'No Unsolicited Calls',
      desc: 'Phone numbers remain strictly hidden until both families review compatibility biodatas, accept the proposal, and verify via SMS OTP.',
      badge: '2-Way Verification',
    },
    {
      title: 'Built for Pakistani Families',
      subtitle: 'Parents & Guardians Welcome',
      desc: 'Profiles can be managed by candidates, parents, or elder siblings—making serious halal matchmaking respectful and transparent.',
      badge: 'Family-Led Search',
    },
  ];

    return (
      <div data-lp-root="true" className="w-full text-[#29243A]">
        <SEOHead
          title="Online Rishta in Pakistan | Serious Proposals | RaabtaNow"
          description="Discover serious marriage proposals across Pakistan with RaabtaNow. Free registration, zero public photos, and mutual-consent family matchmaking."
          canonicalPath="/"
          isIndexable={true}
        />

        {/* =========================================================================
            1. HERO SECTION (#FFFDF9 Warm Off-White + Soft Geometric & Couple Line Art)
            ========================================================================= */}
        <section className="relative isolate bg-[#FFFDF9] border-b border-[#EEE9F1] pt-8 pb-14 sm:pt-12 sm:pb-20 overflow-hidden">
          <SectionDecorations variant="hero" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
              {/* Left Hero Copy & Quick Search */}
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F7F3FA] border border-[#E2D6EE] text-[13px] font-semibold text-[#30283D]">
                  <Sparkles className="w-3.5 h-3.5 text-[#B8860B]" />
                  <span>Online Rishta in Pakistan — Dignified Matrimonial Platform</span>
                </div>

                <div className="space-y-3">
                  <h1 className="text-[32px] sm:text-[42px] lg:text-[48px] font-[750] text-[#29243A] tracking-tight leading-[1.15]">
                    Online Rishta in Pakistan. <br />
                    <span className="bg-gradient-to-r from-[#9E1648] via-[#6941A5] to-[#8C5D12] bg-clip-text text-transparent">
                      Serious Marriage Proposals.
                    </span>{' '}
                    <br />
                    <span>RaabtaNow.</span>
                  </h1>
                  <p className="text-sm sm:text-base font-urdu text-[#6941A5] font-semibold pt-1">
                    &ldquo;رشتہ صرف دو دلوں کے نہیں، دو خاندانوں کے ہوتے ہیں&rdquo;
                  </p>
                </div>

                <p className="text-base sm:text-[17px] text-[#514B5D] leading-[1.65] max-w-xl font-[450]">
                  Discover serious marriage proposals across Pakistan with RaabtaNow — where family tradition meets modern privacy. Zero public photos, no dating swiping culture, and contact details unlocked strictly with mutual consent.
                </p>

                {/* Clear Primary & Secondary CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link to={authenticated ? '/search' : '/register'}>
                    <button
                      type="button"
                      className="lp-btn-yellow inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[15px] font-[650] cursor-pointer"
                    >
                      <span>{authenticated ? 'Browse Candidate Profiles' : 'Create Free Profile'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </Link>
                  <Link to="/how-it-works">
                    <button
                      type="button"
                      className="lp-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-[15px] font-[600] cursor-pointer"
                    >
                      <span>How It Works</span>
                    </button>
                  </Link>
                </div>

                {/* Hero Quick Discovery Filter Card */}
                <form
                  onSubmit={handleHeroSearch}
                  className="lp-card rounded-2xl p-4 sm:p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
                >
                  <div>
                    <label className="block text-[13.5px] font-[580] text-[#51475D] mb-1.5">
                      Looking for
                    </label>
                    <select
                      value={lookingFor}
                      onChange={(e) => setLookingFor(e.target.value)}
                      className="w-full bg-white text-[#29243A] text-[14.5px] font-medium px-3 py-2.5 min-h-[42px] rounded-xl border border-[#D6CEE2] cursor-pointer"
                    >
                      <option value="female">Bride</option>
                      <option value="male">Groom</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[13.5px] font-[580] text-[#51475D] mb-1.5">
                      Age Range
                    </label>
                    <select
                      value={ageRange}
                      onChange={(e) => setAgeRange(e.target.value)}
                      className="w-full bg-white text-[#29243A] text-[14.5px] font-medium px-3 py-2.5 min-h-[42px] rounded-xl border border-[#D6CEE2] cursor-pointer"
                    >
                      <option value="18-25">18 - 25 yrs</option>
                      <option value="21-30">21 - 30 yrs</option>
                      <option value="26-35">26 - 35 yrs</option>
                      <option value="36-45">36 - 45 yrs</option>
                      <option value="46-60">46+ yrs</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[13.5px] font-[580] text-[#51475D] mb-1.5">
                      City
                    </label>
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full bg-white text-[#29243A] text-[14.5px] font-medium px-3 py-2.5 min-h-[42px] rounded-xl border border-[#D6CEE2] cursor-pointer"
                    >
                      <option value="">Any City</option>
                      <option value="Karachi">Karachi</option>
                      <option value="Lahore">Lahore</option>
                      <option value="Islamabad">Islamabad</option>
                      <option value="Rawalpindi">Rawalpindi</option>
                      <option value="Faisalabad">Faisalabad</option>
                      <option value="Multan">Multan</option>
                      <option value="Peshawar">Peshawar</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="lp-btn-yellow w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl text-[14.5px] font-[650] px-4 py-2.5 cursor-pointer"
                    >
                      <Search className="w-4 h-4 shrink-0" />
                      <span>Search Now</span>
                    </button>
                  </div>
                </form>

                {/* Four Trust Highlights */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="lp-card flex items-center gap-2.5 p-3 rounded-xl">
                    <div className="w-8 h-8 rounded-lg bg-[#F7F3FA] border border-[#E2D6EE] flex items-center justify-center text-[#29243A] shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-[#30283D] truncate">Screened Profiles</span>
                      <span className="block text-xs text-[#625B6E] truncate">Email &amp; optional ID</span>
                    </div>
                  </div>

                  <div className="lp-card flex items-center gap-2.5 p-3 rounded-xl">
                    <div className="w-8 h-8 rounded-lg bg-[#FEF7E0] border border-[#F5C84C]/50 flex items-center justify-center text-[#8A6508] shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-[#30283D] truncate">Privacy First</span>
                      <span className="block text-xs text-[#625B6E] truncate">Your data is safe</span>
                    </div>
                  </div>

                  <div className="lp-card flex items-center gap-2.5 p-3 rounded-xl">
                    <div className="w-8 h-8 rounded-lg bg-[#F7F3FA] border border-[#E2D6EE] flex items-center justify-center text-[#29243A] shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-[#30283D] truncate">Smart Discovery</span>
                      <span className="block text-xs text-[#625B6E] truncate">Compatible rishtas</span>
                    </div>
                  </div>

                  <div className="lp-card flex items-center gap-2.5 p-3 rounded-xl">
                    <div className="w-8 h-8 rounded-lg bg-[#FEF7E0] border border-[#F5C84C]/50 flex items-center justify-center text-[#8A6508] shrink-0">
                      <Heart className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-[#30283D] truncate">Family-Friendly</span>
                      <span className="block text-xs text-[#625B6E] truncate">Parent supported</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Hero — Minimal Matrimonial Line Illustration + Clean White Biodata Showcase */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                <div className="w-full max-w-md lp-card rounded-3xl p-5 sm:p-6 space-y-5 relative overflow-hidden">
                  {/* Animated Pakistani Bride & Groom Matrimonial Illustration */}
                  <div className="rounded-2xl bg-[#FFFDF9] border border-[#E7E0EE] pt-3 px-4 pb-2 flex flex-col items-center">
                    <MatrimonialHeroAnimation className="max-w-[330px]" />
                    <p className="text-[13px] font-medium text-[#625B6E] text-center pb-1">
                      Meaningful connections start with a dignified family introduction
                    </p>
                  </div>

                  <div className="flex items-center justify-between pb-2.5 border-b border-[#E7E0EE]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <span className="text-[14px] font-semibold text-[#30283D]">Sample Private Biodata</span>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#E9DFF2] text-[#29243A]">
                      Halal &amp; Private
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E0EE] flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-[#E9DFF2] text-[#29243A] flex items-center justify-center font-bold text-sm shrink-0">
                        AK
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-semibold text-[#30283D] text-[15.5px]">Candidate #RN-7824</h3>
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        </div>
                        <p className="text-[13.5px] font-medium text-[#514B5D]">26 yrs • Software Engineer • Lahore</p>
                        <span className="inline-block mt-1 text-xs font-semibold text-[#30283D] bg-[#F7F3FA] border border-[#E2D6EE] px-2.5 py-0.5 rounded-full">
                          Never Married • Sunni
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E0EE] flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-[#FEF7E0] border border-[#F5C84C]/50 text-[#29243A] flex items-center justify-center font-bold text-sm shrink-0">
                        UA
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-semibold text-[#30283D] text-[15.5px]">Candidate #RN-4519</h3>
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        </div>
                        <p className="text-[13.5px] font-medium text-[#514B5D]">29 yrs • Business Executive • Karachi</p>
                        <span className="inline-block mt-1 text-xs font-semibold text-[#30283D] bg-[#FEF7E0] border border-[#F5C84C]/50 px-2.5 py-0.5 rounded-full">
                          Master&apos;s Degree • Sunni
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 text-center space-y-2">
                    <Link to={authenticated ? '/search' : '/register'} className="block w-full">
                      <button
                        type="button"
                        className="lp-btn-yellow w-full py-2.5 px-4 rounded-xl text-[15px] font-[650] cursor-pointer"
                      >
                        {authenticated ? 'Browse Candidate Profiles' : 'Register to Explore Matches'}
                      </button>
                    </Link>
                    <p className="text-[13px] font-medium text-[#625B6E]">
                      Strictly matrimonial. Zero tolerance for inappropriate behavior.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Google Play Store Strip */}
            <div className="mt-10">
              <AppDownloadModal  />
            </div>
          </div>
        </section>

        {/* =========================================================================
            2. WHY FAMILIES CHOOSE RAABTANOW (#F7F3FA Alternate Lavender Section)
            ========================================================================= */}
        <section className="relative isolate bg-[#F7F3FA] border-b border-[#EEE9F1] py-14 sm:py-20 overflow-hidden">
          <SectionDecorations variant="trust" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#E9DFF2] text-[#29243A] text-[13px] font-semibold">
                Dignified Matrimonial Standards
              </span>
              <h2 className="text-[25px] sm:text-[31px] lg:text-[35px] font-bold text-[#30283D] leading-tight">
                Why Families Choose RaabtaNow
              </h2>
              <p className="text-[15.5px] sm:text-base text-[#514B5D] leading-relaxed font-[450]">
                Built for Pakistani individuals and families seeking serious marriage proposals with strict privacy controls.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {trustPillars.map((pillar, i) => (
                <div
                  key={i}
                  className="lp-card lp-card-hover rounded-2xl p-6 space-y-4 transition-all flex flex-col justify-between h-full"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F7F3FA] border border-[#E2D6EE] flex items-center justify-center text-[#29243A]">
                      {i === 0 ? (
                        <Lock className="w-5 h-5" />
                      ) : i === 1 ? (
                        <ShieldCheck className="w-5 h-5" />
                      ) : (
                        <Users className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-[20px] font-semibold text-[#30283D]">{pillar.title}</h3>
                      <p className="text-[13.5px] text-[#6941A5] font-semibold mt-0.5">{pillar.subtitle}</p>
                    </div>
                    <p className="text-[15px] text-[#514B5D] leading-relaxed font-[450]">
                      {pillar.desc}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#E7E0EE] flex items-center gap-1.5 text-[13px] font-semibold text-[#30283D]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{pillar.badge}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================================
            3. FAMILY TRUST & NATIONWIDE REACH (#FFFDF9 Main Warm Off-White)
            ========================================================================= */}
        <section className="relative isolate bg-[#FFFDF9] border-b border-[#EEE9F1] py-14 sm:py-20 overflow-hidden">
          <SectionDecorations variant="nationwide" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            {/* Editorial Split Card: Where Families Find Trust */}
            <div className="lp-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[260px]">
                <img
                  src="/images/raabtanow/family-discussion.jpg"
                  alt="Pakistani family discussing rishta in a warm, supportive environment"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4 bg-white">
                <div>
                  <span className="inline-block px-3.5 py-1 rounded-full bg-[#FEF7E0] border border-[#F5C84C]/60 text-[#29243A] text-[13px] font-semibold">
                    Family Involvement
                  </span>
                </div>
                <h2 className="text-[25px] sm:text-[31px] font-bold text-[#30283D] leading-tight">
                  Where Families Find Trust
                </h2>
                <p className="text-[15.5px] sm:text-base text-[#514B5D] leading-relaxed max-w-xl font-[450]">
                  Every rishta journey begins at home. RaabtaNow is built for families who value privacy, respect, and genuine matrimonial intentions.
                </p>
                <div className="pt-1">
                  <Link to={authenticated ? '/search' : '/register'}>
                    <button
                      type="button"
                      className="lp-btn-yellow inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14.5px] sm:text-[15px] font-[650] cursor-pointer"
                    >
                      <span>{authenticated ? 'Start Searching' : 'Join as a Family'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Nationwide Reach */}
            <div className="rounded-3xl bg-[#F7F3FA] border border-[#E7E0EE] p-6 sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4 text-left">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-[#E9DFF2] text-[#29243A] text-[13px] font-semibold">
                    Nationwide Reach
                  </span>
                  <h2 className="text-[25px] sm:text-[31px] font-bold text-[#30283D] leading-tight">
                    Bringing Hearts Closer Across Pakistan
                  </h2>
                  <p className="text-[15.5px] sm:text-base text-[#514B5D] leading-relaxed max-w-xl font-[450]">
                    From Karachi to Lahore, Islamabad to Peshawar — and overseas Pakistani communities worldwide. Find compatible proposals from respected families with complete dignity.
                  </p>
                  <div className="pt-2">
                    <Link to="/search">
                      <button
                        type="button"
                        className="lp-btn-yellow inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[15px] font-[650] cursor-pointer"
                      >
                        <span>Explore Matches Across Pakistan</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
                  <div className="lp-card p-4 rounded-2xl text-center space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-[#F7F3FA] border border-[#E2D6EE] text-[#29243A] flex items-center justify-center mx-auto">
                      <Users className="w-5 h-5" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-[#30283D]">For Families</h3>
                    <p className="text-[13px] text-[#625B6E]">Respectful &amp; secure</p>
                  </div>

                  <div className="lp-card p-4 rounded-2xl text-center space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FEF7E0] border border-[#F5C84C]/50 text-[#8A6508] flex items-center justify-center mx-auto">
                      <Shield className="w-5 h-5" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-[#30283D]">For Individuals</h3>
                    <p className="text-[13px] text-[#625B6E]">Find your life partner</p>
                  </div>

                  <div className="lp-card p-4 rounded-2xl text-center space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FEF7E0] border border-[#F5C84C]/50 text-[#8A6508] flex items-center justify-center mx-auto">
                      <HeartHandshake className="w-5 h-5" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-[#30283D]">For Parents</h3>
                    <p className="text-[13px] text-[#625B6E]">Peace of mind &amp; trust</p>
                  </div>

                  <div className="lp-card p-4 rounded-2xl text-center space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-[#F7F3FA] border border-[#E2D6EE] text-[#29243A] flex items-center justify-center mx-auto">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-[#30283D]">For Everyone</h3>
                    <p className="text-[13px] text-[#625B6E]">A better tomorrow</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            4. HOW IT WORKS — 4 STEP FLOW (#F7F3FA Alternate Lavender Section)
            ========================================================================= */}
        <section className="relative isolate bg-[#F7F3FA] border-b border-[#EEE9F1] py-14 sm:py-20 overflow-hidden">
          <SectionDecorations variant="steps" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-xl mx-auto space-y-2.5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#E9DFF2] text-[#29243A] text-[13px] font-semibold">
                Simple &amp; Transparent
              </span>
              <h2 className="text-[25px] sm:text-[31px] lg:text-[35px] font-bold text-[#30283D] leading-tight">
                How RaabtaNow Works
              </h2>
              <p className="text-[15.5px] sm:text-base text-[#514B5D] font-[450]">
                A dignified 4-step matrimonial discovery flow engineered for privacy and mutual consent.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {flowSteps.map((step) => (
                <div
                  key={step.num}
                  className="lp-card lp-card-hover rounded-2xl transition-all duration-300 h-full overflow-hidden flex flex-col group"
                >
                  <div className="relative h-48 sm:h-44 md:h-48 w-full overflow-hidden bg-[#F7F3FA] shrink-0">
                    <img
                      src={step.image}
                      alt={step.alt}
                      width={800}
                      height={447}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />

                    {/* Step Number Badge */}
                    <div className="absolute top-3 left-3 z-10">
                      <span className="w-8 h-8 rounded-xl bg-[#F5C84C] text-[#29243A] font-bold text-sm flex items-center justify-center shadow-md border border-[#E8B938]">
                        {step.num}
                      </span>
                    </div>

                    {/* Step Fee / Consent Pill */}
                    <div className="absolute top-3 right-3 z-10">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-[#29243A] border border-[#E7E0EE] shadow-sm">
                        {step.badge}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-2 bg-white">
                    <div>
                      <h3 className="font-semibold text-[#30283D] text-[18px] tracking-tight mb-1.5">
                        {step.title}
                      </h3>
                      <p className="text-[14.5px] text-[#514B5D] leading-relaxed font-[450]">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Privacy Assurance Card */}
            <div className="lp-card p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row items-center gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0 border border-[#E7E0EE]">
                <img
                  src="/images/raabtanow/privacy-trust.jpg"
                  alt="Privacy & Trust Architecture"
                  width={1000}
                  height={1000}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="flex-1 space-y-1.5 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h3 className="font-semibold text-[#30283D] text-[17px] sm:text-[19px]">
                    Strict Privacy Controls for Every Family
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Private by Default</span>
                  </span>
                </div>
                <p className="text-[14.5px] sm:text-[15px] text-[#514B5D] leading-relaxed font-[450]">
                  No public photos, zero public phone numbers, and no unsolicited contact. Phone details are only unlocked after mutual proposal acceptance, payment completion, and two-way SMS OTP confirmation.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            5. CITY, OVERSEAS, CATEGORY & MARRIAGE GUIDES SEO HUB (#FFFDF9 Main)
            ========================================================================= */}
        <section className="relative isolate bg-[#FFFDF9] border-b border-[#EEE9F1] py-14 sm:py-20 overflow-hidden">
          <SectionDecorations variant="hub" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#F7F3FA] border border-[#E2D6EE] text-[#29243A] text-[13px] font-semibold">
                Browse by Location &amp; Community
              </span>
              <h2 className="text-[25px] sm:text-[31px] lg:text-[35px] font-bold text-[#30283D] leading-tight">
                Explore Online Rishta Across Pakistan &amp; Overseas
              </h2>
              <p className="text-[15.5px] sm:text-base text-[#514B5D] font-[450]">
                Jump directly to city-specific, overseas Pakistani, and category matrimonial pages.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Major Pakistani Cities */}
              <div className="lp-card rounded-2xl p-5 sm:p-6 space-y-3.5">
                <h3 className="text-[18px] font-semibold text-[#30283D] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#9D174D] shrink-0" />
                  <span>Rishta by Pakistani City</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {cityLandingPages.map((cityPage) => (
                    <Link
                      key={cityPage.slug}
                      to={`/${cityPage.slug}`}
                      className="px-3 py-1.5 rounded-xl bg-[#F7F3FA] border border-[#E4DDEA] hover:bg-[#E9DFF2] hover:border-[#D3C4E4] text-[13.5px] font-medium text-[#30283D] hover:text-[#29243A] transition-colors"
                    >
                      Rishta in {cityPage.shortLabel}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Overseas Pakistani Communities */}
              <div className="lp-card rounded-2xl p-5 sm:p-6 space-y-3.5">
                <h3 className="text-[18px] font-semibold text-[#30283D] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#6941A5] shrink-0" />
                  <span>Overseas Pakistani Rishta</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {overseasLandingPages.map((ovPage) => (
                    <Link
                      key={ovPage.slug}
                      to={`/${ovPage.slug}`}
                      className="px-3 py-1.5 rounded-xl bg-[#F7F3FA] border border-[#E4DDEA] hover:bg-[#E9DFF2] hover:border-[#D3C4E4] text-[13.5px] font-medium text-[#30283D] hover:text-[#29243A] transition-colors"
                    >
                      {ovPage.shortLabel}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Popular Categories */}
              <div className="lp-card rounded-2xl p-5 sm:p-6 space-y-3.5">
                <h3 className="text-[18px] font-semibold text-[#30283D] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#B8870B] shrink-0" />
                  <span>Popular Matrimonial Categories</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {categoryLandingPages.map((catPage) => (
                    <Link
                      key={catPage.slug}
                      to={`/${catPage.slug}`}
                      className="px-3 py-1.5 rounded-xl bg-[#F7F3FA] border border-[#E4DDEA] hover:bg-[#FEF7E0] hover:border-[#F5C84C]/60 text-[13.5px] font-medium text-[#30283D] hover:text-[#29243A] transition-colors"
                    >
                      {catPage.shortLabel}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Featured Marriage Guides Strip */}
            <div className="pt-6 border-t border-[#E7E0EE] space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-[18px] sm:text-[20px] font-semibold text-[#30283D] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#6941A5] shrink-0" />
                  <span>Helpful Pakistani Marriage &amp; Rishta Guides</span>
                </h3>
                <Link
                  to="/guides"
                  className="text-[14px] font-semibold text-[#6941A5] hover:text-[#29243A] underline underline-offset-4 transition-colors"
                >
                  View All {guidesData.length} Guides →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {guidesData.slice(0, 3).map((guide) => (
                  <Link
                    key={guide.slug}
                    to={`/guides/${guide.slug}`}
                    className="lp-card lp-card-hover p-5 rounded-2xl transition-all group flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F3FA] border border-[#E2D6EE] text-[#6941A5]">
                        {guide.category}
                      </span>
                      <h4 className="text-[16px] font-semibold text-[#30283D] group-hover:text-[#6941A5] transition-colors mt-2 leading-snug">
                        {guide.title}
                      </h4>
                    </div>
                    <span className="text-[13.5px] font-semibold text-[#6941A5] group-hover:text-[#29243A] inline-flex items-center gap-1">
                      <span>Read Guide</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            6. FREQUENTLY ASKED QUESTIONS (#F7F3FA Alternate Lavender Section)
            ========================================================================= */}
        <section className="relative isolate bg-[#F7F3FA] border-b border-[#EEE9F1] py-14 sm:py-20 overflow-hidden">
          <SectionDecorations variant="faq" />

          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center space-y-2.5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#E9DFF2] text-[#29243A] text-[13px] font-semibold">
                Got Questions?
              </span>
              <h2 className="text-[25px] sm:text-[31px] lg:text-[35px] font-bold text-[#30283D] leading-tight">
                Frequently Asked Questions
              </h2>
              <p className="text-[15.5px] sm:text-base text-[#514B5D] font-[450]">
                Clear, honest answers about online rishta and family matrimonial discovery in Pakistan.
              </p>
            </div>

            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="lp-card rounded-2xl overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 focus:outline-none cursor-pointer"
                    >
                      <h3 className="font-semibold text-[16px] sm:text-[17.5px] text-[#30283D]">
                        {item.q}
                      </h3>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isOpen ? 'bg-[#F5C84C] text-[#29243A]' : 'bg-[#F7F3FA] text-[#51475D]'
                        }`}
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>
                    <div
                      className={`${
                        isOpen ? 'block' : 'hidden'
                      } px-4 pb-5 sm:px-5 text-[15px] sm:text-[16px] text-[#514B5D] leading-[1.65] border-t border-[#E7E0EE] pt-3.5 font-[450]`}
                    >
                      <p>{item.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center pt-1 text-[14.5px] text-[#625B6E]">
              Have more questions about our privacy guarantees?{' '}
              <Link to="/how-it-works" className="text-[#6941A5] hover:text-[#29243A] font-semibold underline underline-offset-4">
                Explore our step-by-step rishta process
              </Link>{' '}
              or review our{' '}
              <Link to="/pricing" className="text-[#6941A5] hover:text-[#29243A] font-semibold underline underline-offset-4">
                transparent micro-pricing
              </Link>.
            </div>
          </div>
        </section>

        {/* =========================================================================
            7. CALL TO ACTION BANNER (#FFFDF9 Main Section + Elegant Lavender/Yellow Card)
            ========================================================================= */}
        <section className="relative isolate bg-[#FFFDF9] py-14 sm:py-20 overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative isolate rounded-3xl bg-gradient-to-br from-[#F7F3FA] via-[#FFFFFF] to-[#FEF8E8] border border-[#DFD4EC] p-8 sm:p-12 lg:p-14 text-center shadow-lg overflow-hidden">
              {/* Soft decorative shapes behind CTA text */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute -top-12 -left-12 w-48 h-48 rounded-full bg-[#E9DFF2] opacity-55 -z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute -bottom-14 -right-12 w-56 h-56 rounded-full bg-[#F5C84C] opacity-20 -z-10"
              />

              <div className="max-w-2xl mx-auto space-y-4">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[#E9DFF2] text-[#29243A] text-[13px] font-semibold">
                  Begin With Dignity &amp; Privacy
                </span>
                <h2 className="text-[25px] sm:text-[32px] lg:text-[36px] font-bold text-[#30283D] tracking-tight leading-tight">
                  Ready to Begin Your Sacred Journey?
                </h2>
                <p className="text-[15.5px] sm:text-[16.5px] text-[#514B5D] leading-relaxed max-w-xl mx-auto font-[450]">
                  Create your confidential matrimonial biodata today. It is 100% free to search, send requests, and accept connections.
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <Link to={authenticated ? '/dashboard' : '/register'}>
                    <button
                      type="button"
                      className="lp-btn-yellow px-7 py-3.5 rounded-xl text-[15px] sm:text-base font-[650] cursor-pointer"
                    >
                      {authenticated ? 'Open Dashboard' : 'Register Free Profile Now'}
                    </button>
                  </Link>
                  <Link to="/search">
                    <button
                      type="button"
                      className="lp-btn-secondary px-6 py-3.5 rounded-xl text-[15px] sm:text-base font-[600] cursor-pointer"
                    >
                      Browse Profiles
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
}