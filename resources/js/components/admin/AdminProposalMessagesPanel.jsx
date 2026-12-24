import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  RefreshCw,
  CheckCircle,
  XCircle,
  ShieldCheck,
  AlertTriangle,
  Search,
  Edit3,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import Button from '../ui/Button';

function formatShortTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-PK', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export default function AdminProposalMessagesPanel({ onCountsChange }) {
  const [messages, setMessages] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('pending_review');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [moderationMode, setModerationMode] = useState('smart_filter');
  const [counts, setCounts] = useState({ pending_review: 0, flagged_pending: 0, approved: 0, rejected: 0, purgeable_old_60d: 0 });
  const [loading, setLoading] = useState(false);
  const [savingMode, setSavingMode] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [purging, setPurging] = useState(false);
  const [showPurgePanel, setShowPurgePanel] = useState(false);
  const [purgeDays, setPurgeDays] = useState(60);
  const [feedback, setFeedback] = useState(null);

  // Inline Edit & Approve state
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  // Reject state
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Collapsible initial proposal question context
  const [expandedContextId, setExpandedContextId] = useState(null);

  const fetchMessages = async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getProposalMessages({
        page,
        status: statusFilter,
        flagged_only: flaggedOnly ? 1 : undefined,
        search: search.trim() || undefined,
      });
      const paginator = data.messages || {};
      setMessages(paginator.data || []);
      setPagination({
        current_page: paginator.current_page || 1,
        last_page: paginator.last_page || 1,
        total: paginator.total || 0,
      });
      if (data.moderation_mode) setModerationMode(data.moderation_mode);
      if (data.counts) {
        setCounts(data.counts);
        if (onCountsChange) onCountsChange(data.counts);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load proposal messages.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(1);
  }, [statusFilter, flaggedOnly]);

  const handleToggleMode = async (newMode) => {
    if (newMode === moderationMode || savingMode) return;
    setSavingMode(true);
    setFeedback(null);
    try {
      const res = await adminApi.updateProposalMessageSettings(newMode);
      setModerationMode(res.data?.moderation_mode || newMode);
      setFeedback({ type: 'success', text: res.message || 'Moderation mode updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to update moderation mode.' });
    } finally {
      setSavingMode(false);
    }
  };

  const handleApprove = async (id, editedText = undefined) => {
    setActionId(id);
    setFeedback(null);
    try {
      const res = await adminApi.approveProposalMessage(id, editedText);
      setFeedback({ type: 'success', text: res.message || 'Message approved & delivered!' });
      setEditingId(null);
      setEditText('');
      fetchMessages(pagination.current_page);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Approval failed.' });
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id) => {
    setActionId(id);
    setFeedback(null);
    try {
      const res = await adminApi.rejectProposalMessage(id, rejectReason.trim());
      setFeedback({ type: 'info', text: res.message || 'Message rejected.' });
      setRejectingId(null);
      setRejectReason('');
      fetchMessages(pagination.current_page);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Rejection failed.' });
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (m) => {
    const reqStatus = m.rishta_request?.status;
    const isActiveChat = ['pending', 'accepted'].includes(reqStatus) && m.moderation_status !== 'rejected';
    const confirmMsg = isActiveChat
      ? '⚠️ This message belongs to an ACTIVE proposal. Deleting it removes it from the chat thread and restores 1 message slot for the sender. Continue?'
      : 'Permanently delete this message? This cannot be undone.';

    if (!window.confirm(confirmMsg)) return;

    setActionId(m.id);
    setFeedback(null);
    try {
      const res = await adminApi.deleteProposalMessage(m.id);
      setFeedback({ type: 'info', text: res.message || 'Message deleted.' });
      fetchMessages(pagination.current_page);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Delete failed.' });
    } finally {
      setActionId(null);
    }
  };

  const handlePurgeOld = async () => {
    if (
      !window.confirm(
        `Safely delete all Rejected messages and Closed-proposal messages older than ${purgeDays} days? Active pending/accepted chats will NOT be touched.`
      )
    ) {
      return;
    }

    setPurging(true);
    setFeedback(null);
    try {
      const res = await adminApi.purgeOldProposalMessages(purgeDays);
      setFeedback({ type: 'success', text: res.message || 'Old messages cleaned up.' });
      setShowPurgePanel(false);
      fetchMessages(1);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Cleanup failed.' });
    } finally {
      setPurging(false);
    }
  };

  const getStatusPill = (status) => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          <CheckCircle className="w-2.5 h-2.5" /> Approved
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-500/15 text-rose-300 border border-rose-500/30">
          <XCircle className="w-2.5 h-2.5" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
        <Clock className="w-2.5 h-2.5" /> Pending Review
      </span>
    );
  };

  const getProposalStatusColor = (status) => {
    if (status === 'accepted') return 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25';
    if (status === 'declined' || status === 'cancelled') return 'text-rose-300 bg-rose-500/10 border-rose-500/25';
    return 'text-amber-300 bg-amber-500/10 border-amber-500/25';
  };

  return (
    <div className="space-y-4">
      {/* Compact Moderation Mode Bar */}
      <div className="px-4 py-3 rounded-2xl bg-navy-800/90 border border-cyan-500/25 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
              <span>Q&amp;A Moderation Mode</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                moderationMode === 'smart_filter'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}>
                {moderationMode === 'smart_filter' ? 'Active: Smart Filter' : 'Active: Review All'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              Smart Filter auto-delivers clean replies and holds phone digits (<code className="text-slate-300">03xx</code>), spelled numbers (<code className="text-slate-300">zero three / sifar</code>), emails, &amp; social handles for review.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleToggleMode('smart_filter')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              moderationMode === 'smart_filter'
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm shadow-emerald-600/25'
                : 'bg-navy-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            🛡️ Smart Filter
          </button>
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleToggleMode('review_all')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              moderationMode === 'review_all'
                ? 'bg-amber-600 text-white border-amber-400 shadow-sm shadow-amber-600/25'
                : 'bg-navy-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            🔒 Review ALL
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
              : feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-[11px] opacity-70 hover:opacity-100 ml-3 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Compact Filter Tabs + Flagged Toggle + Search */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'pending_review', label: 'Pending Review', count: counts.pending_review },
            { key: 'approved', label: 'Approved', count: counts.approved },
            { key: 'rejected', label: 'Rejected', count: counts.rejected },
            { key: 'all', label: 'All', count: (counts.pending_review || 0) + (counts.approved || 0) + (counts.rejected || 0) },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-magenta-600 text-white border-magenta-400 shadow-sm'
                  : 'bg-navy-800 text-slate-300 border-slate-700/80 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                tab.key === 'pending_review' && tab.count > 0
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-black/30'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => setFlaggedOnly((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
              flaggedOnly
                ? 'bg-rose-600 text-white border-rose-400 shadow-sm'
                : 'bg-navy-800 text-rose-300 border-rose-500/30 hover:bg-rose-500/10'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Auto-Flagged Only</span>
            {counts.flagged_pending > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-black/30">
                {counts.flagged_pending}
              </span>
            )}
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchMessages(1);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search #REQ, #RK, name, text..."
              className="w-full pl-8 pr-3 py-1.5 bg-navy-800 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary">
            Search
          </Button>
          <Button type="button" size="sm" variant="ghost" icon={RefreshCw} onClick={() => fetchMessages(pagination.current_page)}>
            Refresh
          </Button>
          <button
            type="button"
            onClick={() => setShowPurgePanel((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              showPurgePanel
                ? 'bg-rose-600 text-white border-rose-400'
                : 'bg-navy-800 text-slate-300 border-slate-700 hover:border-rose-500/40 hover:text-rose-200'
            }`}
            title="Safely clean up old rejected or closed-proposal messages"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clean Old</span>
            {(counts.purgeable_old_60d || 0) > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-rose-500/30 text-rose-200">
                {counts.purgeable_old_60d}
              </span>
            )}
          </button>
        </form>
      </div>

      {/* Safe Bulk Cleanup Drawer */}
      {showPurgePanel && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Safe Old Messages Cleanup</span>
            </h4>
            <p className="text-[11px] text-slate-300">
              Only deletes <strong>Rejected</strong> messages and messages from <strong>Closed proposals</strong> (declined, cancelled, expired). Active pending/accepted chats are never touched.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <select
              value={purgeDays}
              onChange={(e) => setPurgeDays(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-xl bg-navy-900 border border-slate-700 text-xs text-white font-semibold focus:outline-none focus:border-rose-400"
            >
              <option value={30}>Older than 30 days</option>
              <option value={60}>Older than 60 days</option>
              <option value={90}>Older than 90 days</option>
              <option value={180}>Older than 180 days</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="danger"
              icon={Trash2}
              isLoading={purging}
              onClick={handlePurgeOld}
            >
              Clean Up Now
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setShowPurgePanel(false)}
            >
              Close
            </Button>
          </div>
        </div>
      )}

      {/* Compact Structured Moderation List */}
      <div className="rounded-2xl border border-white/10 bg-navy-900/60 overflow-hidden divide-y divide-white/10">
        {/* Desktop Table-Style Header Bar */}
        <div className="hidden lg:grid lg:grid-cols-[290px_1fr_195px] gap-4 px-4 py-2.5 bg-navy-950/70 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <div>Conversation &amp; Parties (From → To)</div>
          <div>Message &amp; Moderation Flags</div>
          <div className="text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-cyan-400" />
            Loading proposal messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <MessageSquare className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-300">No messages in this queue</p>
            <p className="text-xs text-slate-500">
              {statusFilter === 'pending_review'
                ? 'All caught up! Any flagged or pending Q&A replies will appear here.'
                : 'No messages matched your current filters.'}
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const req = m.rishta_request;
            const sender = m.sender;
            const isProposalSender = req && Number(m.sender_id) === Number(req.sender_id);
            const recipient = req ? (isProposalSender ? req.receiver : req.sender) : null;
            const senderProfile = sender?.profile;
            const recipientProfile = recipient?.profile;
            const isEditing = editingId === m.id;
            const isRejecting = rejectingId === m.id;
            const isExpanded = expandedContextId === m.id;
            const isFlagged = Boolean(m.flag_reason);
            const isPending = m.moderation_status === 'pending_review';

            return (
              <div
                key={m.id}
                className={`p-3.5 sm:px-4 sm:py-3.5 transition-colors ${
                  isPending && isFlagged
                    ? 'bg-rose-500/[0.04] hover:bg-rose-500/[0.07]'
                    : isPending
                    ? 'bg-amber-500/[0.03] hover:bg-amber-500/[0.06]'
                    : 'hover:bg-navy-800/50'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr_195px] gap-3.5 items-start">
                  {/* LEFT COLUMN: Clear FROM → TO Identity + Proposal Chip */}
                  <div className="space-y-2 lg:pr-3 lg:border-r lg:border-white/5">
                    {/* Proposal Code + Status + Time */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-magenta-300 bg-navy-950 px-2 py-0.5 rounded-md border border-magenta-500/25">
                          #{req?.request_code || m.rishta_request_id}
                        </span>
                        {req?.status && (
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${getProposalStatusColor(req.status)}`}>
                            {req.status}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {formatShortTime(m.created_at)}
                      </span>
                    </div>

                    {/* FROM → TO Compact Identity Card */}
                    <div className="rounded-xl bg-navy-950/75 border border-white/5 p-2.5 space-y-2">
                      {/* FROM */}
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wide bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shrink-0">
                          From
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-white truncate">
                              {sender?.name || 'Unknown User'}
                            </span>
                            {senderProfile?.profile_code && (
                              <span className="text-[10px] font-mono text-cyan-300/90">
                                #{senderProfile.profile_code}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5 flex-wrap">
                            <span className={`font-semibold ${isProposalSender ? 'text-purple-300' : 'text-emerald-300'}`}>
                              {isProposalSender ? 'Proposal Sender' : 'Proposal Receiver'}
                            </span>
                            {(senderProfile?.gender || senderProfile?.city) && (
                              <>
                                <span className="text-slate-600">•</span>
                                <span className="inline-flex items-center gap-0.5 truncate">
                                  {senderProfile?.gender ? capitalize(senderProfile.gender) : ''}
                                  {senderProfile?.gender && senderProfile?.city ? ', ' : ''}
                                  {senderProfile?.city ? capitalize(senderProfile.city) : ''}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-white/5" />

                      {/* TO */}
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wide bg-slate-700/80 text-slate-300 border border-slate-600/60 shrink-0 inline-flex items-center gap-0.5">
                          <ArrowRight className="w-2.5 h-2.5" /> To
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-slate-200 truncate">
                              {recipient?.name || 'Recipient'}
                            </span>
                            {recipientProfile?.profile_code && (
                              <span className="text-[10px] font-mono text-slate-400">
                                #{recipientProfile.profile_code}
                              </span>
                            )}
                          </div>
                          {(recipientProfile?.gender || recipientProfile?.city) && (
                            <div className="text-[10px] text-slate-500 mt-0.5 truncate inline-flex items-center gap-1">
                              <MapPin className="w-2.5 h-2.5 shrink-0" />
                              <span>
                                {recipientProfile?.gender ? capitalize(recipientProfile.gender) : ''}
                                {recipientProfile?.gender && recipientProfile?.city ? ', ' : ''}
                                {recipientProfile?.city ? capitalize(recipientProfile.city) : ''}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* CENTER COLUMN: Compact Status Badges + Message Bubble + Inline Edit/Reject */}
                  <div className="min-w-0 space-y-2">
                    {/* Status & Auto-Flagged Inline Row */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {getStatusPill(m.moderation_status)}

                      {isFlagged && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-200 border border-rose-500/40">
                          <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                          <span>Flagged: {m.flag_reason}</span>
                        </span>
                      )}

                      {req?.sender_questions && (
                        <button
                          type="button"
                          onClick={() => setExpandedContextId(isExpanded ? null : m.id)}
                          className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-cyan-300 transition cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide initial question' : 'Proposal question'}</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {/* Optional Expanded Initial Proposal Question */}
                    {isExpanded && req?.sender_questions && (
                      <div className="px-3 py-2 rounded-lg bg-navy-950/60 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block mb-0.5">
                          Initial Proposal Question:
                        </span>
                        {req.sender_questions}
                      </div>
                    )}

                    {/* Message Body OR Inline Edit Box */}
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          maxLength={500}
                          className="w-full p-2.5 rounded-xl bg-navy-950 border border-cyan-500/60 text-xs text-white focus:outline-none leading-relaxed"
                          placeholder="Remove phone number/contact info before approving..."
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            icon={CheckCircle}
                            isLoading={actionId === m.id}
                            onClick={() => handleApprove(m.id, editText)}
                          >
                            Save &amp; Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingId(null);
                              setEditText('');
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`px-3.5 py-2.5 rounded-xl bg-navy-950/90 border border-white/10 border-l-[3px] text-[13px] text-slate-100 whitespace-pre-line leading-relaxed break-words ${
                          isPending && isFlagged
                            ? 'border-l-rose-500'
                            : isPending
                            ? 'border-l-amber-400'
                            : m.moderation_status === 'approved'
                            ? 'border-l-emerald-500'
                            : 'border-l-slate-600'
                        }`}
                      >
                        {m.message}
                      </div>
                    )}

                    {/* Rejection Reason Note */}
                    {m.rejection_reason && (
                      <p className="text-[11px] text-rose-300/90 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2.5 py-1.5">
                        <strong>Rejection note:</strong> {m.rejection_reason}
                      </p>
                    )}

                    {/* Inline Reject Form */}
                    {isRejecting && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Optional reason (default: contact info not allowed)"
                          className="flex-1 px-3 py-1.5 rounded-xl bg-navy-950 border border-rose-500/40 text-xs text-white focus:outline-none focus:border-rose-400"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant="danger"
                            isLoading={actionId === m.id}
                            onClick={() => handleReject(m.id)}
                          >
                            Confirm Reject
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason('');
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* RIGHT COLUMN: Compact Stacked Action Buttons */}
                  <div className="flex flex-wrap lg:flex-col items-stretch justify-end gap-1.5 pt-1 lg:pt-0">
                    {!isEditing && !isRejecting && m.moderation_status !== 'approved' ? (
                      <>
                        <Button
                          size="sm"
                          variant="success"
                          icon={CheckCircle}
                          isLoading={actionId === m.id}
                          onClick={() => handleApprove(m.id)}
                          className="justify-center text-[11px] py-1.5"
                        >
                          Approve &amp; Deliver
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Edit3}
                          onClick={() => {
                            setEditingId(m.id);
                            setEditText(m.message || '');
                            setRejectingId(null);
                          }}
                          className="justify-center text-[11px] py-1.5"
                        >
                          Edit &amp; Approve
                        </Button>
                        {m.moderation_status !== 'rejected' && (
                          <Button
                            size="sm"
                            variant="danger"
                            icon={XCircle}
                            onClick={() => {
                              setRejectingId(m.id);
                              setRejectReason('');
                              setEditingId(null);
                            }}
                            className="justify-center text-[11px] py-1.5"
                          >
                            Reject (Restore Slot)
                          </Button>
                        )}
                      </>
                    ) : (
                      <div className="text-[11px] text-slate-500 lg:text-right space-y-0.5 py-1">
                        {m.reviewer?.name ? (
                          <span className="block text-slate-400 font-medium">
                            By {m.reviewer.name}
                          </span>
                        ) : (
                          <span className="block text-emerald-400/80 font-medium">
                            Auto-Delivered
                          </span>
                        )}
                        {m.reviewed_at && (
                          <span className="block text-[10px] text-slate-500">
                            {formatShortTime(m.reviewed_at)}
                          </span>
                        )}
                      </div>
                    )}

                    {!isEditing && !isRejecting && (
                      <button
                        type="button"
                        disabled={actionId === m.id}
                        onClick={() => handleDelete(m)}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition cursor-pointer"
                        title="Delete message permanently"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {pagination.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <span>
            Page {pagination.current_page} of {pagination.last_page} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={pagination.current_page <= 1}
              onClick={() => fetchMessages(pagination.current_page - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pagination.current_page >= pagination.last_page}
              onClick={() => fetchMessages(pagination.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
