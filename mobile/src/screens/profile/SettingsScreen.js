import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Linking,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { Config } from '../../constants/config';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import SafetyReportModal from '../../components/common/SafetyReportModal';
import { useAuth } from '../../contexts/AuthContext';
import { profilesApi } from '../../api/profiles';

const APP_VERSION = '1.0.10';

export default function SettingsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const {
    user,
    logout,
    deleteAccount,
    refreshUser,
    hasProfile,
    profileStatus,
  } = useAuth();

  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const isCustomerAccount = Boolean(user && user.role !== 'admin' && user.role !== 'staff');
  const isProfileActive = profileStatus === 'active';
  const isProfileHidden = profileStatus === 'hidden';
  const screenTopPadding = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 12
  );

  const openExternalLink = (url) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Unable to Open Link', 'Please open ' + url + ' in your browser.');
    });
  };

  const handleToggleVisibility = async () => {
    if (isProfileActive) {
      Alert.alert(
        'Hide Profile / پروفائل چھپائیں',
        'When your profile is hidden, other candidates cannot find or discover you in search. Existing proposals and chats remain unaffected.\n\nکیا آپ اپنا پروفائل عارضی طور پر چھپانا چاہتے ہیں؟',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Hide Profile / چھپائیں',
            style: 'destructive',
            onPress: async () => {
              setTogglingVisibility(true);
              try {
                await profilesApi.hideSelfProfile();
                await refreshUser();
                await queryClient.invalidateQueries({ queryKey: ['my_profile'] });
                Alert.alert('Profile Hidden', 'Your profile is now hidden from public discovery.');
              } catch (err) {
                Alert.alert('Error', err.response?.data?.message || 'Failed to hide profile.');
              } finally {
                setTogglingVisibility(false);
              }
            },
          },
        ]
      );
    } else {
      Alert.alert(
        'Make Profile Discoverable / پروفائل ایکٹیو کریں',
        'Activate your matrimonial profile so matching candidates and families can discover your biodata and connect with you.\n\nکیا آپ اپنا پروفائل ایکٹیو اور پبلک کرنا چاہتے ہیں؟',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Activate Now / ایکٹیو کریں',
            onPress: async () => {
              setTogglingVisibility(true);
              try {
                await profilesApi.activateSelfProfile();
                await refreshUser();
                await queryClient.invalidateQueries({ queryKey: ['my_profile'] });
                Alert.alert('Profile Activated!', 'Your profile is now active and discoverable.');
              } catch (err) {
                Alert.alert(
                  'Activation Notice / ایکٹیویشن نوٹس',
                  err.response?.data?.message ||
                    'Please ensure email is verified and preferences are filled before activating.'
                );
              } finally {
                setTogglingVisibility(false);
              }
            },
          },
        ]
      );
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of your account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError('');
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm permanent account deletion.');
      return;
    }
    if (!deletePassword) {
      setDeleteError('Please enter your current password.');
      return;
    }

    setDeletingAccount(true);
    try {
      await deleteAccount(deletePassword);
      setDeleteModalOpen(false);
      Alert.alert(
        'Account Deleted',
        'Your account and associated personal data have been permanently deleted.'
      );
    } catch (err) {
      const msg =
        err.response?.data?.errors?.password?.[0] ||
        err.response?.data?.message ||
        'Could not delete account. Please verify your password and try again.';
      setDeleteError(msg);
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { paddingTop: screenTopPadding }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

      {/* Top Navigation Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Settings / سیٹنگز</Text>
          <Text style={styles.headerSubtitle}>Privacy, Policies & Account Controls</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 40, 60) },
        ]}
      >
        {/* Account Overview */}
        <Card style={styles.accountSummaryCard}>
          <View style={styles.accountSummaryIcon}>
            <Ionicons name="person-circle-outline" size={26} color={Colors.magenta[400]} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.accountName} numberOfLines={1}>
              {user?.name || 'RaabtaNow Member'}
            </Text>
            <Text style={styles.accountEmail} numberOfLines={1}>
              {user?.email || 'No email on file'}
            </Text>
          </View>
          <View
            style={[
              styles.statusPill,
              isProfileActive
                ? styles.statusPillActive
                : isProfileHidden
                ? styles.statusPillHidden
                : styles.statusPillDraft,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                isProfileActive
                  ? { color: Colors.emerald[400] }
                  : isProfileHidden
                  ? { color: Colors.amber[400] }
                  : { color: Colors.slate[300] },
              ]}
            >
              {isProfileActive ? 'Active' : isProfileHidden ? 'Hidden' : 'Draft'}
            </Text>
          </View>
        </Card>

        {/* Privacy & Profile Controls */}
        <Text style={styles.sectionTitle}>Privacy & Discovery / پرائیویسی</Text>
        <Card style={styles.menuCard}>
          {hasProfile && (
            <TouchableOpacity
              style={styles.menuRow}
              onPress={handleToggleVisibility}
              disabled={togglingVisibility}
            >
              <View style={styles.menuLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    {
                      backgroundColor: isProfileActive
                        ? 'rgba(16, 185, 129, 0.14)'
                        : 'rgba(245, 158, 11, 0.14)',
                    },
                  ]}
                >
                  <Ionicons
                    name={isProfileActive ? 'eye-outline' : 'eye-off-outline'}
                    size={18}
                    color={isProfileActive ? Colors.emerald[400] : Colors.amber[400]}
                  />
                </View>
                <View style={styles.menuTextWrap}>
                  <Text style={styles.menuLabel}>
                    {isProfileActive ? 'Hide My Profile / پروفائل چھپائیں' : 'Activate Profile / ایکٹیو کریں'}
                  </Text>
                  <Text style={styles.menuSubLabel}>
                    {isProfileActive
                      ? 'Temporarily pause visibility without losing your data'
                      : 'Make your biodata visible in search again'}
                  </Text>
                </View>
              </View>
              {togglingVisibility ? (
                <ActivityIndicator size="small" color={Colors.magenta[400]} />
              ) : (
                <Ionicons name="chevron-forward" size={16} color={Colors.slate[500]} />
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={() => navigation.navigate('Verification')}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(59, 130, 246, 0.14)' }]}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#60A5FA" />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuLabel}>Trust & Verifications</Text>
                <Text style={styles.menuSubLabel}>Manage CNIC / Guardian ID & degree verification</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.slate[500]} />
          </TouchableOpacity>
        </Card>

        {/* Safety & Legal Policies */}
        <Text style={styles.sectionTitle}>Safety & Policies / حفاظتی پالیسیز</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => setSafetyModalOpen(true)}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(244, 63, 94, 0.14)' }]}>
                <Ionicons name="flag-outline" size={18} color={Colors.rose[400]} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuLabel}>Child Safety & Feedback / شکایات</Text>
                <Text style={styles.menuSubLabel}>Report concerns or submit in-app feedback</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.slate[500]} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => openExternalLink('https://raabtanow.com/privacy-policy')}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(6, 182, 212, 0.14)' }]}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.cyan[400]} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuLabel}>Privacy Policy</Text>
                <Text style={styles.menuSubLabel}>How RaabtaNow protects your personal data</Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={15} color={Colors.slate[500]} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => openExternalLink('https://raabtanow.com/terms')}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(168, 85, 247, 0.14)' }]}>
                <Ionicons name="document-text-outline" size={18} color={Colors.purple[400]} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuLabel}>Terms & Conditions</Text>
                <Text style={styles.menuSubLabel}>Platform rules & usage guidelines</Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={15} color={Colors.slate[500]} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => openExternalLink('https://raabtanow.com/child-safety')}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
                <Ionicons name="shield-outline" size={18} color={Colors.emerald[400]} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuLabel}>Child Safety Standards</Text>
                <Text style={styles.menuSubLabel}>Zero-tolerance safety commitments</Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={15} color={Colors.slate[500]} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={() => openExternalLink('https://raabtanow.com/refund-policy')}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(245, 158, 11, 0.14)' }]}>
                <Ionicons name="receipt-outline" size={18} color={Colors.amber[400]} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuLabel}>Refund Policy</Text>
                <Text style={styles.menuSubLabel}>Payment & unlock policy details</Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={15} color={Colors.slate[500]} />
          </TouchableOpacity>
        </Card>

        {/* Session Section */}
        <Text style={styles.sectionTitle}>Session / سیشن</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={handleLogout}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(244, 63, 94, 0.12)' }]}>
                <Ionicons name="log-out-outline" size={18} color={Colors.rose[400]} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={[styles.menuLabel, { color: Colors.rose[300] }]}>
                  Log Out of App / لاگ آؤٹ
                </Text>
                <Text style={styles.menuSubLabel}>Sign out safely from this device</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.slate[500]} />
          </TouchableOpacity>
        </Card>

        {/* Danger Zone — Separated clearly at the bottom (Customers Only) */}
        {isCustomerAccount && (
          <>
            <Text style={[styles.sectionTitle, { color: Colors.rose[400], marginTop: 22 }]}>
              Danger Zone / اکاؤنٹ کا خاتمہ
            </Text>
            <View style={styles.dangerCard}>
              <Text style={styles.dangerHint}>
                Taking a break? Use &ldquo;Hide My Profile&rdquo; above instead. Deleting your account permanently erases your biodata, proposals, and verification records.
              </Text>
              <TouchableOpacity
                style={styles.dangerActionBtn}
                onPress={() => {
                  setDeleteConfirmText('');
                  setDeletePassword('');
                  setDeleteError('');
                  setDeleteModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={18} color={Colors.rose[400]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.dangerActionTitle}>
                    Delete Account Permanently / اکاؤنٹ حذف کریں
                  </Text>
                  <Text style={styles.dangerActionSub}>
                    Irreversible action • Requires typing DELETE & password
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.rose[400]} />
              </TouchableOpacity>
            </View>
          </>
        )}

        <Text style={styles.versionFooter}>
          {Config.APP_NAME} v{APP_VERSION} • {Config.APP_TAGLINE}
        </Text>
      </ScrollView>

      {/* In-App Child Safety & Feedback Modal */}
      <SafetyReportModal
        visible={safetyModalOpen}
        onClose={() => setSafetyModalOpen(false)}
      />

      {/* Permanent Account Deletion Confirmation Modal */}
      <Modal
        visible={deleteModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => !deletingAccount && setDeleteModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.deleteModalOverlay}
        >
          <View style={styles.deleteModalCard}>
            <View style={styles.deleteModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="warning-outline" size={20} color={Colors.rose[400]} />
                <Text style={styles.deleteModalTitle}>Delete Account Permanently</Text>
              </View>
              <TouchableOpacity
                onPress={() => !deletingAccount && setDeleteModalOpen(false)}
                disabled={deletingAccount}
              >
                <Ionicons name="close" size={22} color={Colors.slate[400]} />
              </TouchableOpacity>
            </View>

            <View style={styles.deleteWarningBox}>
              <Text style={styles.deleteWarningTitle}>This action cannot be undone.</Text>
              <Text style={styles.deleteWarningText}>
                Your account, matrimonial biodata, shortlists, rishta requests, verification documents, and active sessions will be permanently deleted. Use Hide Profile instead if you only want a temporary break.
              </Text>
            </View>

            {!!deleteError && (
              <View style={styles.deleteErrorBox}>
                <Text style={styles.deleteErrorText}>{deleteError}</Text>
              </View>
            )}

            <Text style={styles.deleteFieldLabel}>Type &ldquo;DELETE&rdquo; to confirm</Text>
            <TextInput
              style={styles.deleteInput}
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              placeholder="DELETE"
              placeholderTextColor={Colors.slate[500]}
              autoCapitalize="characters"
            />

            <Text style={styles.deleteFieldLabel}>Current Password</Text>
            <TextInput
              style={styles.deleteInput}
              value={deletePassword}
              onChangeText={setDeletePassword}
              placeholder="Enter your password"
              placeholderTextColor={Colors.slate[500]}
              secureTextEntry={true}
            />

            <View style={styles.deleteModalActions}>
              <Button
                title="Cancel"
                variant="ghost"
                size="sm"
                disabled={deletingAccount}
                onPress={() => setDeleteModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Permanently Delete"
                variant="danger"
                size="sm"
                loading={deletingAccount}
                onPress={handleConfirmDeleteAccount}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navy[900],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.navy[850],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: Colors.slate[400],
    marginTop: 1,
  },
  scrollContent: {
    padding: 16,
  },
  accountSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 18,
  },
  accountSummaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(225, 29, 116, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  accountEmail: {
    fontSize: 12,
    color: Colors.slate[400],
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusPillActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  statusPillHidden: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  statusPillDraft: {
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    borderColor: 'rgba(148, 163, 184, 0.28)',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.slate[400],
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 8,
    marginTop: 6,
    marginLeft: 4,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
    paddingRight: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextWrap: {
    flex: 1,
  },
  menuLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.slate[100],
  },
  menuSubLabel: {
    fontSize: 11,
    color: Colors.slate[400],
    marginTop: 2,
  },
  dangerCard: {
    backgroundColor: 'rgba(244, 63, 94, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.28)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  dangerHint: {
    fontSize: 11.5,
    color: Colors.slate[300],
    lineHeight: 17,
    marginBottom: 12,
  },
  dangerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  dangerActionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.rose[700],
  },
  dangerActionSub: {
    fontSize: 11,
    color: Colors.rose[600],
    marginTop: 2,
  },
  versionFooter: {
    textAlign: 'center',
    fontSize: 11.5,
    color: Colors.slate[500],
    marginTop: 10,
  },
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    padding: 18,
  },
  deleteModalCard: {
    backgroundColor: Colors.navy[900],
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
  },
  deleteModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
    marginBottom: 12,
  },
  deleteModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.rose[400],
  },
  deleteWarningBox: {
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.25)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  deleteWarningTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.rose[700],
    marginBottom: 4,
  },
  deleteWarningText: {
    fontSize: 11.5,
    color: Colors.text.body,
    lineHeight: 17,
  },
  deleteErrorBox: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
  deleteErrorText: {
    fontSize: 11,
    color: Colors.rose[300],
    fontWeight: '600',
  },
  deleteFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.slate[300],
    marginBottom: 4,
    marginTop: 4,
  },
  deleteInput: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text.primary,
    marginBottom: 10,
  },
  deleteModalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
});
