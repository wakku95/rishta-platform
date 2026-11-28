import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import AppLayout from './components/layout/AppLayout';
import HomePage from './pages/HomePage';
import {
  HowItWorksPage,
  PricingPage,
  AboutPage,
  PrivacyPolicyPage,
  TermsPage,
  RefundPolicyPage,
  DeliveryPolicyPage,
  ContactUsPage,
  ChildSafetyPage,
} from './pages/StaticInfoPage';
import NotFoundPage from './pages/NotFoundPage';
import GuidesHubPage from './pages/guides/GuidesHubPage';
import GuideDetailPage from './pages/guides/GuideDetailPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ConfirmAssistedProfilePage from './pages/assisted/ConfirmAssistedProfilePage';
import DashboardPage from './pages/dashboard/DashboardPage';

// Profile Pages
import ProfilePage from './pages/profile/ProfilePage';
import EditProfilePage from './pages/profile/EditProfilePage';
import EditPreferencesPage from './pages/profile/EditPreferencesPage';
import VerificationPage from './pages/profile/VerificationPage';

// Discovery Pages
import SearchProfilesPage from './pages/discovery/SearchProfilesPage';
import CandidateDetailPage from './pages/discovery/CandidateDetailPage';
import AssistedListingDetailPage from './pages/discovery/AssistedListingDetailPage';

// Requests & Shortlist Pages
import ShortlistPage from './pages/requests/ShortlistPage';
import RequestsPage from './pages/requests/RequestsPage';
import AssistedProfileSubmissionPage from './pages/discovery/AssistedProfileSubmissionPage';
import PublicDocumentVerificationPage from './pages/public/PublicDocumentVerificationPage';

// Route Guards
import GuestRoute from './components/auth/GuestRoute';
import ProtectedRoute from './components/auth/ProtectedRoute';
import VerifiedRoute from './components/auth/VerifiedRoute';
import AdminRoute from './components/auth/AdminRoute';
import ScrollToTop from './components/layout/ScrollToTop';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './config/queryClient';

// Admin Pages
import AdminPage from './pages/admin/AdminPage';


export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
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
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
    </QueryClientProvider>
  );
}
