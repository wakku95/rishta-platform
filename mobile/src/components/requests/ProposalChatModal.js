import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { requestsApi } from '../../api/requests';
import Button from '../common/Button';

const RECEIVER_QUICK_REPLIES = [
  'Walikum Assalam, could you share more about your family?',
  'We are interested — let us discuss with family first.',
  'What are your thoughts on job/residence after marriage?',
];

export default function ProposalChatModal({
  visible,
  onClose,
  proposal,
  onMessagesUpdated,
  onAcceptProposal,
  onPhotoAction,
}) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState(null);
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');

  const modalTopPadding = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 16
  );
  const modalBottomPadding = Math.max(insets.bottom + 14, 20);

  const loadMessages = async () => {
    const code = proposal?.request_code || proposal?.id;
    if (!code) return;
    setLoading(true);
    setError('');
    try {
      const res = await requestsApi.getProposalMessages(code);
      const data = res?.data || {};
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
    if (visible && proposal) {
      setInputText('');
      setInfoNotice('');
      loadMessages();
    }
  }, [visible, proposal?.request_code]);

  useEffect(() => {
    if (visible && !loading) {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 120);
    }
  }, [messages.length, loading, visible]);

  const handleSend = async () => {
    const trimmed = inputText.trim();
    const code = proposal?.request_code || proposal?.id;
    if (trimmed.length < 2 || sending || !code) return;

    setSending(true);
    setError('');
    setInfoNotice('');
    try {
      const res = await requestsApi.sendProposalMessage(code, trimmed);
      const payload = res?.data || {};
      if (payload.message_item) {
        setMessages((prev) => [...prev, payload.message_item]);
      }
      if (payload.chat_summary) {
        setSummary(payload.chat_summary);
      }
      setInputText('');
      if (payload.pending_review) {
        setInfoNotice(
          res?.message ||
            'Your message was held for quick Admin review (contact numbers/social handles cannot be shared before Contact Unlock).'
        );
      }
      if (onMessagesUpdated) onMessagesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!proposal) return null;

  const candidate = proposal.candidate_profile;
  const myRemaining = summary?.my_remaining ?? proposal.chat_summary?.my_remaining ?? 5;
  const otherRemaining = summary?.other_remaining ?? proposal.chat_summary?.other_remaining ?? 5;
  const maxPerSide = summary?.max_per_side ?? 5;
  const canSendNow = summary ? summary.can_send_now : false;
  const canExchangePhotos = Boolean(summary?.can_exchange_photos ?? proposal.can_exchange_photos);
  const blockedReason = summary?.blocked_reason;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { paddingTop: modalTopPadding }]}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.navy[950]} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={Colors.white} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Proposal Q&amp;A #{proposal.request_code || proposal.id}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {candidate?.profile_code ? `#${candidate.profile_code} • ` : ''}
              Status: {String(proposal.status || 'pending').toUpperCase()}
            </Text>
          </View>
          <TouchableOpacity onPress={loadMessages} style={styles.refreshBtn} disabled={loading}>
            <Ionicons name="refresh" size={18} color={Colors.cyan[400]} />
          </TouchableOpacity>
        </View>

        {/* BOLD REMAINING MESSAGES COUNTER BANNER (Visible on Both Sides) */}
        <View
          style={[
            styles.quotaBanner,
            myRemaining === 0
              ? styles.quotaBannerEmpty
              : myRemaining <= 2
              ? styles.quotaBannerLow
              : styles.quotaBannerNormal,
          ]}
        >
          <Ionicons
            name="chatbubbles"
            size={20}
            color={
              myRemaining === 0
                ? Colors.rose[400]
                : myRemaining <= 2
                ? Colors.gold[400]
                : Colors.cyan[400]
            }
          />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.quotaTitle}>
              {myRemaining > 0
                ? `${myRemaining} of ${maxPerSide} messages left for you`
                : `0 of ${maxPerSide} messages left for you`}
            </Text>
            <Text style={styles.quotaUrdu}>
              اس پروفائل پر آپ کے {myRemaining} پیغامات باقی ہیں • دوسرے فریق کے {otherRemaining}/{maxPerSide} باقی ہیں
            </Text>
          </View>
          {canExchangePhotos && onPhotoAction && (
            <TouchableOpacity
              onPress={() => onPhotoAction(proposal)}
              style={styles.photoShortcutPill}
              activeOpacity={0.78}
            >
              <Ionicons name="camera-outline" size={14} color={Colors.cyan[200]} />
              <Text style={styles.photoShortcutText}>Photo</Text>
            </TouchableOpacity>
          )}
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollBody}
            keyboardShouldPersistTaps="handled"
          >
            {/* Initial Proposal Question Pin */}
            {(proposal.sender_intro || proposal.sender_questions) && (
              <View style={styles.initialQuestionCard}>
                <Text style={styles.initialLabel}>INITIAL PROPOSAL QUESTION / ابتدائی سوال</Text>
                {proposal.sender_intro ? (
                  <Text style={styles.initialIntro}>Intro: {proposal.sender_intro}</Text>
                ) : null}
                {proposal.sender_questions ? (
                  <Text style={styles.initialQuestion}>&ldquo;{proposal.sender_questions}&rdquo;</Text>
                ) : null}
              </View>
            )}

            {loading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={Colors.cyan[400]} />
                <Text style={styles.loadingText}>Loading Q&amp;A thread...</Text>
              </View>
            ) : messages.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="chatbubble-ellipses-outline" size={34} color={Colors.slate[600]} />
                <Text style={styles.emptyTitle}>No Q&amp;A messages yet</Text>
                <Text style={styles.emptyDesc}>
                  {!proposal.is_sender
                    ? 'Reply safely to the proposal question without accepting yet. Proposal remains Pending until you decide.'
                    : 'Once the candidate replies to your initial question, you can exchange up to 5 Q&A messages here.'}
                </Text>
              </View>
            ) : (
              messages.map((msg) => {
                const isPending = msg.moderation_status === 'pending_review';
                const isRejected = msg.moderation_status === 'rejected';
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubbleWrap,
                      msg.is_mine ? styles.bubbleWrapMine : styles.bubbleWrapOther,
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isRejected
                          ? styles.bubbleRejected
                          : isPending
                          ? styles.bubblePending
                          : msg.is_mine
                          ? styles.bubbleMine
                          : styles.bubbleOther,
                      ]}
                    >
                      <Text style={styles.bubbleText}>{msg.message}</Text>
                      {isPending && (
                        <View style={styles.bubbleStatusRow}>
                          <Ionicons name="time-outline" size={12} color={Colors.gold[400]} />
                          <Text style={styles.bubblePendingText}>Under Admin Review</Text>
                        </View>
                      )}
                      {isRejected && (
                        <Text style={styles.bubbleRejectedText}>
                          Not delivered: {msg.rejection_reason || 'Contact details not allowed.'} (Slot restored)
                        </Text>
                      )}
                    </View>
                    <Text style={styles.bubbleMeta}>
                      {msg.is_mine ? 'You' : `#${candidate?.profile_code || 'Candidate'}`}
                    </Text>
                  </View>
                );
              })
            )}

            {!!infoNotice && (
              <View style={styles.infoBox}>
                <Ionicons name="time-outline" size={16} color={Colors.gold[400]} />
                <Text style={styles.infoBoxText}>{infoNotice}</Text>
              </View>
            )}

            {!!error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.rose[400]} />
                <Text style={styles.errorBoxText}>{error}</Text>
              </View>
            )}
          </ScrollView>

          {/* Bottom Composer or Blocked Notice */}
          <View style={[styles.composerWrap, { paddingBottom: modalBottomPadding }]}>
            {canSendNow ? (
              <>
                {!proposal.is_sender && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, paddingBottom: 8 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    {RECEIVER_QUICK_REPLIES.map((qr) => (
                      <TouchableOpacity
                        key={qr}
                        onPress={() => setInputText(qr)}
                        style={styles.quickReplyChip}
                        activeOpacity={0.75}
                      >
                        <Text style={styles.quickReplyChipText}>💬 {qr}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
                <Text style={styles.privacyHint}>
                  🔒 No phone numbers, emails, or social handles before Contact Unlock.
                </Text>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.input}
                    value={inputText}
                    onChangeText={setInputText}
                    placeholder="Write your reply or question..."
                    placeholderTextColor={Colors.slate[500]}
                    multiline
                    maxLength={500}
                  />
                  <TouchableOpacity
                    style={[
                      styles.sendBtn,
                      (inputText.trim().length < 2 || sending) && styles.sendBtnDisabled,
                    ]}
                    onPress={handleSend}
                    disabled={inputText.trim().length < 2 || sending}
                  >
                    {sending ? (
                      <ActivityIndicator size="small" color={Colors.white} />
                    ) : (
                      <Ionicons name="send" size={18} color={Colors.white} />
                    )}
                  </TouchableOpacity>
                </View>
                <View style={styles.composerFooter}>
                  <Text style={styles.charCount}>{inputText.length}/500</Text>
                  {!proposal.is_sender && proposal.status === 'pending' && onAcceptProposal && (
                    <TouchableOpacity
                      onPress={() => {
                        onClose();
                        onAcceptProposal(proposal);
                      }}
                    >
                      <Text style={styles.acceptLink}>✓ Satisfied? Accept Proposal</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            ) : (
              <View style={styles.blockedBox}>
                <Ionicons name="lock-closed-outline" size={16} color={Colors.gold[400]} />
                <Text style={styles.blockedText}>
                  {blockedReason === 'waiting_for_receiver_reply'
                    ? 'Your proposal & question are sent! Follow-up messages unlock as soon as the candidate replies (anti-spam).'
                    : blockedReason === 'proposal_pending_review'
                    ? 'Waiting for Admin to approve and deliver the initial proposal.'
                    : blockedReason === 'limit_reached'
                    ? `All ${maxPerSide} Q&A messages used. Accept the proposal & unlock contact to talk directly.`
                    : 'Messaging is closed for this proposal.'}
                </Text>
                {blockedReason === 'limit_reached' &&
                  !proposal.is_sender &&
                  proposal.status === 'pending' &&
                  onAcceptProposal && (
                    <Button
                      title="Accept Proposal"
                      variant="primary"
                      size="sm"
                      onPress={() => {
                        onClose();
                        onAcceptProposal(proposal);
                      }}
                      style={{ marginTop: 10 }}
                    />
                  )}
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navy[950],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.navy[850],
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.navy[850],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.white,
  },
  headerSub: {
    fontSize: 11,
    color: Colors.slate[400],
    marginTop: 1,
  },
  quotaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  quotaBannerNormal: {
    backgroundColor: 'rgba(6, 182, 212, 0.14)',
    borderBottomColor: 'rgba(6, 182, 212, 0.35)',
  },
  quotaBannerLow: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderBottomColor: 'rgba(245, 158, 11, 0.35)',
  },
  quotaBannerEmpty: {
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderBottomColor: 'rgba(244, 63, 94, 0.35)',
  },
  quotaTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: Colors.white,
  },
  quotaUrdu: {
    fontSize: 11,
    color: Colors.slate[300],
    marginTop: 2,
  },
  photoShortcutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.45)',
  },
  photoShortcutText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.cyan[200],
  },
  scrollBody: {
    padding: 14,
    paddingBottom: 24,
  },
  initialQuestionCard: {
    backgroundColor: Colors.navy[900],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  initialLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.magenta[400],
    marginBottom: 4,
  },
  initialIntro: {
    fontSize: 12,
    color: Colors.slate[300],
    marginBottom: 4,
    lineHeight: 17,
  },
  initialQuestion: {
    fontSize: 12.5,
    color: Colors.cyan[200],
    fontStyle: 'italic',
    lineHeight: 18,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 12,
    color: Colors.slate[400],
    marginTop: 10,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 18,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.slate[200],
    marginTop: 8,
  },
  emptyDesc: {
    fontSize: 12,
    color: Colors.slate[400],
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  bubbleWrap: {
    marginBottom: 10,
    maxWidth: '86%',
  },
  bubbleWrapMine: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubbleWrapOther: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1,
  },
  bubbleMine: {
    backgroundColor: 'rgba(225, 29, 116, 0.22)',
    borderColor: 'rgba(225, 29, 116, 0.45)',
  },
  bubbleOther: {
    backgroundColor: Colors.navy[850],
    borderColor: Colors.navy[750],
  },
  bubblePending: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  bubbleRejected: {
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderColor: 'rgba(244, 63, 94, 0.4)',
  },
  bubbleText: {
    fontSize: 13,
    color: Colors.white,
    lineHeight: 19,
  },
  bubbleStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245, 158, 11, 0.25)',
  },
  bubblePendingText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.gold[400],
  },
  bubbleRejectedText: {
    fontSize: 10.5,
    color: Colors.rose[300],
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(244, 63, 94, 0.25)',
  },
  bubbleMeta: {
    fontSize: 10,
    color: Colors.slate[500],
    marginTop: 3,
    marginHorizontal: 4,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 11.5,
    color: Colors.amber[200],
    lineHeight: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  errorBoxText: {
    flex: 1,
    fontSize: 11.5,
    color: Colors.rose[300],
    lineHeight: 16,
  },
  composerWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.navy[800],
    backgroundColor: Colors.navy[900],
  },
  privacyHint: {
    fontSize: 10,
    color: Colors.slate[400],
    marginBottom: 8,
    lineHeight: 14,
  },
  quickReplyChip: {
    backgroundColor: Colors.navy[850],
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  quickReplyChipText: {
    fontSize: 10.5,
    color: Colors.cyan[200],
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.white,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.magenta[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: Colors.navy[750],
  },
  composerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  charCount: {
    fontSize: 10,
    color: Colors.slate[500],
  },
  acceptLink: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.emerald[400],
  },
  blockedBox: {
    backgroundColor: Colors.navy[850],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  blockedText: {
    fontSize: 12,
    color: Colors.slate[300],
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 17,
  },
});
