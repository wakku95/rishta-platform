import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck, Menu, X, HeartHandshake, User, LogOut, Smartphone } from 'lucide-react';
import Button from '../ui/Button';
import NotificationBell from '../notifications/NotificationBell';
import useAuth from '../../hooks/useAuth';
import { getRequestCounts } from '../../api/requests';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { user, authenticated, logout } = useAuth();

  // Fetch pending proposals count for badge via TanStack Query
  const { data: requestCountsData } = useQuery({
    queryKey: ['requestCounts'],
    queryFn: async () => {
      const res = await getRequestCounts();
      return (res.success && res.data) ? res.data : null;
    },
    enabled: !!authenticated,
    refetchInterval: 60000,
  });

  const pendingProposalsCount = requestCountsData?.pending_received || 0;

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Close mobile menu on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const desktopNavLinks = authenticated
    ? [
        { name: 'Find Matches', href: '/search' },
        { name: 'Proposals', href: '/requests' },
        { name: 'Shortlist', href: '/shortlist' },
        { name: 'My Profile', href: '/profile' },
        { name: 'Guides', href: '/guides' },
      ]
    : [
        { name: 'Find Matches', href: '/search' },
        { name: 'How It Works', href: '/how-it-works' },
        { name: 'Guides', href: '/guides' },
        { name: 'Pricing', href: '/pricing' },
        { name: 'About', href: '/about' },
      ];

  const mobileNavLinks = authenticated
    ? [
        { name: 'Find Matches', href: '/search' },
        { name: 'Proposals', href: '/requests' },
        { name: 'Shortlist', href: '/shortlist' },
        { name: 'My Profile', href: '/profile' },
        { name: 'Dashboard', href: '/dashboard' },
        { name: 'Guides', href: '/guides' },
        { name: 'How It Works', href: '/how-it-works' },
        { name: 'Pricing', href: '/pricing' },
        { name: 'About', href: '/about' },
      ]
    : [
        { name: 'Find Matches', href: '/search' },
        { name: 'Guides', href: '/guides' },
        { name: 'How It Works', href: '/how-it-works' },
        { name: 'Pricing', href: '/pricing' },
        { name: 'About', href: '/about' },
      ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-[100] bg-white/95 backdrop-blur-md border-b border-[#EEE9F1] shadow-[0_4px_20px_-6px_rgba(41,36,58,0.06)]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
            {/* Logo & Platform Name */}
            <Link to="/" className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl brand-logo-gradient flex items-center justify-center text-white shadow-md shadow-[#E11D74]/20 border border-white/25 group-hover:scale-105 transition-all duration-200 shrink-0">
                <HeartHandshake className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div className="min-w-0">
                <span className="font-sans text-[17px] sm:text-[21px] font-[750] tracking-tight text-[#29243A] block leading-tight truncate">
                  Raabta<span className="text-[#C81E5A]">Now</span>
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-[#625B6E] block uppercase tracking-wider truncate">
                  Privacy-First Matrimonial
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-[15px] font-[550]">
              {desktopNavLinks.map((link) => {
                const isActive =
                  location.pathname === link.href ||
                  (link.href !== '/' && location.pathname.startsWith(`${link.href}/`));
                const isProposals = link.name === 'Proposals';
                const showBadge = isProposals && pendingProposalsCount > 0;

                return (
                  <Link
                    key={link.name}
                    to={link.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-3.5 py-2 rounded-xl transition-all duration-150 whitespace-nowrap inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#E9DFF2] text-[#29243A] font-[650] border border-[#D8CAE8]'
                        : 'text-[#433B52] hover:text-[#29243A] hover:bg-[#F7F3FA] font-[550]'
                    }`}
                  >
                    <span>{link.name}</span>
                    {showBadge && (
                      <span className="inline-flex items-center justify-center px-1.5 py-0.2 min-w-[18px] h-[18px] text-[10px] font-bold rounded-full bg-[#F5C84C] text-[#29243A] border border-[#E5B635] shadow-xs">
                        {pendingProposalsCount > 99 ? '99+' : pendingProposalsCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop Right Actions */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              {authenticated ? (
                <>
                  {['admin', 'staff'].includes(user?.role) && (
                    <Link to="/admin" className="shrink-0">
                      <Button variant="gold" size="sm" icon={ShieldCheck} className="whitespace-nowrap font-bold">
                        Admin
                      </Button>
                    </Link>
                  )}
                  <NotificationBell />
                  <Link to="/dashboard" className="shrink-0">
                    <Button variant="primary" size="sm" icon={User} className="whitespace-nowrap">
                      Dashboard
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={LogOut}
                    onClick={logout}
                    className="whitespace-nowrap text-rose-600 hover:text-rose-700 hover:bg-rose-50 shrink-0"
                  >
                    Log Out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" className="shrink-0">
                    <Button variant="secondary" size="sm" className="whitespace-nowrap">
                      Log In
                    </Button>
                  </Link>
                  <Link to="/register" className="shrink-0">
                    <Button variant="primary" size="sm" className="whitespace-nowrap">
                      Sign Up Free
                    </Button>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile & Tablet Right Bar: Quick Sign Up / Notification Bell + Hamburger */}
            <div className="flex lg:hidden items-center gap-2 shrink-0">
              {authenticated ? (
                <NotificationBell />
              ) : (
                <Link to="/register" className="shrink-0">
                  <Button variant="primary" size="sm" className="px-3 py-1.5 min-h-[36px] text-xs whitespace-nowrap">
                    Sign Up
                  </Button>
                </Link>
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="relative p-2.5 rounded-xl border border-[#EEE9F1] bg-[#F7F3FA] text-[#29243A] hover:bg-[#E9DFF2] focus:outline-none focus:ring-2 focus:ring-[#F5C84C] cursor-pointer transition-colors"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                {!mobileMenuOpen && authenticated && pendingProposalsCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#F5C84C] border border-[#29243A]/20 shadow-xs"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Spacer matching fixed header height so content never sits underneath */}
      <div className="h-16 sm:h-20 shrink-0" aria-hidden="true" />

      {/* Mobile & Tablet Menu Portal (Always pinned to viewport regardless of scroll position) */}
      {mobileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="lg:hidden">
            {/* Full-viewport Backdrop Overlay below fixed header */}
            <div
              className="fixed inset-x-0 bottom-0 top-16 sm:top-20 bg-[#29243A]/40 backdrop-blur-[2px] z-[90]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />

            {/* Scrollable Mobile Menu Drawer */}
            <nav
              id="mobile-menu"
              aria-label="Mobile navigation"
              className="fixed inset-x-0 top-16 sm:top-20 z-[95] border-t border-[#EEE9F1] bg-white px-4 pt-3 pb-6 space-y-4 shadow-[0_24px_48px_-12px_rgba(41,36,58,0.22)] max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain"
            >
              <div className="space-y-1">
                {mobileNavLinks.map((link) => {
                  const isActive =
                    location.pathname === link.href ||
                    (link.href !== '/' && location.pathname.startsWith(`${link.href}/`));
                  const isProposals = link.name === 'Proposals';
                  const showBadge = isProposals && pendingProposalsCount > 0;

                  return (
                    <Link
                      key={link.name}
                      to={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-[15px] font-[580] transition-colors ${
                        isActive
                          ? 'bg-[#E9DFF2] text-[#29243A] border border-[#D8CAE8] font-[650]'
                          : 'text-[#30283D] hover:text-[#29243A] hover:bg-[#F7F3FA]'
                      }`}
                    >
                      <span>{link.name}</span>
                      {showBadge && (
                        <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-[#F5C84C] text-[#29243A] border border-[#E5B635] shadow-xs">
                          {pendingProposalsCount > 99 ? '99+' : pendingProposalsCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#EEE9F1] flex flex-col gap-2.5">
                {authenticated ? (
                  <>
                    {['admin', 'staff'].includes(user?.role) && (
                      <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="gold" className="w-full justify-center" icon={ShieldCheck}>
                          Admin Control Portal
                        </Button>
                      </Link>
                    )}
                    <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="primary" className="w-full justify-center" icon={User}>
                        Go to My Dashboard
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      className="w-full justify-center"
                      icon={LogOut}
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                    >
                      Log Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="secondary" className="w-full justify-center">
                        Log In to Account
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="primary" className="w-full justify-center">
                        Register Free Profile
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              <div className="pt-1 flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="https://www.instagram.com/raabtanow/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-pink-50 border border-pink-200 text-pink-700 font-bold text-xs hover:bg-pink-100 transition-all"
                  >
                    <svg className="w-4 h-4 fill-current text-pink-600 shrink-0" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                    <span>Instagram DM</span>
                  </a>
                  <a
                    href="https://m.me/61594211561148"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-bold text-xs hover:bg-blue-100 transition-all"
                  >
                    <svg className="w-4 h-4 fill-current text-blue-600 shrink-0" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    <span>Facebook Chat</span>
                  </a>
                </div>
                <a
                  href="https://play.google.com/store/apps/details?id=com.raabtanow.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs hover:bg-emerald-100 transition-all"
                >
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>Get RaabtaNow on Google Play</span>
                </a>
              </div>

              <div className="pt-1 flex items-center justify-center gap-1.5 text-[13px] font-medium text-[#625B6E]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Privacy-First Matrimonial Discovery</span>
              </div>
            </nav>
          </div>,
          document.body
        )}
    </>
  );
}
