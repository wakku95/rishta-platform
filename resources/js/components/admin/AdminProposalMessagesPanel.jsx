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
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import Button from '../ui/Button';

export default function AdminProposalMessagesPanel({ onCountsChange }) {
  const [messages, setMessages] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('pending_review');
  const [search, setSearch] = useState('');
  const [moderationMode, setModerationMode] = useState('smart_filter');
  const [counts, setCounts] = useState({ pending_review: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(false);
  const [savingMode, setSavingMode] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Inline Edit & Approve state
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  // Reject state
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchMessages = async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getProposalMessages({
        page,
        status: statusFilter,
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
  }, [statusFilter]);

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

  return (
    <div className="space-y-4">
      {/* Moderation Mode Toggle Card */}
      <div className="p-4 rounded-2xl bg-navy-800/90 border border-cyan-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Proposal Q&amp;A Message Moderation Mode</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            <strong>Smart Filter (Default):</strong> Clean messages deliver instantly; any message with phone digits (<code>03xx</code>, 5+ digits), spelled numbers (<code>zero three</code>, <code>sifar teen</code>), emails, or social handles (WhatsApp/Insta) is automatically held here for your review.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleToggleMode('smart_filter')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              moderationMode === 'smart_filter'
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-md shadow-emerald-600/20'
                : 'bg-navy-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            🛡️ Smart Filter (Flagged Only)
          </button>
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleToggleMode('review_all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              moderationMode === 'review_all'
                ? 'bg-amber-600 text-white border-amber-400 shadow-md shadow-amber-600/20'
                : 'bg-navy-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            🔒 Review ALL Messages
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border ${
            feedback.type === 'error'
              ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
              : feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Status Filter Pills + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'pending_review', label: 'Pending Review', count: counts.pending_review, color: 'amber' },
            { key: 'approved', label: 'Approved / Delivered', count: counts.approved, color: 'emerald' },
            { key: 'rejected', label: 'Rejected', count: counts.rejected, color: 'rose' },
            { key: 'all', label: 'All Messages', count: counts.pending_review + counts.approved + counts.rejected, color: 'slate' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-magenta-600 text-white border-magenta-400'
                  : 'bg-navy-800 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/30 font-mono">{tab.count}</span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchMessages(1);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search message, REQ code, user..."
              className="pl-8 pr-3 py-1.5 bg-navy-800 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary">
            Search
          </Button>
          <Button type="button" size="sm" variant="ghost" icon={RefreshCw} onClick={() => fetchMessages(pagination.current_page)}>
            Refresh
          </Button>
        </form>
      </div>

      {/* Messages List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading proposal messages...</div>
        ) : messages.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-navy-800/50 border border-white/10 space-y-1">
            <MessageSquare className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-300">No messages in this queue</p>
            <p className="text-xs text-slate-500">Flagged or pending Q&amp;A messages will appear here.</p>
          </div>
        ) : (
          messages.map((m) => {
            const req = m.rishta_request;
            const sender = m.sender;
            const isEditing = editingId === m.id;
            const isRejecting = rejectingId === m.id;

            return (
              <div
                key={m.id}
                className="p-4 rounded-2xl bg-navy-800/90 border border-slate-750 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-magenta-300 bg-navy-950 px-2 py-0.5 rounded border border-slate-700">
                      #{req?.request_code || m.rishta_request_id}
                    </span>
                    <span className="text-white font-semibold">
                      From: {sender?.name || 'User'}
                      {sender?.profile?.profile_code ? ` (#${sender.profile.profile_code})` : ''}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-400">
                      {m.created_at ? new Date(m.created_at).toLocaleString() : ''}
                    </span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      m.moderation_status === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : m.moderation_status === 'rejected'
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {m.moderation_status}
                  </span>
                </div>

                {m.flag_reason && (
                  <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>
                      <strong>Auto-Flagged:</strong> {m.flag_reason}
                    </span>
                  </div>
                )}

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      maxLength={500}
                      className="w-full p-2.5 rounded-xl bg-navy-950 border border-cyan-500/50 text-xs text-white focus:outline-none"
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
                  <div className="p-3 rounded-xl bg-navy-950/80 border border-slate-800 text-xs text-slate-100 whitespace-pre-line leading-relaxed">
                    {m.message}
                  </div>
                )}

                {m.rejection_reason && (
                  <p className="text-[11px] text-rose-300 italic">
                    <strong>Rejection note:</strong> {m.rejection_reason}
                  </p>
                )}

                {isRejecting && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Optional rejection reason (e.g. Phone numbers not allowed before unlock)"
                      className="flex-1 px-3 py-1.5 rounded-xl bg-navy-950 border border-rose-500/40 text-xs text-white"
                    />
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
                )}

                {!isEditing && !isRejecting && m.moderation_status !== 'approved' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="success"
                      icon={CheckCircle}
                      isLoading={actionId === m.id}
                      onClick={() => handleApprove(m.id)}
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
                      }}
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
                        }}
                      >
                        Reject (Restore Slot)
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {pagination.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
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
