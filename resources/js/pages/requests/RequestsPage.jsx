import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Send,
  Inbox,
  Clock,
  CheckCircle,
  XCircle,
  Ban,
  Hourglass,
  Eye,
  Calendar,
  Lock,
  Unlock,
  MessageSquare,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Camera,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  getReceivedRequests,
  getSentRequests,
  acceptRequest,
  declineRequest,
  cancelRequest,
  requestVerification,
  getMyAssistedInquiries,
  getRequestCounts,
  getActiveChats,
} from '../../api/requests';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import EmptyState from '../../components/ui/EmptyState';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Alert from '../../components/ui/Alert';
import Pagination from '../../components/ui/Pagination';
import ContactUnlockModal from '../../components/requests/ContactUnlockModal';
import AcceptProposalModal from '../../components/requests/AcceptProposalModal';
import ReplyProposalModal from '../../components/requests/ReplyProposalModal';
import EditProposalModal from '../../components/requests/EditProposalModal';
import PhotoExchangeModal from '../../components/requests/PhotoExchangeModal';
import AssistedReplyModal from '../../components/requests/AssistedReplyModal';
import ProposalChatModal from '../../components/requests/ProposalChatModal';
import IdentityVerificationGateModal from '../../components/verification/IdentityVerificationGateModal';
import useAuth from '../../hooks/useAuth';

export default function RequestsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('received'); // 'received' | 'sent' | 'chats' | 'assisted'
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [expandedCode, setExpandedCode] = useState(null);

  useEffect(() => {
    setExpandedCode(null);
  }, [activeTab, statusFilter, page]);

  // TanStack React Query for counts & requests feed
  const { data: countsData } = useQuery({
    queryKey: ['requestCounts'],
    queryFn: async () => {
      const res = await getRequestCounts();
      return (res.success && res.data) ? res.data : { received: 0, sent: 0, assisted_inquiries: 0 };
    },
  });

  const counts = countsData || { received: 0, sent: 0, assisted_inquiries: 0, active_chats: 0, unread_messages: 0 };

  const { data: requestsResponse, isLoading: loading } = useQuery({
    queryKey: ['requests', activeTab, page, statusFilter],
    queryFn: async () => {
      if (activeTab === 'assisted') {
        const res = await getMyAssistedInquiries({ page });
        return res;
      } else if (activeTab === 'chats') {
        const res = await getActiveChats({ page });
        return res;
      } else {
        const params = { page };
        if (statusFilter) params.status = statusFilter;
        const res = activeTab === 'received'
          ? await getReceivedRequests(params)
          : await getSentRequests(params);
        return res;
      }
    },
  });

  const requests = requestsResponse?.data || [];
  const meta = requestsResponse?.meta || null;

  const fetchRequests = () => {
    queryClient.invalidateQueries({ queryKey: ['requests'] });
    queryClient.invalidateQueries({ queryKey: ['requestCounts'] });
  };

  // Actions
  const [actionLoading, setActionLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [confirmAcceptOpen, setConfirmAcceptOpen] = useState(false);
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [editProposalModalOpen, setEditProposalModalOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [confirmDeclineOpen, setConfirmDeclineOpen] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [confirmPhotoRequestOpen, setConfirmPhotoRequestOpen] = useState(false);
  const [photoRequestTarget, setPhotoRequestTarget] = useState(null);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockRequest, setUnlockRequest] = useState(null);
  const [identityGateOpen, setIdentityGateOpen] = useState(false);
  const [assistedReplyModalOpen, setAssistedReplyModalOpen] = useState(false);
  const [selectedAssistedInquiry, setSelectedAssistedInquiry] = useState(null);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatRequest, setChatRequest] = useState(null);

  // Handle returning from Safepay Checkout redirect
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const paymentStatus = searchParams.get('payment');
    const reqCode = searchParams.get('request');

    if (paymentStatus === 'success') {
      setActionFeedback({
        type: 'success',
        message: 'Payment completed successfully via Safepay! Please complete phone SMS verification below.',
      });
      if (reqCode) {
        setUnlockRequest({ request_code: reqCode });
        setUnlockModalOpen(true);
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentStatus === 'failed') {
      setActionFeedback({
        type: 'error',
        message: 'Safepay payment could not be completed or was rejected. Please try again.',
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentStatus === 'cancelled') {
      setActionFeedback({
        type: 'info',
        message: 'Safepay payment process was cancelled.',
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleAccept = async () => {
    if (!selectedRequest) return;
    setActionLoading(true);
    try {
      await acceptRequest(selectedRequest.request_code);
      setConfirmAcceptOpen(false);
      setActionFeedback({ type: 'success', message: 'Rishta request accepted!' });
      fetchRequests(activeTab, page, statusFilter);
    } catch (err) {
      setConfirmAcceptOpen(false);
      const errData = err.response?.data;
      const errCode = errData?.error_code || errData?.error;
      const isIdentityReq = errCode === 'IDENTITY_VERIFICATION_REQUIRED'
        || errData?.errors?.identity_verified === false
        || errData?.message?.toLowerCase().includes('identity verification')
        || errData?.message?.toLowerCase().includes('cnic');

      if (isIdentityReq) {
        setIdentityGateOpen(true);
      } else {
        setActionFeedback({ type: 'error', message: errData?.message || 'Failed to accept request.' });
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecline = async () => {
    if (!selectedRequest) return;
    setActionLoading(true);
    try {
      await declineRequest(selectedRequest.request_code);
      setConfirmDeclineOpen(false);
      setActionFeedback({ type: 'info', message: 'Rishta request declined.' });
      fetchRequests(activeTab, page, statusFilter);
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to decline request.' });
      setConfirmDeclineOpen(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!selectedRequest) return;
    setActionLoading(true);
    try {
      await cancelRequest(selectedRequest.request_code);
      setConfirmCancelOpen(false);
      setActionFeedback({ type: 'info', message: 'Rishta request cancelled.' });
      fetchRequests(activeTab, page, statusFilter);
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to cancel request.' });
      setConfirmCancelOpen(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestVerification = async (requestCode, type) => {
    setActionLoading(true);
    try {
      const res = await requestVerification(requestCode, type);
      setActionFeedback({ type: 'success', message: res.message });
      fetchRequests(activeTab, page, statusFilter);
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.response?.data?.message || 'Verification request failed.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmPhotoRequest = async () => {
    if (!photoRequestTarget) return;
    const reqCode = photoRequestTarget.request_code;
    setConfirmPhotoRequestOpen(false);
    await handleRequestVerification(reqCode, 'photo');
    setPhotoRequestTarget(null);
  };

  const getAssistedStatusBadge = (status) => {
    switch (status) {
      case 'new':
        return (
          <Badge variant="warning" className="inline-flex items-center gap-1 font-bold">
            <Clock className="w-3 h-3" />
            <span>Under Review / زیرِ غور</span>
          </Badge>
        );
      case 'contacted':
        return (
          <Badge variant="info" className="inline-flex items-center gap-1 font-bold">
            <Clock className="w-3 h-3" />
            <span>Matchmaker Reviewing / رابطہ ہوا</span>
          </Badge>
        );
      case 'in_progress':
        return (
          <Badge variant="purple" className="inline-flex items-center gap-1 font-bold">
            <Sparkles className="w-3 h-3" />
            <span>In Coordination / پیشرفت میں</span>
          </Badge>
        );
      case 'introduced':
        return (
          <Badge variant="success" className="inline-flex items-center gap-1 font-bold">
            <CheckCircle className="w-3 h-3" />
            <span>Introduced / تعارف کروایا گیا</span>
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="danger" className="inline-flex items-center gap-1 font-bold">
            <XCircle className="w-3 h-3" />
            <span>Not Suitable / غیر موزوں</span>
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="neutral" className="inline-flex items-center gap-1 font-bold">
            <Ban className="w-3 h-3" />
            <span>Cancelled / منسوخ</span>
          </Badge>
        );
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const getStatusBadge = (status, adminStatus, isSender) => {
    if (adminStatus === 'needs_revision') {
      return (
        <Badge variant="warning" className="inline-flex items-center gap-1 font-bold bg-amber-500/20 text-amber-300 border-amber-500/40">
          <AlertCircle className="w-3 h-3 text-amber-400" />
          <span>Needs Correction / ترمیم درکار ہے</span>
        </Badge>
      );
    }

    switch (status) {
      case 'pending':
        if (isSender && adminStatus === 'pending_review') {
          return (
            <Badge variant="warning" className="inline-flex items-center gap-1 font-bold">
              <Clock className="w-3 h-3" />
              <span>Under Admin Review / زیرِ جائزہ</span>
            </Badge>
          );
        }
        if (isSender && adminStatus === 'rejected') {
          return (
            <Badge variant="danger" className="inline-flex items-center gap-1 font-bold">
              <XCircle className="w-3 h-3" />
              <span>Review Rejected</span>
            </Badge>
          );
        }
        return (
          <Badge variant="warning" className="inline-flex items-center gap-1 font-bold">
            <Clock className="w-3 h-3" />
            <span>Pending</span>
          </Badge>
        );
      case 'accepted':
        if (adminStatus === 'pending_review') {
          return (
            <Badge variant="warning" className="inline-flex items-center gap-1 font-bold">
              <Clock className="w-3 h-3" />
              <span>{isSender ? 'Response Under Review' : 'Awaiting Admin Approval'}</span>
            </Badge>
          );
        }
        return (
          <Badge variant="success" className="inline-flex items-center gap-1 font-bold">
            <CheckCircle className="w-3 h-3" />
            <span>Accepted</span>
          </Badge>
        );
      case 'declined':
        return (
          <Badge variant="danger" className="inline-flex items-center gap-1 font-bold">
            <XCircle className="w-3 h-3" />
            <span>Declined</span>
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="neutral" className="inline-flex items-center gap-1 font-bold">
            <Ban className="w-3 h-3" />
            <span>Cancelled</span>
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="neutral" className="inline-flex items-center gap-1 font-bold">
            <Hourglass className="w-3 h-3" />
            <span>Expired</span>
          </Badge>
        );
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-[#E7E0EE]">
        <h1 className="text-[28px] sm:text-[34px] font-[750] text-[#29243A] tracking-tight">
          Rishta Requests
        </h1>
        <p className="text-[15px] text-[#514B5D] font-[450] mt-1">
          Manage received formal expressions of interest and track requests you sent to candidate profiles.
        </p>
      </div>

      {actionFeedback && (
        <Alert
          variant={actionFeedback.type === 'error' ? 'danger' : actionFeedback.type === 'success' ? 'success' : 'info'}
          dismissible
          onClose={() => setActionFeedback(null)}
        >
          {actionFeedback.message}
        </Alert>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex rounded-2xl bg-[#F7F3FA] p-1.5 border border-[#E7E0EE] max-w-full sm:max-w-2xl overflow-x-auto gap-1">
          <button
            type="button"
            onClick={() => { setActiveTab('received'); setPage(1); }}
            className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-[14px] font-semibold transition-all cursor-pointer ${
              activeTab === 'received'
                ? 'lp-btn-yellow font-[650]'
                : 'text-[#514B5D] hover:text-[#29243A] hover:bg-white/80'
            }`}
          >
            <Inbox className="w-4 h-4 shrink-0" />
            <span>Received</span>
            {counts.received > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-white text-[#29243A] font-bold border border-[#E2D9EC]">
                {counts.received}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('sent'); setPage(1); }}
            className={`flex-1 min-w-[110px] flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-[14px] font-semibold transition-all cursor-pointer ${
              activeTab === 'sent'
                ? 'lp-btn-yellow font-[650]'
                : 'text-[#514B5D] hover:text-[#29243A] hover:bg-white/80'
            }`}
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>Sent</span>
            {counts.sent > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-white text-[#29243A] font-bold border border-[#E2D9EC]">
                {counts.sent}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('chats'); setPage(1); }}
            className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-[14px] font-semibold transition-all cursor-pointer ${
              activeTab === 'chats'
                ? 'lp-btn-yellow font-[650]'
                : 'text-[#514B5D] hover:text-[#29243A] hover:bg-white/80'
            }`}
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Chats</span>
            {(counts.unread_messages > 0 || counts.active_chats > 0) && (
              <span
                className={`ml-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
                  counts.unread_messages > 0
                    ? 'bg-rose-600 text-white border-rose-500'
                    : 'bg-white text-[#29243A] border-[#E2D9EC]'
                }`}
                data-keep-white={counts.unread_messages > 0 ? 'true' : undefined}
              >
                {counts.unread_messages > 0 ? `${counts.unread_messages} new` : counts.active_chats}
              </span>
            )}
          </button>
        </div>

        {/* Status Filter (Received & Sent tabs only) */}
        {activeTab !== 'assisted' && activeTab !== 'chats' && (
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-[580] text-[#51475D]">Filter status:</span>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="text-[14px] font-medium rounded-xl border border-[#D6CEE2] py-2 px-3 bg-white text-[#29243A] cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="declined">Declined</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-20">
          <LoadingState text={`Loading ${activeTab === 'assisted' ? 'assisted profile inquiries' : `${activeTab} rishta requests`}...`} />
        </div>
      ) : requests.length === 0 ? (
        <div className="py-12">
          {activeTab === 'chats' ? (
            <EmptyState
              icon={MessageSquare}
              title="No active proposal chats yet / ابھی کوئی چیٹ نہیں"
              description="Open any pending or accepted proposal in Received or Sent and click 'Reply / Ask' to exchange up to 5 Q&A messages safely before accepting."
              action={
                <Button variant="primary" onClick={() => setActiveTab('received')}>
                  View Received Proposals
                </Button>
              }
            />
          ) : activeTab === 'assisted' ? (
            <EmptyState
              icon={Sparkles}
              title="No assisted inquiries yet / کوئی اسسٹڈ رابطہ نہیں"
              description="You have not inquired about any matchmaker-assisted profiles yet. When you inquire about assisted profiles, they will appear here along with live coordinator status updates."
              action={
                <Link to="/search">
                  <Button variant="primary">Browse Assisted Profiles</Button>
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={activeTab === 'received' ? Inbox : Send}
              title={activeTab === 'received' ? 'No received requests' : 'No sent requests'}
              description={
                activeTab === 'received'
                  ? 'You have not received any Rishta requests yet. When candidates express formal interest in your profile, they will appear here.'
                  : 'You have not sent any Rishta requests yet. Search active candidates and send a formal expression of interest.'
              }
              action={
                activeTab === 'sent' && (
                  <Link to="/search">
                    <Button variant="primary">Browse Candidates</Button>
                  </Link>
                )
              }
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {activeTab === 'assisted' ? (
            requests.map((inq) => {
              const listing = inq.listing;
              return (
                <Card
                  key={inq.id}
                  className="p-3.5 sm:p-5 bg-navy-800 border border-slate-750 shadow-md hover:border-magenta-500/40 transition-colors rounded-2xl flex flex-col gap-3 sm:gap-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                    {/* Left: Inquiry Info & Listing Summary */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-mono text-xs font-bold text-slate-400 bg-navy-900 px-2.5 py-1 rounded-lg border border-slate-750">
                          Inquiry #{inq.id}
                        </span>
                        {getAssistedStatusBadge(inq.status)}
                        <span className="text-xs text-slate-400">
                          {inq.created_at ? new Date(inq.created_at).toLocaleDateString() : ''}
                        </span>
                      </div>

                      {listing ? (
                        <div>
                          <div className="flex items-baseline gap-2">
                            <Link
                              to={`/assisted-listings/${listing.listing_code}`}
                              className="font-serif text-lg font-bold text-white hover:text-magenta-400 transition-colors"
                            >
                              Assisted Listing #{listing.listing_code}
                            </Link>
                            <span className="text-xs font-bold text-slate-400">
                              ({listing.age ? `${listing.age} yrs • ` : ''}{listing.gender} • {listing.city})
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {[listing.education, listing.profession, listing.marital_status].filter(Boolean).join(' • ')}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">Listing details no longer available</p>
                      )}
                    </div>

                    {/* Right: Actions */}
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-750/70">
                      {inq.can_reply ? (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={MessageSquare}
                          className="font-bold bg-cyan-600 hover:bg-cyan-500 shadow-md shadow-cyan-900/30"
                          onClick={() => {
                            setSelectedAssistedInquiry(inq);
                            setAssistedReplyModalOpen(true);
                          }}
                        >
                          Reply to Matchmaker / جواب دیں
                        </Button>
                      ) : inq.last_sender === 'user' ? (
                        <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 border border-amber-500/25 text-amber-300 flex items-center gap-1.5">
                          <span>⏳ Awaiting Matchmaker Reply / ایڈمن کے اگلے جواب کا انتظار کریں</span>
                        </span>
                      ) : null}

                      {listing && (
                        <Link to={`/assisted-listings/${listing.listing_code}`}>
                          <Button variant="secondary" size="sm" icon={Eye} className="font-bold">
                            View Listing / مکمل تفصیل
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* User Submitted Initial Message */}
                  {inq.message && (
                    <div className="w-full pt-3 border-t border-slate-750/70">
                      <div className="bg-navy-900/80 p-3 rounded-xl border border-slate-750/80 text-xs">
                        <span className="font-bold text-slate-400 block text-[10px] uppercase mb-1">
                          Your Initial Inquiry Note / آپ کا ابتدائی پیغام:
                        </span>
                        <p className="text-slate-200 italic leading-relaxed">"{inq.message}"</p>
                      </div>
                    </div>
                  )}

                  {/* Matchmaker Conversation Thread (Admin Updates & User Replies) */}
                  {(inq.conversation?.length > 0 || inq.admin_message) && (
                    <div className="w-full pt-3 border-t border-slate-750/70 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                        Matchmaker Communication Record / رابطہ کا ریکارڈ:
                      </span>
                      <div className="space-y-2">
                        {inq.conversation?.length > 0 ? (
                          inq.conversation.map((msg, idx) => {
                            const isAdmin = msg.sender === 'admin';
                            return (
                              <div
                                key={idx}
                                className={`p-3 rounded-xl text-xs leading-relaxed ${
                                  isAdmin
                                    ? 'bg-purple-950/40 border border-purple-500/30 text-purple-100'
                                    : 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-100 ml-4'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[10px] font-bold mb-1 opacity-80">
                                  <span className={isAdmin ? 'text-purple-300' : 'text-emerald-300'}>
                                    {isAdmin ? '🛡️ Matchmaker Coordinator / ایڈمن کا پیغام' : '👤 You / آپ کا جواب'}
                                  </span>
                                  <span className="text-slate-400 font-normal">
                                    {msg.created_at ? new Date(msg.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                  </span>
                                </div>
                                <p className="italic">{msg.message}</p>
                              </div>
                            );
                          })
                        ) : inq.admin_message ? (
                          <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-xs space-y-1">
                            <div className="flex items-center gap-1.5 font-bold text-purple-300 uppercase text-[10px]">
                              <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                              <span>Matchmaker Update / اسسٹنٹ کوآرڈینیٹر کا پیغام:</span>
                            </div>
                            <p className="leading-relaxed pl-5 italic text-purple-100">{inq.admin_message}</p>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )}

                  {/* Admin Internal/Public Notes fallback */}
                  {inq.admin_notes && !inq.admin_message && (!inq.conversation || inq.conversation.length === 0) && (
                    <div className="w-full p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-purple-300 uppercase text-[10px]">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Matchmaker Update / اسسٹنٹ کوآرڈینیٹر کا جواب:</span>
                      </div>
                      <p className="leading-relaxed pl-5 italic text-purple-100">{inq.admin_notes}</p>
                    </div>
                  )}
                </Card>
              );
            })
          ) : activeTab === 'chats' ? (
            <div className="space-y-3">
              {requests.map((req) => {
                const candidate = req.candidate_profile;
                const summary = req.chat_summary || {};
                const unread = Number(summary.unread_count || 0);
                const myRemaining = summary.my_remaining ?? 5;
                const maxPerSide = summary.max_per_side ?? 5;
                const previewText =
                  summary.last_message_preview ||
                  req.sender_questions ||
                  'Tap to open Q&A conversation';
                const lastTime = summary.last_message_at || req.updated_at || req.created_at;
                const formattedTime = lastTime
                  ? new Date(lastTime).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })
                  : '';

                return (
                  <div
                    key={req.request_code}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setChatRequest(req);
                      setChatModalOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setChatRequest(req);
                        setChatModalOpen(true);
                      }
                    }}
                    className={`w-full px-4 py-4 rounded-2xl bg-white border-[1.5px] transition-all cursor-pointer flex items-center gap-3.5 text-left shadow-[0_6px_18px_-6px_rgba(41,36,58,0.08)] ${
                      unread > 0
                        ? 'border-[#B89CE0] border-l-4 border-l-[#6941A5] bg-[#FAF7FD] hover:bg-[#F4EEFA]'
                        : 'border-[#DBD1E8] hover:border-[#B89CE0] hover:bg-[#FAF8FC]'
                    }`}
                  >
                    {/* Left Circular Avatar + Unread Dot */}
                    <div className="relative shrink-0">
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm border ${
                          candidate?.gender === 'female'
                            ? 'bg-[#FCEFF3] border-[#F2CCD9] text-[#9D174D]'
                            : 'bg-[#EFF9FA] border-[#A5E0EA] text-[#0B5F73]'
                        }`}
                      >
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      {unread > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-600 border-2 border-white" />
                      )}
                    </div>

                    {/* Middle: Candidate + Last Message Preview */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[15.5px] text-[#29243A] truncate">
                          {candidate?.profile_code
                            ? `Candidate #${candidate.profile_code}`
                            : `Proposal #${req.request_code}`}
                        </span>
                        {candidate && (
                          <span className="text-[13px] text-[#625B6E] font-medium truncate">
                            {candidate.age} yrs • {candidate.city}
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border uppercase ${
                            req.status === 'accepted'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : req.status === 'pending'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-[#F3EFF8] text-[#514B5D] border-[#DFD8E8]'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <p
                        className={`text-[14px] mt-1.5 truncate ${
                          unread > 0 ? 'text-[#29243A] font-semibold' : 'text-[#514B5D] font-[450]'
                        }`}
                      >
                        {previewText}
                      </p>
                    </div>

                    {/* Right: Time + Unread / Quota + Profile Shortcut */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#625B6E] font-medium">
                          {formattedTime}
                        </span>
                        {candidate?.profile_code && (
                          <Link
                            to={`/profiles/${candidate.profile_code}`}
                            onClick={(e) => e.stopPropagation()}
                            title="View full profile"
                            className="p-1.5 rounded-lg text-[#51475D] hover:text-[#29243A] hover:bg-[#E9DFF2] transition"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {unread > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white" data-keep-white="true">
                            {unread} new
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F7F3FA] text-[#30283D] border border-[#DFD5EB] font-mono">
                          {myRemaining}/{maxPerSide} left
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            requests.map((req) => {
            const candidate = req.candidate_profile;
            const isExpanded = expandedCode === req.request_code;
            const toggleExpand = () =>
              setExpandedCode((prev) => (prev === req.request_code ? null : req.request_code));
            const unreadMsgs = Number(req.chat_summary?.unread_count || 0);
            const accentBorder =
              req.status === 'accepted'
                ? 'border-l-emerald-500'
                : req.status === 'pending'
                ? 'border-l-[#F5C84C]'
                : ['declined', 'cancelled'].includes(req.status)
                ? 'border-l-rose-400'
                : 'border-l-[#6941A5]';

            return (
              <Card
                key={req.request_code}
                className={`bg-white border-[1.5px] border-l-4 ${accentBorder} shadow-[0_8px_24px_-8px_rgba(41,36,58,0.10)] transition-all rounded-2xl overflow-hidden ${
                  isExpanded
                    ? 'border-[#B89CE0] ring-2 ring-[#E9DFF2]/70 p-4 sm:p-6 flex flex-col gap-4'
                    : 'border-[#DBD1E8] hover:border-[#B89CE0] p-4 sm:px-5 sm:py-4'
                }`}
              >
                {/* Clickable Compact Accordion Header (Always Visible) */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={toggleExpand}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleExpand();
                    }
                  }}
                  className="flex items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[17px] sm:text-[18px] font-bold text-[#29243A] truncate">
                        {candidate ? `Candidate #${candidate.profile_code}` : `Proposal #${req.request_code}`}
                      </span>
                      {getStatusBadge(req.status, req.admin_status, req.is_sender)}
                      {req.is_contact_unlocked && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          ✓ Unlocked
                        </span>
                      )}
                      {req.receiver_profile_change_warning?.changed && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          ⚠️ Profile Updated
                        </span>
                      )}
                      {unreadMsgs > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white" data-keep-white="true">
                          {unreadMsgs} new msg
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[13.5px] text-[#514B5D] font-medium flex-wrap">
                      {candidate && (
                        <span>
                          {candidate.age} yrs • {candidate.gender} • {candidate.city}
                        </span>
                      )}
                      <span className="text-slate-600">•</span>
                      <span className="font-mono text-[11px] text-slate-500">#{req.request_code}</span>
                      {req.created_at && (
                        <>
                          <span className="text-slate-600">•</span>
                          <span className="text-[11px] text-slate-500">
                            {new Date(req.created_at).toLocaleDateString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                      isExpanded
                        ? 'bg-magenta-500/20 border-magenta-500/40 text-magenta-300'
                        : 'bg-navy-900/80 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>

                {/* Expanded Complete Proposal Body (Only 1 open at a time) */}
                {isExpanded && (
                  <div className="pt-3 border-t border-slate-750/70 flex flex-col gap-3 sm:gap-4">
                {req.receiver_profile_change_warning?.changed && (
                  <div className="p-3 sm:p-3.5 rounded-xl border border-amber-500/50 bg-amber-500/15 flex items-start gap-2.5 text-xs">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 flex-1">
                      <p className="font-bold text-amber-200">
                        Notice: Candidate Profile Updated After Your Proposal / اہم اطلاع
                      </p>
                      <p className="text-amber-100/90 leading-relaxed">
                        {req.receiver_profile_change_warning.summary}
                      </p>
                      {req.receiver_profile_change_warning.summary_ur && (
                        <p className="font-urdu text-[11px] text-amber-200/90 leading-relaxed" dir="rtl">
                          {req.receiver_profile_change_warning.summary_ur}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                  {/* Left: Candidate education/profession details */}
                  <div className="space-y-1">
                    {candidate ? (
                      <p className="text-xs text-slate-300">
                        <Link
                          to={`/profiles/${candidate.profile_code}`}
                          className="font-bold text-magenta-300 hover:text-magenta-200 underline mr-2"
                        >
                          #{candidate.profile_code}
                        </Link>
                        {candidate.education} • {candidate.profession} • {candidate.religion}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Candidate profile unavailable</p>
                    )}
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-750/70">
                    {candidate && (
                      <Link to={`/profiles/${candidate.profile_code}`}>
                        <Button variant="secondary" size="sm" icon={Eye} className="font-bold">
                          View Profile / مکمل پروفائل
                        </Button>
                      </Link>
                    )}

                    {/* Accepted Connection Actions */}
                    {req.status === 'accepted' && (
                      req.admin_status === 'pending_review' ? (
                        <span className="text-xs text-amber-300 font-semibold bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/30 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{req.is_sender ? 'Response under admin moderation' : 'Awaiting admin approval of your response'}</span>
                        </span>
                      ) : req.admin_status === 'needs_revision' ? (
                        req.can_edit_response ? (
                          <Button
                            variant="primary"
                            size="sm"
                            icon={AlertCircle}
                            onClick={() => {
                              setSelectedRequest(req);
                              if (req.is_sender) {
                                setReplyModalOpen(true);
                              } else {
                                setConfirmAcceptOpen(true);
                              }
                            }}
                            className="font-bold shadow-xs"
                          >
                            Edit & Resubmit Response
                          </Button>
                        ) : (
                          <span className="text-xs text-amber-300 font-semibold bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/30 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>Candidate has been requested by admin to revise their response</span>
                          </span>
                        )
                      ) : req.is_sender && req.receiver_questions && !req.sender_answers ? (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={MessageSquare}
                          onClick={() => {
                            setSelectedRequest(req);
                            setReplyModalOpen(true);
                          }}
                          className="font-bold shadow-xs"
                        >
                          Answer Candidate's Questions
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={Lock}
                          onClick={() => {
                            setUnlockRequest(req);
                            setUnlockModalOpen(true);
                          }}
                          className="font-bold shadow-xs"
                        >
                          Unlock Verified Contact
                        </Button>
                      )
                    )}

                    {/* Pre/Post-Acceptance Q&A Chat Action (Works on Pending & Accepted — without forcing Accept!) */}
                    {['pending', 'accepted'].includes(req.status) &&
                      !(req.status === 'pending' && req.admin_status !== 'approved') && (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={MessageSquare}
                        onClick={() => {
                          setChatRequest(req);
                          setChatModalOpen(true);
                        }}
                        className="whitespace-nowrap font-bold border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/15"
                      >
                        {req.chat_summary?.unread_count > 0
                          ? `💬 ${req.chat_summary.unread_count} New • ${req.chat_summary.my_remaining ?? 5} left`
                          : !req.is_sender && req.status === 'pending'
                          ? `Reply / Ask (${req.chat_summary?.my_remaining ?? 5} left)`
                          : `Q&A Chat (${req.chat_summary?.my_remaining ?? 5} left)`}
                      </Button>
                    )}

                    {/* Received Pending Actions */}
                    {(activeTab === 'received' || (activeTab === 'chats' && !req.is_sender)) && req.status === 'pending' && (
                      <>
                        <Button
                          variant="success"
                          size="sm"
                          icon={CheckCircle}
                          onClick={() => {
                            setSelectedRequest(req);
                            const isVerified = Boolean(req.i_am_identity_verified || user?.is_identity_verified);
                            if (!isVerified) {
                              setIdentityGateOpen(true);
                            } else {
                              setConfirmAcceptOpen(true);
                            }
                          }}
                          className="whitespace-nowrap font-bold"
                        >
                          Review & Accept Proposal
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={XCircle}
                          onClick={() => { setSelectedRequest(req); setConfirmDeclineOpen(true); }}
                          className="whitespace-nowrap"
                        >
                          Decline
                        </Button>
                      </>
                    )}

                    {/* Sent Pending Actions */}
                    {(activeTab === 'sent' || (activeTab === 'chats' && req.is_sender)) && req.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        {req.admin_status === 'needs_revision' && (
                          <Button
                            variant="primary"
                            size="sm"
                            icon={AlertCircle}
                            onClick={() => { setSelectedRequest(req); setEditProposalModalOpen(true); }}
                            className="whitespace-nowrap font-bold bg-amber-600 hover:bg-amber-500 text-white"
                          >
                            Edit Proposal
                          </Button>
                        )}
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => { setSelectedRequest(req); setConfirmCancelOpen(true); }}
                          className="whitespace-nowrap"
                        >
                          Cancel Request
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Simple 3-Step Journey Strip & Clear User Hint */}
                {['pending', 'accepted'].includes(req.status) && (
                  <div className="w-full px-3 py-2 rounded-xl bg-navy-900/75 border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        req.status === 'pending'
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {req.status === 'accepted' ? '✓ ' : ''}1. Q&amp;A Chat
                      </span>
                      <span className="text-slate-600">→</span>
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        req.status === 'accepted'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                      }`}>
                        {req.status === 'accepted' ? '✓ ' : ''}2. Mutual Accept
                      </span>
                      <span className="text-slate-600">→</span>
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        req.is_contact_unlocked
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : req.is_contact_paid
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : req.is_payment_pending
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : req.status === 'accepted' && req.admin_status === 'approved'
                          ? 'bg-magenta-500/20 text-magenta-300 border border-magenta-500/40'
                          : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                      }`}>
                        {req.is_contact_unlocked
                          ? '✓ 3. Contact Unlocked'
                          : req.is_contact_paid
                          ? '3. Verify OTP'
                          : req.is_payment_pending
                          ? '3. Payment Pending'
                          : '3. Unlock Contact'}
                      </span>
                    </div>

                    {req.status === 'pending' && req.admin_status === 'approved' && (
                      <span className="text-[10.5px] text-slate-400">
                        {!req.is_sender
                          ? '💬 You can reply up to 5 messages before accepting — your number stays hidden.'
                          : req.chat_summary?.blocked_reason === 'waiting_for_receiver_reply'
                          ? '⏳ Waiting for their first reply to start Q&A chat.'
                          : '💬 Q&A chat is open — up to 5 messages per side.'}
                      </span>
                    )}
                    {req.status === 'accepted' && req.admin_status === 'approved' && (
                      req.is_contact_unlocked ? (
                        <span className="text-[13px] text-emerald-800 font-semibold">
                          ✅ Contact unlocked — click Unlock Contact to view phone &amp; WhatsApp.
                        </span>
                      ) : req.is_contact_paid ? (
                        <span className="text-[13px] text-cyan-800 font-semibold">
                          📱 Fee paid — complete SMS OTP to view contact numbers.
                        </span>
                      ) : req.is_payment_pending ? (
                        <span className="text-[13px] text-amber-800 font-semibold">
                          ⏳ Payment proof submitted — awaiting admin verification.
                        </span>
                      ) : !req.is_sender ? (
                        <span className="text-[13px] text-amber-800 font-medium">
                          ⏳ Waiting for sender&apos;s payment — or click Unlock Contact to pay yourself.
                        </span>
                      ) : null
                    )}
                  </div>
                )}

                {/* Proposal Q&A Section */}
                {(req.sender_intro || req.sender_questions || req.receiver_intro || req.receiver_answers || req.receiver_questions || req.sender_answers || (req.is_sender && (req.receiver_response_pending_moderation || (req.status === 'accepted' && req.admin_status !== 'approved'))) || (!req.is_sender && (req.sender_answers_pending_moderation || (req.status === 'accepted' && req.admin_status !== 'approved' && req.has_sender_answers)))) && (
                  <div className="w-full pt-4 border-t border-[#E7E0EE] space-y-3">
                    <div className="flex items-center gap-2 text-[13.5px] font-bold text-[#6941A5]">
                      <MessageSquare className="w-4 h-4" />
                      <span>Proposal Communication &amp; Questions / رشتہ انکوائری و سوالات</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[14.5px]">
                      {req.sender_intro && (
                        <div className="bg-[#FAF8FC] p-3.5 rounded-xl border border-[#DFD5EB]">
                          <span className="font-bold text-[#51475D] block text-xs uppercase tracking-wider">
                            {req.is_sender ? 'Your Introduction' : 'Candidate Introduction'}:
                          </span>
                          <p className="text-[#29243A] mt-1.5 leading-relaxed font-[450]">&ldquo;{req.sender_intro}&rdquo;</p>
                        </div>
                      )}

                      {req.sender_questions && (
                        <div className="bg-[#F3FAFC] p-3.5 rounded-xl border border-[#BDE5EE]">
                          <span className="font-bold text-[#0B5F73] block text-xs uppercase tracking-wider">
                            {req.is_sender ? 'Your Questions for Candidate' : "Candidate's Questions for You"}:
                          </span>
                          <p className="text-[#29243A] mt-1.5 leading-relaxed font-[450]">&ldquo;{req.sender_questions}&rdquo;</p>
                        </div>
                      )}

                      {req.is_sender && (req.receiver_response_pending_moderation || (req.status === 'accepted' && req.admin_status !== 'approved')) ? (
                        <div className="col-span-1 md:col-span-2 bg-amber-50 p-3.5 rounded-xl border border-amber-200 text-amber-900 text-[13.5px] font-medium flex items-center gap-2">
                          {req.admin_status === 'needs_revision' ? (
                            <>
                              <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
                              <span>Candidate has been requested by administration to revise their response before delivery.</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-4 h-4 shrink-0 text-amber-700" />
                              <span>Candidate has responded to your proposal! Their answers are currently under admin review and will appear here once approved.</span>
                            </>
                          )}
                        </div>
                      ) : (
                        <>
                          {req.receiver_intro && (
                            <div className="bg-[#F7F3FA] p-3.5 rounded-xl border border-[#DDD0EC]">
                              <span className="font-bold text-[#6941A5] block text-xs uppercase tracking-wider">
                                {req.is_sender ? "Candidate's Family & Background" : 'Your Family & Background'}:
                              </span>
                              <p className="text-[#29243A] mt-1.5 leading-relaxed font-[450]">&ldquo;{req.receiver_intro}&rdquo;</p>
                            </div>
                          )}

                          {req.receiver_answers && (
                            <div className="bg-[#F0FAF5] p-3.5 rounded-xl border border-[#BFE5D1]">
                              <span className="font-bold text-[#166545] block text-xs uppercase tracking-wider">
                                {req.is_sender ? "Candidate's Answers" : 'Your Answers'}:
                              </span>
                              <p className="text-[#29243A] mt-1.5 leading-relaxed font-[450]">&ldquo;{req.receiver_answers}&rdquo;</p>
                            </div>
                          )}

                          {req.receiver_questions && (
                            <div className="bg-[#FEF9E7] p-3.5 rounded-xl border border-[#F0D170]">
                              <span className="font-bold text-[#785100] block text-xs uppercase tracking-wider">
                                {req.is_sender ? "Candidate's Questions" : 'Your Questions'}:
                              </span>
                              <p className="text-[#29243A] mt-1.5 leading-relaxed font-[450]">&ldquo;{req.receiver_questions}&rdquo;</p>
                            </div>
                          )}

                          {!req.is_sender && (req.sender_answers_pending_moderation || (req.status === 'accepted' && req.admin_status !== 'approved' && req.has_sender_answers)) ? (
                            <div className="col-span-1 md:col-span-2 bg-amber-50 p-3.5 rounded-xl border border-amber-200 text-amber-900 text-[13.5px] font-medium flex items-center gap-2">
                              {req.admin_status === 'needs_revision' ? (
                                <>
                                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
                                  <span>Sender has been requested by administration to revise their answers before delivery.</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="w-4 h-4 shrink-0 text-amber-700" />
                                  <span>Sender has submitted answers to your questions! They are currently under moderation review and will appear here shortly.</span>
                                </>
                              )}
                            </div>
                          ) : req.sender_answers ? (
                            <div className="bg-[#F0FAF5] p-3.5 rounded-xl border border-[#BFE5D1]">
                              <span className="font-bold text-[#166545] block text-xs uppercase tracking-wider">
                                {req.is_sender ? 'Your Answers to Questions' : "Candidate's Answers"}:
                              </span>
                              <p className="text-[#29243A] mt-1.5 leading-relaxed font-[450]">&ldquo;{req.sender_answers}&rdquo;</p>
                            </div>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Mutual Trust & Photo Exchange Gate (Unlocked on Pending after Receiver's 1st Reply, OR on Accepted) */}
                {((req.status === 'accepted' && req.admin_status === 'approved' && (!req.receiver_questions || req.sender_answers)) ||
                  (req.status === 'pending' && req.can_exchange_photos)) && (
                  <div className="w-full mt-2 p-4 bg-[#F7F3FA] border border-[#DFD5EB] rounded-2xl space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <span className="text-[14.5px] font-bold text-[#29243A] flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-[#6941A5]" />
                          <span>
                            {req.status === 'accepted'
                              ? 'Stage: Mutual Q&A Completed / سوال و جواب کا مرحلہ مکمل'
                              : 'Optional Private Photo Exchange Unlocked / تصویر کا محفوظ تبادلہ (اختیاری)'}
                          </span>
                        </span>
                        <p className="text-[13.5px] text-[#514B5D] mt-1 leading-relaxed">
                          {req.status === 'accepted'
                            ? 'Carefully evaluate candidate answers. You may exchange photos with candidate before deciding to unlock contact details.'
                            : 'Q&A conversation has started! You may optionally request or exchange watermarked photos before accepting (or politely skip photo sharing).'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Photo Exchange Action */}
                        {req.candidate_photo_shared ? (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={Camera}
                            onClick={() => { setSelectedRequest(req); setPhotoModalOpen(true); }}
                            className="text-xs font-bold shadow-xs"
                          >
                            📷 View Candidate Photo
                          </Button>
                        ) : req.photo_declined_by_candidate ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Camera}
                            onClick={() => { setSelectedRequest(req); setPhotoModalOpen(true); }}
                            className="text-xs font-semibold text-amber-300 border-amber-500/35"
                            title="Candidate family prefers proceeding without photo exchange"
                          >
                            📷 Family Prefers No Photo
                          </Button>
                        ) : req.photo_requested_by_candidate && req.photo_requested_by_me ? (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={Camera}
                            onClick={() => { setSelectedRequest(req); setPhotoModalOpen(true); }}
                            className="text-xs font-bold shadow-xs"
                          >
                            {req.my_photo_shared
                              ? '📷 Mutual Photo: Awaiting Candidate'
                              : req.photo_declined_by_me
                              ? '📷 Photo Skipped (Manage)'
                              : '📷 Mutual Exchange: Upload My Photo'}
                          </Button>
                        ) : req.photo_requested_by_candidate ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="primary"
                              icon={Camera}
                              onClick={() => { setSelectedRequest(req); setPhotoModalOpen(true); }}
                              className="text-xs font-bold shadow-xs"
                            >
                              {req.my_photo_shared
                                ? '📷 Photo Exchanged'
                                : req.photo_declined_by_me
                                ? '📷 Photo Skipped (Manage)'
                                : '📷 Candidate Requested Photo (Respond)'}
                            </Button>
                            {!req.photo_requested_by_me && (
                              <Button
                                size="sm"
                                variant="secondary"
                                icon={Camera}
                                disabled={actionLoading}
                                onClick={() => {
                                  setPhotoRequestTarget(req);
                                  setConfirmPhotoRequestOpen(true);
                                }}
                                className="text-xs font-semibold text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/10"
                              >
                                Request Their Photo Too
                              </Button>
                            )}
                          </div>
                        ) : req.photo_requested_by_me ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Camera}
                            onClick={() => { setSelectedRequest(req); setPhotoModalOpen(true); }}
                            className="text-xs font-semibold text-cyan-300 border-cyan-500/40"
                          >
                            📷 {req.my_photo_shared ? 'Manage My Photo' : 'Photo Requested (Awaiting Candidate)'}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Camera}
                            onClick={() => { setSelectedRequest(req); setPhotoModalOpen(true); }}
                            className="text-xs font-semibold text-cyan-300 border-cyan-500/35 hover:bg-cyan-500/10"
                          >
                            📷 Request / Share Photo
                          </Button>
                        )}

                        {/* CNIC Status Badge */}
                        {req.candidate_nic_shared || req.candidate_is_identity_verified ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-lg shadow-sm">
                            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>CNIC Submitted ✅</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-slate-400 bg-slate-900/50 border border-slate-750 rounded-lg">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span>Verification Pending</span>
                          </span>
                        )}

                        {/* Unlock Contact (Only when Accepted) OR Accept Proposal CTA (for Receiver when Pending) */}
                        {req.status === 'accepted' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            icon={Unlock}
                            onClick={() => {
                              setUnlockRequest(req);
                              setUnlockModalOpen(true);
                            }}
                            className="font-bold text-xs shadow-xs"
                          >
                            {req.is_contact_unlocked ? 'View Unlocked Contact' : 'Satisfied? Unlock Contact'}
                          </Button>
                        ) : !req.is_sender ? (
                          <Button
                            variant="success"
                            size="sm"
                            icon={CheckCircle}
                            onClick={() => {
                              setSelectedRequest(req);
                              const isVerified = Boolean(req.i_am_identity_verified || user?.is_identity_verified);
                              if (!isVerified) {
                                setIdentityGateOpen(true);
                              } else {
                                setConfirmAcceptOpen(true);
                              }
                            }}
                            className="font-bold text-xs shadow-sm"
                          >
                            Satisfied? Accept Proposal
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )}

                {/* Needs Revision Feedback Alert */}
                {req.admin_status === 'needs_revision' && req.admin_notes && (
                  <div className="w-full p-3 bg-amber-500/15 border border-amber-500/30 rounded-xl text-amber-200 text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-amber-400 uppercase text-[11px]">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{req.can_edit_response ? 'Moderator Feedback / درکار ترمیم:' : 'Moderator Update:'}</span>
                    </div>
                    <p className="leading-relaxed pl-5 italic text-amber-100">
                      {req.can_edit_response ? `"${req.admin_notes}"` : 'The other candidate has been requested by administration to revise their answers before delivery.'}
                    </p>
                    {req.can_edit_response && (
                      <div className="pl-5 pt-1">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            setSelectedRequest(req);
                            if (req.status === 'pending') {
                              setEditProposalModalOpen(true);
                            } else if (req.is_sender) {
                              setReplyModalOpen(true);
                            } else {
                              setConfirmAcceptOpen(true);
                            }
                          }}
                          className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs"
                        >
                          Edit & Resubmit Answers
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {req.admin_status === 'rejected' && req.admin_notes && (
                  <div className="w-full p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-300 text-xs">
                    <strong className="block text-[11px] uppercase text-rose-400">Admin Review Note:</strong>
                    <span>{req.admin_notes}</span>
                  </div>
                )}
                  </div>
                )}
              </Card>
            );
          }))}

          {meta && meta.last_page > 1 && (
            <div className="flex justify-center pt-6">
              <Pagination
                currentPage={meta.current_page}
                totalPages={meta.last_page}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          )}
        </div>
      )}

      {/* Phase 5 Contact Unlock & Payment Modal */}
      {unlockRequest && (
        <ContactUnlockModal
          isOpen={unlockModalOpen}
          onClose={() => {
            setUnlockModalOpen(false);
            setUnlockRequest(null);
          }}
          requestCode={unlockRequest.request_code}
          candidateProfile={unlockRequest.candidate_profile}
          onUnlocked={() => {
            fetchRequests(activeTab, page, statusFilter);
          }}
        />
      )}

      {/* Accept Proposal Modal */}
      <AcceptProposalModal
        isOpen={confirmAcceptOpen}
        onClose={() => setConfirmAcceptOpen(false)}
        request={selectedRequest}
        onSuccess={() => {
          setActionFeedback({ type: 'success', message: 'Proposal accepted successfully!' });
          fetchRequests(activeTab, page, statusFilter);
        }}
      />

      {/* Reply Proposal Modal (Sender answers receiver's questions) */}
      <ReplyProposalModal
        isOpen={replyModalOpen}
        onClose={() => {
          setReplyModalOpen(false);
          setSelectedRequest(null);
        }}
        request={selectedRequest}
        onSuccess={() => {
          setActionFeedback({ type: 'success', message: 'Your answers have been submitted for moderation review!' });
          fetchRequests(activeTab, page, statusFilter);
        }}
      />

      {/* Edit Initial Proposal Modal (When Admin requests revision) */}
      <EditProposalModal
        isOpen={editProposalModalOpen}
        onClose={() => {
          setEditProposalModalOpen(false);
          setSelectedRequest(null);
        }}
        request={selectedRequest}
        onSuccess={() => {
          setActionFeedback({ type: 'success', message: 'Your proposal has been updated and resubmitted for moderation review!' });
          fetchRequests(activeTab, page, statusFilter);
        }}
      />

      {/* Private Photo Exchange Modal */}
      <PhotoExchangeModal
        isOpen={photoModalOpen}
        onClose={() => {
          setPhotoModalOpen(false);
          setSelectedRequest(null);
        }}
        request={
          (selectedRequest && requests.find((r) => r.request_code === selectedRequest.request_code)) ||
          selectedRequest
        }
        onSuccess={() => {
          fetchRequests(activeTab, page, statusFilter);
        }}
      />

      <ConfirmDialog
        isOpen={confirmDeclineOpen}
        onClose={() => setConfirmDeclineOpen(false)}
        onConfirm={handleDecline}
        title="Decline Rishta Request"
        message="Are you sure you want to decline this Rishta request? This sender will be permanently prohibited from re-requesting you."
        confirmText="Decline Request"
        cancelText="Review Again"
        variant="danger"
        loading={actionLoading}
      />

      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancel}
        title="Cancel Rishta Request"
        message="Are you sure you want to cancel your sent Rishta request?"
        confirmText="Yes, Cancel"
        cancelText="Keep"
        variant="danger"
        loading={actionLoading}
      />

      <ConfirmDialog
        isOpen={confirmPhotoRequestOpen}
        onClose={() => {
          setConfirmPhotoRequestOpen(false);
          setPhotoRequestTarget(null);
        }}
        onConfirm={handleConfirmPhotoRequest}
        title="Request Candidate Photo / تصویر کی درخواست"
        variant="primary"
        icon={Camera}
        confirmText="جی ہاں، ریکویسٹ بھیجیں"
        cancelText="منسوخ کریں"
        loading={actionLoading}
        description={
          <div className="space-y-3 text-left">
            <div className="p-3 bg-navy-900/80 border border-slate-700/60 rounded-xl space-y-1.5">
              <p className="text-sm font-semibold text-white">
                کیا آپ امیدوار سے تصویر شیئر کرنے کی درخواست کرنا چاہتے ہیں؟
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                امیدوار کے تصویر اپلوڈ کرنے اور <strong>ایڈمن کی کوالٹی جانچ و منظوری (Approval)</strong> کے بعد، آپ واٹر مارک شدہ تصویر بالکل مفت دیکھ سکیں گے۔
              </p>
            </div>
            <div className="p-2.5 bg-cyan-950/40 border border-cyan-800/50 rounded-lg text-xs text-cyan-200 flex items-start gap-2">
              <span className="text-base shrink-0">🛡️</span>
              <span className="leading-snug">
                <strong>مکمل پرائیویسی تحفظ:</strong> تمام تصاویر ایڈمن کی جانچ کے بعد دیکھنے والے کے شناختی واٹر مارک اور اسکرین شاٹ پروٹیکشن کے ساتھ کھلتی ہیں۔
              </span>
            </div>
          </div>
        }
      />

      {identityGateOpen && (
        <IdentityVerificationGateModal
          isOpen={identityGateOpen}
          onClose={() => setIdentityGateOpen(false)}
          actionType="accept"
          onVerified={() => {
            setIdentityGateOpen(false);
            if (selectedRequest) {
              setConfirmAcceptOpen(true);
            }
            fetchRequests(activeTab, page, statusFilter);
          }}
        />
      )}

      {chatModalOpen && chatRequest && (
        <ProposalChatModal
          isOpen={chatModalOpen}
          onClose={() => {
            setChatModalOpen(false);
            setChatRequest(null);
            fetchRequests();
          }}
          request={
            requests.find((r) => r.request_code === chatRequest.request_code) || chatRequest
          }
          onMessagesUpdated={() => fetchRequests()}
          onOpenPhotoExchange={(reqItem) => {
            setChatModalOpen(false);
            setSelectedRequest(reqItem);
            setPhotoModalOpen(true);
          }}
          onAcceptProposal={(reqItem) => {
            setSelectedRequest(reqItem);
            const isVerified = Boolean(reqItem.i_am_identity_verified || user?.is_identity_verified);
            if (!isVerified) {
              setIdentityGateOpen(true);
            } else {
              setConfirmAcceptOpen(true);
            }
          }}
        />
      )}

      {assistedReplyModalOpen && selectedAssistedInquiry && (
        <AssistedReplyModal
          isOpen={assistedReplyModalOpen}
          onClose={() => setAssistedReplyModalOpen(false)}
          inquiry={selectedAssistedInquiry}
          onSuccess={() => fetchRequests(activeTab, page, statusFilter)}
        />
      )}
    </div>
  );
}
