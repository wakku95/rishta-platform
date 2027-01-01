import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import TawkToChat from '../ui/TawkToChat';
import FloatingSocialChat from '../ui/FloatingSocialChat';
import OnboardingBanner from '../ui/OnboardingBanner';
import OnboardingModal from '../ui/OnboardingModal';

/**
 * Mobile-First Root Layout Shell (Unified Light Theme).
 */
export default function AppLayout() {
  const location = useLocation();
  const isFullBleedPage = location.pathname === '/';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#29243A] selection:bg-[#E9DFF2] selection:text-[#29243A] relative overflow-x-clip">
      {/* Accessible skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#F5C84C] focus:text-[#29243A] focus:font-bold focus:rounded-xl focus:shadow-lg focus:outline-none"
      >
        Skip to main content
      </a>

      <Navbar />

      {isFullBleedPage ? (
        <main id="main-content" className="flex-1 w-full relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 empty:pt-0">
            <OnboardingBanner />
            <OnboardingModal />
          </div>
          <Outlet />
        </main>
      ) : (
        <main id="main-content" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative">
          <OnboardingBanner />
          <OnboardingModal />
          <Outlet />
        </main>
      )}

      <Footer />

      {/* Tawk.to Live Chat Widget */}
      <TawkToChat />

      {/* Floating Instagram & Facebook Social Chat Actions */}
      <FloatingSocialChat />
    </div>
  );
}
