import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import AppLayout from './components/layout/AppLayout';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import LoadingState from './components/ui/LoadingState';

// Route Guards
import GuestRoute from './components/auth/GuestRoute';
import ProtectedRoute from './components/auth/ProtectedRoute';
import VerifiedRoute from './components/auth/VerifiedRoute';
import AdminRoute from './components/auth/AdminRoute';
import ScrollToTop from './components/layout/ScrollToTop';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './config/queryClient';

// Lazy-loaded Static, Guide, Auth, Profile, Discovery, Requests & Admin Pages
const HowItWorksPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.HowItWorksPage })));
const PricingPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.PricingPage })));
const AboutPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.AboutPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.TermsPage })));
const RefundPolicyPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.RefundPolicyPage })));
const DeliveryPolicyPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.DeliveryPolicyPage })));
const ContactUsPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.ContactUsPage })));
const ChildSafetyPage = lazy(() => import('./pages/StaticInfoPage').then((m) => ({ default: m.ChildSafetyPage })));

const GuidesHubPage = lazy(() => import('./pages/guides/GuidesHubPage'));
const GuideDetailPage = lazy(() => import('./pages/guides/GuideDetailPage'));
const SeoLandingPage = lazy(() => import('./pages/discovery/SeoLandingPage'));
import { seoLandingPages } from './data/seoLandingPages';

const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage'));
const ConfirmAssistedProfilePage = lazy(() => import('./pages/assisted/ConfirmAssistedProfilePage'));
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));

const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'));
const EditProfilePage = lazy(() => import('./pages/profile/EditProfilePage'));
const EditPreferencesPage = lazy(() => import('./pages/profile/EditPreferencesPage'));
const VerificationPage = lazy(() => import('./pages/profile/VerificationPage'));

const SearchProfilesPage = lazy(() => import('./pages/discovery/SearchProfilesPage'));
const CandidateDetailPage = lazy(() => import('./pages/discovery/CandidateDetailPage'));
const AssistedListingDetailPage = lazy(() => import('./pages/discovery/AssistedListingDetailPage'));

const ShortlistPage = lazy(() => import('./pages/requests/ShortlistPage'));
const RequestsPage = lazy(() => import('./pages/requests/RequestsPage'));
const AssistedProfileSubmissionPage = lazy(() => import('./pages/discovery/AssistedProfileSubmissionPage'));
const PublicDocumentVerificationPage = lazy(() => import('./pages/public/PublicDocumentVerificationPage'));

const AdminPage = lazy(() => import('./pages/admin/AdminPage'));


export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center">
                  <LoadingState text="Loading page..." />
                </div>
              }
            >
              <Routes>
              <Route path="/" element={<AppLayout />}>
            {/* Public informational pages */}
            <Route index element={<HomePage />} />
            <Route path="how-it-works" element={<HowItWorksPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="child-safety" element={<ChildSafetyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="refund-policy" element={<RefundPolicyPage />} />
            <Route path="delivery-policy" element={<DeliveryPolicyPage />} />
            <Route path="contact" element={<ContactUsPage />} />
            <Route path="guides" element={<GuidesHubPage />} />
            <Route path="guides/:slug" element={<GuideDetailPage />} />

            {/* Dedicated City, Overseas & Category SEO Landing Pages */}
            {seoLandingPages.map((lp) => (
              <Route
                key={lp.slug}
                path={lp.slug}
                element={<SeoLandingPage slug={lp.slug} />}
              />
            ))}

            {/* Guest-only routes */}
            <Route element={<GuestRoute />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path="reset-password" element={<ResetPasswordPage />} />
            </Route>

            {/* Email verification page (accessible to authenticated users or via email link) */}
            <Route path="verify-email" element={<VerifyEmailPage />} />
            <Route path="confirm-profile/:token" element={<ConfirmAssistedProfilePage />} />
            <Route path="assisted-profile" element={<AssistedProfileSubmissionPage />} />
            <Route path="assisted-profiles" element={<SearchProfilesPage />} />
            <Route path="verify-doc/:token" element={<PublicDocumentVerificationPage />} />

            {/* Protected authenticated routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="profile/edit" element={<EditProfilePage />} />
              <Route path="profile/preferences" element={<EditPreferencesPage />} />
              <Route path="verification" element={<VerificationPage />} />
            </Route>

            {/* Public Discovery & Candidate Teaser */}
            <Route path="search" element={<SearchProfilesPage />} />
            <Route path="profiles/:profileCode" element={<CandidateDetailPage />} />
            <Route path="profile/:profileCode" element={<CandidateDetailPage />} />
            <Route path="listings/:listingCode" element={<AssistedListingDetailPage />} />

            {/* Shortlist & Requests routes (strictly requires verified email) */}
            <Route element={<VerifiedRoute />}>
              <Route path="shortlist" element={<ShortlistPage />} />
              <Route path="requests" element={<RequestsPage />} />
              <Route path="proposals" element={<RequestsPage />} />
            </Route>

            {/* Admin Control Portal */}
            <Route element={<AdminRoute />}>
              <Route path="admin" element={<AdminPage />} />
            </Route>

            {/* 404 fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
            </Suspense>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
    </QueryClientProvider>
  );
}
