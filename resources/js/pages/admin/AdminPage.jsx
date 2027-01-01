import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  BarChart3, Users, HeartHandshake, 
  Layers, CreditCard, Shield, ShieldCheck, ArrowLeft, UserPlus 
} from 'lucide-react';
import AdminOverviewTab from './AdminOverviewTab';
import AdminUsersTab from './AdminUsersTab';
import AdminProfilesTab from './AdminProfilesTab';
import AdminRequestsTab from './AdminRequestsTab';
import AdminFinancialsTab from './AdminFinancialsTab';
import AdminVerificationsTab from './AdminVerificationsTab';
import AdminAssistedTab from './AdminAssistedTab';
import AdminAssistedListingsTab from './AdminAssistedListingsTab';
import AdminAssistedSubmissionsTab from './AdminAssistedSubmissionsTab';
import AdminSocialMediaTab from './AdminSocialMediaTab';
import { ClipboardList, FileText, Share2, Briefcase, Sparkles, Database, MessageSquare, Bell, Smartphone } from 'lucide-react';
import AdminPortfolioTab from './AdminPortfolioTab';
import AdminMatchmakerTab from './AdminMatchmakerTab';
import AdminBackupTab from './AdminBackupTab';
import AdminInquiriesTab from './AdminInquiriesTab';
import AdminAnnouncementsTab from './AdminAnnouncementsTab';
import AdminPushNotificationsTab from './AdminPushNotificationsTab';
import useAuth from '../../hooks/useAuth';

export default function AdminPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'admin';

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const setTab = (tab, sub = null) => {
    if (sub) {
      setSearchParams({ tab, sub });
    } else {
      setSearchParams({ tab });
    }
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: BarChart3 },
    { id: 'matchmaker', name: 'Auto Matchmaker', icon: Sparkles },
    { id: 'users', name: 'Users & Accounts', icon: Users },
    { id: 'profiles', name: 'Profiles Moderation', icon: HeartHandshake },
    { id: 'inquiries', name: 'Direct Inquiries', icon: MessageSquare },
    { id: 'verifications', name: 'Verifications', icon: ShieldCheck },
    { id: 'requests', name: 'Rishta Requests', icon: Layers },
    { id: 'financials', name: 'Financials & Unlocks', icon: CreditCard },
    { id: 'assisted', name: 'Assisted Accounts', icon: UserPlus },
    { id: 'listings', name: 'Assisted Listings', icon: ClipboardList },
    { id: 'submissions', name: 'Assisted Submissions', icon: FileText },
    { id: 'social-media', name: 'Social Media', icon: Share2 },
    { id: 'portfolio', name: 'My Portfolio', icon: Briefcase },
    { id: 'announcements', name: 'Announcements', icon: Bell },
    { id: 'push-notifications', name: 'Mobile Push', icon: Smartphone },
    { id: 'backup', name: 'Database Backup', icon: Database },
  ];

  return (
    <div data-admin-root="true" className="min-h-screen pb-20 pt-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header with Title and Back to App Link */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E5DEED] pb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#F5C84C] flex items-center justify-center text-[#29243A] font-bold shadow-sm border border-[#E2B12C]">
              <Shield className="w-5 h-5 text-[#29243A]" />
            </div>
            <div>
              <h1 className="text-[24px] sm:text-[28px] font-[750] text-[#29243A] tracking-tight flex items-center gap-2 flex-wrap">
                <span>RaabtaNow <span className="text-[#9D174D]">Admin Control</span></span>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                  isSuperAdmin 
                    ? 'bg-[#FEF7E0] text-[#785100] border-[#F0D170]' 
                    : 'bg-[#EFF9FA] text-[#0B5F73] border-[#A5E0EA]'
                }`}>
                  {isSuperAdmin ? 'Super Admin' : 'Staff Access'}
                </span>
              </h1>
              <p className="text-[14px] text-[#514B5D] font-medium mt-0.5">Administrative management, user moderation, and financial audit portal.</p>
            </div>
          </div>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#29243A] hover:bg-[#F7F3FA] px-4 py-2.5 rounded-xl bg-white border border-[#DBD1E8] shadow-2xs transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#6941A5]" /> Back to Matrimonial Dashboard
          </Link>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[14px] font-semibold transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'lp-btn-yellow font-[650]'
                    : 'bg-white text-[#30283D] hover:text-[#29243A] hover:bg-[#F7F3FA] border border-[#DBD1E8]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="mt-6">
          {activeTab === 'overview' && <AdminOverviewTab onNavigateTab={setTab} />}
          {activeTab === 'matchmaker' && <AdminMatchmakerTab />}
          {activeTab === 'users' && <AdminUsersTab />}
          {activeTab === 'profiles' && <AdminProfilesTab />}
          {activeTab === 'inquiries' && <AdminInquiriesTab />}
          {activeTab === 'verifications' && <AdminVerificationsTab />}
          {activeTab === 'requests' && <AdminRequestsTab />}
          {activeTab === 'financials' && <AdminFinancialsTab />}
          {activeTab === 'assisted' && <AdminAssistedTab />}
          {activeTab === 'listings' && <AdminAssistedListingsTab />}
          {activeTab === 'submissions' && <AdminAssistedSubmissionsTab />}
          {activeTab === 'social-media' && <AdminSocialMediaTab />}
          {activeTab === 'portfolio' && <AdminPortfolioTab />}
          {activeTab === 'announcements' && <AdminAnnouncementsTab />}
          {activeTab === 'push-notifications' && <AdminPushNotificationsTab />}
          {activeTab === 'backup' && <AdminBackupTab />}
        </div>
      </div>
    </div>
  );
}
