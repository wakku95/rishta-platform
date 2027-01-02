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
        <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={Colors.text.primary} />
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
            <Ionicons name="refresh" size={18} color={Colors.brand.purple} />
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
              <Ionicons name="camera-outline" size={14} color="#0B5F73" />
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
    backgroundColor: '#FBF8FC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surface.border,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surface.header,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surface.header,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  headerSub: {
    fontSize: 11.5,
    color: Colors.text.secondary,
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
    backgroundColor: '#EFF9FA',
    borderBottomColor: '#CBEAF0',
  },
  quotaBannerLow: {
    backgroundColor: '#FFF7DF',
    borderBottomColor: '#F3DC94',
  },
  quotaBannerEmpty: {
    backgroundColor: '#FFF1F2',
    borderBottomColor: '#FECDD3',
  },
  quotaTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: Colors.text.primary,
  },
  quotaUrdu: {
    fontSize: 11.5,
    color: Colors.text.body,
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
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#CBEAF0',
  },
  photoShortcutText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0B5F73',
  },
  scrollBody: {
    padding: 14,
    paddingBottom: 24,
  },
  initialQuestionCard: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.surface.borderStrong,
    borderLeftWidth: 3.5,
    borderLeftColor: Colors.brand.purple,
    borderRadius: 14,
    padding: 13,
    marginBottom: 14,
  },
  initialLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.brand.purple,
    marginBottom: 5,
    letterSpacing: 0.4,
  },
  initialIntro: {
    fontSize: 13,
    color: Colors.text.body,
    fontWeight: '500',
    marginBottom: 5,
    lineHeight: 19,
  },
  initialQuestion: {
    fontSize: 14,
    color: Colors.text.primary,
    fontWeight: '700',
    lineHeight: 21,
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
    backgroundColor: '#F5EFFA',
    borderColor: '#D9C6E8',
  },
  bubbleOther: {
    backgroundColor: Colors.white,
    borderColor: Colors.surface.border,
  },
  bubblePending: {
    backgroundColor: '#FFF7DF',
    borderColor: '#F3DC94',
  },
  bubbleRejected: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  bubbleText: {
    fontSize: 14.5,
    fontWeight: '500',
    color: Colors.text.primary,
    lineHeight: 21,
  },
  bubbleStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: Colors.surface.aboutBorder,
  },
  bubblePendingText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.surface.aboutLabel,
  },
  bubbleRejectedText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.rose[700],
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: Colors.rose[200],
  },
  bubbleMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginTop: 3,
    marginHorizontal: 4,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFF7DF',
    borderWidth: 1,
    borderColor: '#F3DC94',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 12,
    color: '#7A5600',
    fontWeight: '600',
    lineHeight: 17,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  errorBoxText: {
    flex: 1,
    fontSize: 12,
    color: '#BE123C',
    fontWeight: '600',
    lineHeight: 17,
  },
  composerWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.surface.border,
    backgroundColor: Colors.surface.card,
  },
  privacyHint: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginBottom: 8,
    lineHeight: 15,
  },
  quickReplyChip: {
    backgroundColor: Colors.surface.header,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  quickReplyChipText: {
    fontSize: 11,
    color: Colors.brand.purple,
    fontWeight: '700',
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
    backgroundColor: Colors.surface.canvas,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text.primary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.brand.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#DFD8E8',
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
    backgroundColor: Colors.surface.aboutBg,
    borderWidth: 1,
    borderColor: Colors.surface.aboutBorder,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  blockedText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text.primary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
});
