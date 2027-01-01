import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, PhoneCall, HeartHandshake, Smartphone } from 'lucide-react';
import {
  cityLandingPages,
  overseasLandingPages,
  categoryLandingPages,
} from '../../data/seoLandingPages';
import { useUnlockPricing } from '../../hooks/useUnlockPricing';

/**
 * Modern Deep Charcoal/Purple (#29243A) Footer across the entire platform.
 * Preserves 100% of existing platform, compliance, social, and SEO links.
 */
export default function Footer() {
  const { feeLabel, originalFeeLabel, hasDiscount } = useUnlockPricing();

  return (
    <footer
      data-dark-footer="true"
      className="relative isolate overflow-hidden bg-[#29243A] text-[#EAE4F2] border-t border-[#3B3452]"
    >
      {/* Subtle decorative geometric & ring watermark */}
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden">
        <svg
          className="block absolute -top-10 -right-10 w-52 h-52 sm:w-80 sm:h-80 text-[#E9DFF2] opacity-[0.055]"
          viewBox="0 0 320 320"
          fill="none"
        >
          <path d="M260 36 Q284 26 278 52 L230 260 Q224 284 202 268 L44 150 Q24 134 48 122 Z" fill="currentColor" />
        </svg>
        <svg
          className="block absolute -bottom-10 -left-6 sm:left-8 w-44 h-44 sm:w-64 sm:h-64 text-[#F5C84C] opacity-[0.055]"
          viewBox="0 0 240 240"
          fill="none"
        >
          <circle cx="96" cy="124" r="68" stroke="currentColor" strokeWidth="2" />
          <circle cx="136" cy="144" r="52" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>

      {/* Trust & Cultural Values Strip */}
      <div className="border-b border-white/10 py-8 bg-white/[0.03]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/8 border border-white/12 flex items-center justify-center text-[#F5C84C] shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-[15px] font-semibold text-white">Private by Default</h4>
                <p className="text-[13.5px] text-[#DFD8EA] mt-0.5 leading-relaxed">
                  No public phone numbers, emails, addresses, or photos.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/8 border border-white/12 flex items-center justify-center text-[#E9DFF2] shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-[15px] font-semibold text-white">Mutual Consent Only</h4>
                <p className="text-[13.5px] text-[#DFD8EA] mt-0.5 leading-relaxed">
                  Contact details are never released unless both candidates agree.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/8 border border-white/12 flex items-center justify-center text-[#F5C84C] shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-white">SMS OTP Phone Release</h3>
                <p className="text-[13.5px] text-[#DFD8EA] mt-0.5 leading-relaxed">
                  SMS OTP confirmation required for both sides before contact reveal.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg brand-logo-gradient flex items-center justify-center text-white shadow-xs">
                <HeartHandshake className="w-4 h-4 text-white" />
              </div>
              <span className="font-sans text-xl font-bold text-white tracking-tight">
                Raabta<span className="text-[#F5C84C]">Now</span>
              </span>
            </div>
            <p className="text-[14px] text-[#E3DCEF] max-w-sm leading-relaxed mb-4">
              A dignified, privacy-first Pakistani matrimonial discovery platform designed for families and serious individuals. Not a dating app. Search privately and connect with genuine mutual consent.
            </p>
            <div className="text-[13px] text-[#EAE4F2] space-y-1.5 bg-white/[0.06] p-3.5 rounded-xl border border-white/15 max-w-sm">
              <p><strong className="text-white font-semibold">Registered Address:</strong> Sector 48-C, Korangi, Karachi, Sindh, Pakistan</p>
              <p><strong className="text-white font-semibold">Helpline / Support:</strong> +92 323 9225450</p>
              <p><strong className="text-white font-semibold">Email:</strong> support@raabtanow.com</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-3.5">
              <span className="text-xs font-semibold text-[#E3DCEF] block w-full">Direct Assistance &amp; Social Chat:</span>
              <a
                href="https://www.instagram.com/raabtanow/"
                target="_blank"
                rel="noopener noreferrer"
                data-keep-white="true"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white hover:bg-white/20 transition-colors font-medium"
                title="Chat with RaabtaNow on Instagram DM"
              >
                <svg className="w-3.5 h-3.5 fill-current text-pink-400 shrink-0" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                <span>Instagram Chat</span>
              </a>
              <a
                href="https://m.me/61594211561148"
                target="_blank"
                rel="noopener noreferrer"
                data-keep-white="true"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white hover:bg-white/20 transition-colors font-medium"
                title="Message RaabtaNow on Facebook Messenger"
              >
                <svg className="w-3.5 h-3.5 fill-current text-blue-400 shrink-0" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>Messenger Chat</span>
              </a>
              <a
                href="https://play.google.com/store/apps/details?id=com.raabtanow.app"
                target="_blank"
                rel="noopener noreferrer"
                className="lp-btn-yellow inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-xs"
                title="Download RaabtaNow on Google Play Store"
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>Google Play App</span>
              </a>
            </div>
          </div>

          <div>
            <h5 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3">Platform</h5>
            <ul className="space-y-2.5 text-[14px] font-[480] text-[#E6E0EE]">
              <li><Link to="/search" className="hover:text-[#F5C84C] transition-colors">Find Matches &amp; Search</Link></li>
              <li><Link to="/guides" className="text-[#F5C84C] hover:text-[#FFE082] font-semibold transition-colors flex items-center gap-1"><span>Marriage Guides &amp; Advice (رہنمائی)</span></Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#F5C84C] transition-colors">How It Works</Link></li>
              <li>
                <Link to="/pricing" className="hover:text-[#F5C84C] transition-colors">
                  Pricing &amp; Unlocking ({hasDiscount ? <><span className="line-through text-[#CFC7DC] mr-1">{originalFeeLabel}</span>{feeLabel}</> : feeLabel})
                </Link>
              </li>
              <li><Link to="/about" className="hover:text-[#F5C84C] transition-colors">About Our Mission</Link></li>
              <li><Link to="/contact" className="hover:text-[#F5C84C] transition-colors">Contact Us &amp; Services</Link></li>
              <li><Link to="/register" className="hover:text-[#F5C84C] transition-colors">Register Profile</Link></li>
              <li>
                <a
                  href="https://play.google.com/store/apps/details?id=com.raabtanow.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#86EFAC] hover:text-[#BBF7D0] font-semibold transition-colors flex items-center gap-1.5"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Google Play Android App</span>
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3">Policies &amp; Compliance</h5>
            <ul className="space-y-2.5 text-[14px] font-[480] text-[#E6E0EE]">
              <li><Link to="/privacy-policy" className="hover:text-[#F5C84C] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/child-safety" className="text-white hover:text-[#F5C84C] transition-colors font-medium">Child Safety Standards</Link></li>
              <li><Link to="/terms" className="hover:text-[#F5C84C] transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link to="/refund-policy" className="hover:text-[#F5C84C] transition-colors">Return &amp; Refund Policy</Link></li>
              <li><Link to="/delivery-policy" className="hover:text-[#F5C84C] transition-colors">Service Delivery Policy</Link></li>
              <li><Link to="/contact" className="hover:text-[#F5C84C] transition-colors">Head Office &amp; Support</Link></li>
            </ul>
          </div>
        </div>

        {/* Crawlable Internal SEO Links: Cities, Overseas & Categories */}
        <div className="mt-8 pt-6 border-t border-white/12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-[13.5px]">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-2.5">
              Rishta by City in Pakistan
            </h4>
            <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-[#E3DCEF] font-[480]">
              {cityLandingPages.map((p) => (
                <Link key={p.slug} to={`/${p.slug}`} className="hover:text-[#F5C84C] transition-colors">
                  {p.shortLabel}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-2.5">
              Overseas Pakistani Rishta
            </h4>
            <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-[#E3DCEF] font-[480]">
              {overseasLandingPages.map((p) => (
                <Link key={p.slug} to={`/${p.slug}`} className="hover:text-[#F5C84C] transition-colors">
                  {p.shortLabel}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-2.5">
              Popular Rishta Categories
            </h4>
            <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-[#E3DCEF] font-[480]">
              {categoryLandingPages.map((p) => (
                <Link key={p.slug} to={`/${p.slug}`} className="hover:text-[#F5C84C] transition-colors">
                  {p.shortLabel}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/12 text-center sm:flex sm:items-center sm:justify-between text-[13px] text-[#D2CAE0]">
          <p>© {new Date().getFullYear()} RaabtaNow Matrimonial Services. All rights reserved.</p>
          <p className="mt-2 sm:mt-0 text-[12.5px]">
            Strictly matrimonial. Zero tolerance for inappropriate behavior or fake profiles.
          </p>
        </div>
      </div>
    </footer>
  );
}
