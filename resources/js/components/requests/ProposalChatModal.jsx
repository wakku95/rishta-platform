import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Send,
  Clock,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  CheckCircle,
  Lock,
  Camera,
} from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import LoadingState from '../ui/LoadingState';
import { getProposalMessages, sendProposalMessage } from '../../api/requests';

const RECEIVER_QUICK_REPLIES = [
  'Walikum Assalam, thank you for reaching out. Could you share more about your family?',
  'We are interested — let us discuss with family and get back to you.',
  'Please share your thoughts on job/residence after marriage.',
];

export default function ProposalChatModal({
  isOpen,
  onClose,
  request,
  onMessagesUpdated,
  onAcceptProposal,
  onOpenPhotoExchange,
}) {
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState(null);
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const endRef = useRef(null);

  const loadMessages = async () => {
    if (!request?.request_code) return;
    setLoading(true);
    setError('');
    try {
      const res = await getProposalMessages(request.request_code);
      const data = res.data || {};
      setMessages(data.messages || []);
      setSummary(data.chat_summary || null);
      if (onMessagesUpdated) onMessagesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load messages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && request?.request_code) {
      setInputText('');
      setInfoNotice('');
      loadMessages();
    }
  }, [isOpen, request?.request_code]);

  useEffect(() => {
    if (isOpen && !loading) {
      setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [messages.length, loading, isOpen]);

  const handleSend = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const trimmed = inputText.trim();
    if (trimmed.length < 2 || sending) return;

    setSending(true);
    setError('');
    setInfoNotice('');
    try {
      const res = await sendProposalMessage(request.request_code, trimmed);
      const payload = res.data || {};
      if (payload.message_item) {
        setMessages((prev) => [...prev, payload.message_item]);
      }
      if (payload.chat_summary) {
        setSummary(payload.chat_summary);
      }
      setInputText('');
      if (payload.pending_review) {
        setInfoNotice(
          res.message ||
            'Your message is under quick Admin review before delivery (contact info / social handles cannot be shared before Contact Unlock).'
        );
      }
      if (onMessagesUpdated) onMessagesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!isOpen || !request) return null;

  const candidate = request.candidate_profile;
  const myRemaining = summary?.my_remaining ?? request.chat_summary?.my_remaining ?? 5;
  const otherRemaining = summary?.other_remaining ?? request.chat_summary?.other_remaining ?? 5;
  const maxPerSide = summary?.max_per_side ?? 5;
  const canSendNow = summary ? summary.can_send_now : false;
  const canExchangePhotos = Boolean(summary?.can_exchange_photos ?? request.can_exchange_photos);
  const blockedReason = summary?.blocked_reason;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Proposal Q&A Chat — #${request.request_code}`}
      subtitle={
        candidate
          ? `Candidate #${candidate.profile_code} (${candidate.age} yrs • ${candidate.city}) — Proposal stays ${request.status?.toUpperCase()} while you talk`
          : `Proposal #${request.request_code}`
      }
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* BOLD REMAINING MESSAGES COUNTER BANNER (Visible Clearly on Both Sides) */}
        <div
          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            myRemaining === 0
              ? 'bg-rose-500/15 border-rose-500/40'
              : myRemaining <= 2
              ? 'bg-amber-500/15 border-amber-500/40'
              : 'bg-cyan-500/15 border-cyan-500/40'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <MessageSquare
              className={`w-5 h-5 shrink-0 ${
                myRemaining === 0
                  ? 'text-rose-400'
                  : myRemaining <= 2
                  ? 'text-amber-400'
                  : 'text-cyan-400'
              }`}
            />
            <div>
              <div className="text-[15px] font-bold text-[#29243A]">
                {myRemaining > 0
                  ? `${myRemaining} of ${maxPerSide} messages left for you on this profile`
                  : `0 of ${maxPerSide} messages left for you`}
              </div>
              <div className="text-[13px] text-[#514B5D] font-urdu mt-0.5" dir="rtl">
                اس پروفائل پر آپ کے پاس مزید {myRemaining} پیغامات باقی ہیں (دوسرے فریق کے پاس {otherRemaining} باقی ہیں)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-[#DFD5EB] text-[#514B5D]">
              Other side: <strong className="text-[#29243A]">{otherRemaining}/{maxPerSide}</strong> left
            </span>
            {canExchangePhotos && onOpenPhotoExchange && (
              <button
                type="button"
                onClick={() => onOpenPhotoExchange(request)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EFF9FA] hover:bg-[#DCF3F7] border border-[#A5E0EA] text-xs font-semibold text-[#0B5F73] transition cursor-pointer"
                title="Private Photo Exchange"
              >
                <Camera className="w-3.5 h-3.5 text-[#0B5F73]" />
                <span>Photo</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadMessages}
              disabled={loading}
              className="p-2 rounded-lg bg-white border border-[#DFD5EB] text-[#51475D] hover:text-[#29243A] hover:bg-[#F7F3FA] transition cursor-pointer"
              title="Refresh messages"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Initial Proposal Question Context */}
        {(request.sender_questions || request.sender_intro) && (
          <div className="p-3.5 rounded-xl bg-[#FAF8FC] border border-[#DFD5EB] space-y-2 text-[14px]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6941A5] block">
              Initial Proposal Question / ابتدائی سوال
            </span>
            {request.sender_intro && (
              <p className="text-[#29243A] leading-relaxed font-[450]">
                <strong className="text-[#51475D] font-semibold">Intro:</strong> {request.sender_intro}
              </p>
            )}
            {request.sender_questions && (
              <p className="text-[#29243A] leading-relaxed font-[450]">
                <strong className="text-[#0B5F73] font-semibold">Question:</strong> &ldquo;{request.sender_questions}&rdquo;
              </p>
            )}
          </div>
        )}

        {/* Messages Thread */}
        <div className="bg-[#F7F3FA] border border-[#E2D6EE] rounded-2xl p-4 max-h-[340px] overflow-y-auto space-y-3.5">
          {loading ? (
            <div className="py-6">
              <LoadingState text="Loading messages..." />
            </div>
          ) : messages.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-[#6941A5] mx-auto" />
              <p className="text-[14.5px] font-semibold text-[#29243A]">
                No Q&amp;A replies yet / ابھی کوئی پیغام نہیں
              </p>
              <p className="text-[13.5px] text-[#514B5D] max-w-md mx-auto leading-relaxed">
                {!request.is_sender
                  ? 'You can reply to the proposal question safely without accepting yet. Proposal remains Pending until you decide.'
                  : 'Once the candidate replies to your initial question, you can exchange up to 5 Q&A messages here.'}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isPending = msg.moderation_status === 'pending_review';
              const isRejected = msg.moderation_status === 'rejected';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.is_mine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-4 py-3 text-[14.5px] leading-relaxed border shadow-2xs ${
                      isRejected
                        ? 'bg-rose-50 border-rose-200 text-rose-950'
                        : isPending
                        ? 'bg-[#FEF9E7] border-[#F0D170] text-[#29243A]'
                        : msg.is_mine
                        ? 'bg-[#E9DFF2] border-[#CDBCE3] text-[#29243A]'
                        : 'bg-white border-[#DFD5EB] text-[#29243A]'
                    }`}
                  >
                    <p className="whitespace-pre-line font-[450]">{msg.message}</p>

                    {isPending && (
                      <div className="mt-2 pt-1.5 border-t border-[#E6C766] flex items-center gap-1.5 text-xs font-semibold text-[#785100]">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Under Admin Review (not delivered yet)</span>
                      </div>
                    )}

                    {isRejected && (
                      <div className="mt-2 pt-1.5 border-t border-rose-200 text-xs text-rose-800">
                        <strong>Not delivered:</strong> {msg.rejection_reason || 'Contact details are not allowed before unlock.'}{' '}
                        <span className="text-emerald-700 font-semibold">(Slot restored)</span>
                      </div>
                    )}
                  </div>
                  <span className="text-xs font-medium text-[#625B6E] mt-1 px-1">
                    {msg.is_mine ? 'You' : `Candidate #${candidate?.profile_code || ''}`} •{' '}
                    {msg.created_at ? new Date(msg.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : ''}
                  </span>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Notices / Errors */}
        {infoNotice && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[13.5px] font-medium text-amber-900 flex items-start gap-2">
            <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{infoNotice}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-[13.5px] font-medium text-rose-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer OR Blocked State */}
        {canSendNow ? (
          <form onSubmit={handleSend} className="space-y-2.5">
            {/* 1-Tap Quick Replies for Receiver */}
            {!request.is_sender && (
              <div className="flex flex-wrap gap-1.5 pb-0.5">
                {RECEIVER_QUICK_REPLIES.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => setInputText(qr)}
                    className="text-[13px] font-medium px-3 py-1.5 rounded-full bg-white hover:bg-[#E9DFF2] border border-[#DBD1E8] hover:border-[#B89CE0] text-[#30283D] transition cursor-pointer text-left"
                  >
                    💬 {qr}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#514B5D] px-1">
              <ShieldCheck className="w-4 h-4 text-[#6941A5] shrink-0" />
              <span>
                🔒 No phone numbers, emails, or social handles before Contact Unlock.
              </span>
            </div>
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                maxLength={500}
                placeholder="Write a respectful reply or question... / باوقار جواب یا سوال لکھیں"
                className="flex-1 bg-white border border-[#D6CEE2] rounded-xl px-3.5 py-2.5 text-[14.5px] text-[#29243A] placeholder:text-[#898294] focus:outline-none focus:border-[#E5B229] resize-none"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                icon={Send}
                isLoading={sending}
                disabled={inputText.trim().length < 2 || sending}
                className="h-[46px] px-4 shrink-0"
              >
                Send
              </Button>
            </div>
            <div className="flex items-center justify-between text-xs font-medium text-[#625B6E] px-1">
              <span>{inputText.length}/500 characters</span>
              {!request.is_sender && request.status === 'pending' && onAcceptProposal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAcceptProposal(request);
                  }}
                  className="text-emerald-700 hover:text-emerald-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Satisfied? Accept Proposal</span>
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="p-3.5 rounded-xl bg-[#FAF8FC] border border-[#DFD5EB] text-[13.5px] text-[#514B5D] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                {blockedReason === 'waiting_for_receiver_reply'
                  ? 'Your initial proposal & question have been sent! You can send follow-up messages here as soon as the candidate replies (anti-spam protection).'
                  : blockedReason === 'proposal_pending_review'
                  ? 'Your initial proposal is awaiting Admin review. Messaging unlocks as soon as it is delivered.'
                  : blockedReason === 'limit_reached'
                  ? `You have used all ${maxPerSide} Q&A messages on this profile. Accept the proposal & unlock contact to speak directly with family.`
                  : 'Messaging is closed for this proposal.'}
              </span>
            </div>
            {blockedReason === 'limit_reached' && !request.is_sender && request.status === 'pending' && onAcceptProposal && (
              <Button
                size="sm"
                variant="success"
                icon={CheckCircle}
                onClick={() => {
                  onClose();
                  onAcceptProposal(request);
                }}
                className="shrink-0 font-bold"
              >
                Accept Proposal
              </Button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
