import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';
import { safetyApi } from '../../api/safety';

const CATEGORIES = [
  {
    id: 'csae_child_safety',
    label: 'Child Safety & Underage Concern',
    urdu: 'چائلڈ سیفٹی / کم عمری کی شکایت (18+ پالیسی)',
    icon: 'shield-alert-outline',
    color: Colors.rose[400],
    isHighPriority: true,
  },
  {
    id: 'fake_profile',
    label: 'Fake / Impersonated Profile',
    urdu: 'جعلی یا مشکوک پروفائل',
    icon: 'person-remove-outline',
    color: Colors.amber[400],
  },
  {
    id: 'inappropriate_content',
    label: 'Inappropriate or Obscene Content',
    urdu: 'غیر مناسب یا نازیبا مواد',
    icon: 'warning-outline',
    color: Colors.magenta[400],
  },
  {
    id: 'harassment',
    label: 'Harassment or Unwanted Conduct',
    urdu: 'ہراساں کرنا یا غیر اخلاقی رویہ',
    icon: 'hand-left-outline',
    color: Colors.cyan[400],
  },
  {
    id: 'general_feedback',
    label: 'App Safety Feedback & Suggestion',
    urdu: 'ایپ سیفٹی تجاویز اور عمومی فیڈ بیک',
    icon: 'chatbubble-ellipses-outline',
    color: Colors.emerald[400],
  },
];

export default function SafetyReportModal({
  visible,
  onClose,
  reportedProfileCode = null,
}) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [category, setCategory] = useState(
    reportedProfileCode ? 'fake_profile' : 'csae_child_safety'
  );
  const [details, setDetails] = useState('');
  const [contact, setContact] = useState(user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const resetForm = () => {
    setCategory(reportedProfileCode ? 'fake_profile' : 'csae_child_safety');
    setDetails('');
    setSubmitting(false);
    setSubmitted(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!details.trim() || details.trim().length < 5) {
      Alert.alert(
        'Details Required / تفصیل درکار ہے',
        'Please describe your concern or feedback in a few words so our safety team can investigate properly.\n\nبراہ کرم شکایت یا فیڈ بیک کی مختصر تفصیل درج کریں۔'
      );
      return;
    }

    setSubmitting(true);
    try {
      await safetyApi.submitReport({
        category,
        details: details.trim(),
        reported_profile_code: reportedProfileCode || null,
        reporter_contact: contact.trim() || (user?.email ?? null),
      });
      setSubmitted(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit report. Please check your connection and try again.';
      Alert.alert('Notice', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const modalTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 16);
  const modalBottomPadding = Math.max(insets.bottom, 16);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={[styles.modalOverlay, { paddingTop: modalTopPadding }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardContainer}
        >
          <View style={[styles.modalSheet, { paddingBottom: modalBottomPadding }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.headerTitleRow}>
                <View style={styles.headerIconCircle}>
                  <Ionicons name="shield-checkmark" size={20} color={Colors.magenta[400]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>In-App Feedback & Safety</Text>
                  <Text style={styles.modalSubtitle}>
                    {reportedProfileCode
                      ? `Reporting Candidate #${reportedProfileCode}`
                      : 'Child Safety & Direct Platform Feedback'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close" size={22} color={Colors.slate[400]} />
              </TouchableOpacity>
            </View>

            {submitted ? (
              /* Success Confirmation View (Stays inside the app) */
              <View style={styles.successContainer}>
                <View style={styles.successIconCircle}>
                  <Ionicons name="checkmark-circle" size={56} color={Colors.emerald[400]} />
                </View>
                <Text style={styles.successTitle}>Report Submitted Successfully</Text>
                <Text style={styles.successSubtitleUrdu} dir="rtl">
                  آپ کی رپورٹ بحفاظت درج کر لی گئی ہے
                </Text>
                <Text style={styles.successMessage}>
                  Thank you for keeping our matrimonial community secure. Our dedicated Child Safety and Moderation Compliance Team reviews all reported concerns within 24 hours.
                </Text>
                <View style={styles.successBadge}>
                  <Ionicons name="lock-closed" size={14} color={Colors.cyan[400]} />
                  <Text style={styles.successBadgeText}>24/7 Human Moderation & CSAE Protection</Text>
                </View>
                <TouchableOpacity onPress={handleClose} style={styles.doneButton}>
                  <Text style={styles.doneButtonText}>Done / بند کریں</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Report Form */
              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Child Safety Standards Policy Badge */}
                <View style={styles.policyNoticeBox}>
                  <Ionicons name="shield-alert" size={16} color={Colors.rose[400]} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.policyNoticeTitle}>Zero Tolerance for CSAE / CSAM</Text>
                    <Text style={styles.policyNoticeText}>
                      RaabtaNow strictly prohibits underage users (&lt;18) and any Child Sexual Abuse and Exploitation (CSAE). All reports are investigated immediately without leaving the app.
                    </Text>
                  </View>
                </View>

                {/* Category Selection */}
                <Text style={styles.fieldLabel}>Select Category / زمرہ منتخب کریں</Text>
                <View style={styles.categoriesContainer}>
                  {CATEGORIES.map((cat) => {
                    const isSelected = category === cat.id;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        onPress={() => setCategory(cat.id)}
                        style={[
                          styles.categoryCard,
                          isSelected && styles.categoryCardSelected,
                        ]}
                      >
                        <Ionicons
                          name={cat.icon}
                          size={18}
                          color={isSelected ? cat.color : Colors.slate[400]}
                          style={{ marginRight: 10 }}
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.categoryLabel,
                              isSelected && { color: Colors.white, fontWeight: '700' },
                            ]}
                          >
                            {cat.label}
                          </Text>
                          <Text style={styles.categoryLabelUrdu}>{cat.urdu}</Text>
                        </View>
                        <View
                          style={[
                            styles.radioCircle,
                            isSelected && { borderColor: Colors.magenta[400], backgroundColor: Colors.magenta[500] },
                          ]}
                        >
                          {isSelected && <View style={styles.radioDot} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Description Input */}
                <Text style={styles.fieldLabel}>
                  Describe Your Concern or Feedback / تفصیل درج کریں *
                </Text>
                <TextInput
                  value={details}
                  onChangeText={setDetails}
                  placeholder="Explain what happened, suspicious behavior, or safety feedback..."
                  placeholderTextColor={Colors.slate[500]}
                  multiline
                  numberOfLines={4}
                  style={styles.textArea}
                  maxLength={2500}
                />
                <Text style={styles.charCount}>
                  {details.length}/2500 characters
                </Text>

                {/* Contact Email (Optional / Auto-filled) */}
                <Text style={styles.fieldLabel}>
                  Your Contact Email (Optional for follow-up)
                </Text>
                <TextInput
                  value={contact}
                  onChangeText={setContact}
                  placeholder="name@example.com"
                  placeholderTextColor={Colors.slate[500]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.textInput}
                />

                {/* Submit Action Buttons */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    onPress={handleClose}
                    disabled={submitting}
                    style={styles.cancelBtn}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={submitting}
                    style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color={Colors.white} />
                    ) : (
                      <>
                        <Ionicons name="paper-plane" size={16} color={Colors.white} style={{ marginRight: 6 }} />
                        <Text style={styles.submitBtnText}>Submit In-App</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  keyboardContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surface.border,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(225, 29, 116, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 116, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.text.primary,
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 11.5,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface.alt,
  },
  scrollArea: {
    maxHeight: 520,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  policyNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.25)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  policyNoticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rose[300],
  },
  policyNoticeText: {
    fontSize: 11,
    color: Colors.slate[300],
    marginTop: 2,
    lineHeight: 15,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.slate[200],
    marginBottom: 8,
    marginTop: 4,
  },
  categoriesContainer: {
    gap: 8,
    marginBottom: 16,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface.alt,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  categoryCardSelected: {
    backgroundColor: 'rgba(225, 29, 116, 0.12)',
    borderColor: 'rgba(225, 29, 116, 0.45)',
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.slate[300],
  },
  categoryLabelUrdu: {
    fontSize: 10,
    color: Colors.slate[400],
    marginTop: 1,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Colors.slate[500],
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  radioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.white,
  },
  textArea: {
    backgroundColor: Colors.surface.canvas,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 12,
    padding: 12,
    color: Colors.text.primary,
    fontSize: 13.5,
    minHeight: 88,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 10.5,
    color: Colors.text.muted,
    textAlign: 'right',
    marginTop: 4,
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: Colors.surface.canvas,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.text.primary,
    fontSize: 13.5,
    marginBottom: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface.alt,
    borderWidth: 1,
    borderColor: Colors.surface.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.slate[300],
  },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.magenta[600],
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.magenta[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.white,
  },
  successContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  successSubtitleUrdu: {
    fontSize: 13,
    color: Colors.gold[400],
    marginTop: 4,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 12,
    color: Colors.slate[300],
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 12,
    maxWidth: 320,
  },
  successBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  successBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.cyan[300],
  },
  doneButton: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: Colors.magenta[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.white,
  },
});
