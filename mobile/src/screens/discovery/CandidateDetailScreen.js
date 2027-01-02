import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Platform,
  Modal,
  KeyboardAvoidingView,
  TextInput,
  BackHandler,
} from 'react-native';
import { Colors } from '../../constants/colors';
import * as SecureStore from 'expo-secure-store';
import * as Clipboard from 'expo-clipboard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import GenderAvatar from '../../components/common/GenderAvatar';
import { profilesApi } from '../../api/profiles';
import { requestsApi } from '../../api/requests';
import { useAuth } from '../../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import SafetyReportModal from '../../components/common/SafetyReportModal';
import { SuccessPopModal } from '../../components/common/MicroAnimations';

export default function CandidateDetailScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { profileCode } = route.params;
  const { authenticated, isIdentityVerified, refreshUser, emailVerified, hasProfile, profileStatus, resendVerification } = useAuth();
  const [candidate, setCandidate] = useState(null);
  const [activeRequest, setActiveRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [senderIntro, setSenderIntro] = useState('');
  const [senderQuestions, setSenderQuestions] = useState('');
  const [sendingProposal, setSendingProposal] = useState(false);
  const [isShortlisted, setIsShortlisted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [proposalSuccessVisible, setProposalSuccessVisible] = useState(false);

  const handleCopyCode = async () => {
    try {
      await Clipboard.setStringAsync(String(profileCode));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Clipboard copy error:', e);
    }
  };

  const handleGoToProposals = () => {
    try {
      navigation.navigate('MainTabs', { screen: 'Proposals' });
    } catch (e) {
      navigation.navigate('Proposals');
    }
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs', { screen: 'Matches' });
    }
  };

  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [navigation]);

  useEffect(() => {
    const checkShortlist = async () => {
      try {
        const savedStr = await SecureStore.getItemAsync('rn_all_shortlists');
        const list = savedStr ? JSON.parse(savedStr) : [];
        if (list.includes(profileCode)) {
          setIsShortlisted(true);
        }
      } catch (e) {
        // Ignore
      }
    };
    checkShortlist();
  }, [profileCode]);

  const handleToggleShortlist = async () => {
    if (!authenticated) {
      Alert.alert(
        'Account Required / اکاؤنٹ درکار ہے',
        'Please register or sign in to save profiles to your shortlist for family discussion.\n\nرشتے شارٹ لسٹ کرنے کے لیے اپنا اکاؤنٹ بنائیں یا لاگ ان کریں۔',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In / لاگ ان', onPress: () => navigation.navigate('Login') },
          { text: 'Register Free / رجسٹریشن', onPress: () => navigation.navigate('Register') },
        ]
      );
      return;
    }

    const nextState = !isShortlisted;
    setIsShortlisted(nextState);

    try {
      const savedStr = await SecureStore.getItemAsync('rn_all_shortlists');
      let list = savedStr ? JSON.parse(savedStr) : [];
      if (nextState) {
        if (!list.includes(profileCode)) list.push(profileCode);
        await SecureStore.setItemAsync('rn_all_shortlists', JSON.stringify(list));
        await profilesApi.addToShortlist(profileCode);
      } else {
        list = list.filter((c) => c !== profileCode);
        await SecureStore.setItemAsync('rn_all_shortlists', JSON.stringify(list));
        await profilesApi.removeFromShortlist(profileCode);
      }
    } catch (e) {
      console.warn('Detail shortlist toggle notice:', e.message);
    }
  };

  useEffect(() => {
    const fetchCandidate = async () => {
      try {
        const res = await profilesApi.getDetail(profileCode);
        const candData = res.data || res;
        setCandidate(candData);
        const actReq = candData.viewer_context?.active_request;
        if (actReq) {
          setActiveRequest(actReq);
        }
      } catch (err) {
        Alert.alert('Error', 'Failed to load candidate biodata.');
        handleBack();
      } finally {
        setLoading(false);
      }
    };

    fetchCandidate();
  }, [profileCode]);

  const handleIgnoreProfile = () => {
    Alert.alert(
      'Ignore Candidate / نظر انداز کریں',
      `Hide Candidate #${profileCode} from your discovery results? You will not see this biodata again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ignore / Hide',
          style: 'destructive',
          onPress: async () => {
            try {
              await profilesApi.hideProfile(profileCode);
              Alert.alert('Notice', `Candidate #${profileCode} has been hidden.`);
              handleBack();
            } catch (err) {
              Alert.alert('Notice', 'Unable to hide candidate right now.');
            }
          },
        },
      ]
    );
  };

  const handleOpenProposalModal = async () => {
    // 0. Guest Check: Must register or login
    if (!authenticated) {
      Alert.alert(
        'Create Free Profile / رجسٹریشن درکار ہے',
        `Register a free profile or sign in to send a formal halal Rishta proposal to candidate #${profileCode}.\n\nاس امیدوار کو رشتہ بھیجنے کے لیے اپنا مفت اکاؤنٹ بنائیں یا لاگ ان کریں۔`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Sign In / لاگ ان',
            onPress: () => navigation.navigate('Login'),
          },
          {
            text: 'Register Free / رجسٹریشن',
            style: 'default',
            onPress: () => navigation.navigate('Register'),
          },
        ]
      );
      return;
    }

    // 1. Guard against duplicate proposal attempts
    if (activeRequest) {
      if (!activeRequest.is_sender) {
        Alert.alert(
          'Proposal Already Received / رشتہ موصول ہوچکا ہے',
          'This candidate has already sent you a proposal! You cannot send a duplicate request — please check your Proposals tab to view and respond to their request.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'View in Proposals',
              style: 'default',
              onPress: handleGoToProposals,
            },
          ]
        );
      } else {
        Alert.alert(
          'Proposal Already Sent / رشتہ زیرِ التواء ہے',
          'You already have an active proposal sent to this candidate. Track its status in your Proposals tab.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'View in Proposals',
              style: 'default',
              onPress: handleGoToProposals,
            },
          ]
        );
      }
      return;
    }

    // 2. Email verification check
    if (!emailVerified) {
      Alert.alert(
        'Email Verification Required / ای میل تصدیق درکار ہے',
        'Please verify your email address before sending a formal Rishta proposal.\n\nرشتہ کی درخواست بھیجنے سے پہلے اپنا ای میل تصدیق کریں۔',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Resend Email / دوبارہ بھیجیں',
            onPress: async () => {
              try {
                if (resendVerification) {
                  await resendVerification();
                }
                Alert.alert(
                  'Verification Email Sent / تصدیقی ای میل بھیج دی گئی',
                  'A fresh verification link has been sent to your email address. Please check your inbox and spam folder.\n\nنیا تصدیقی لنک آپ کے ای میل پر بھیج دیا گیا ہے۔'
                );
              } catch (err) {
                if (err.response?.status === 429) {
                  Alert.alert('Please Wait / انتظار فرمائیں', 'Too many requests. Please wait a few minutes before requesting another verification email.');
                } else {
                  Alert.alert('Notice', err.response?.data?.message || 'Could not send verification email.');
                }
              }
            },
          },
        ]
      );
      return;
    }

    // 3. Active profile check
    if (!hasProfile || profileStatus !== 'active') {
      Alert.alert(
        'Active Profile Required / فعال پروفائل درکار ہے',
        'You must complete and activate your matrimonial profile before sending a Rishta proposal.\n\nرشتہ کی درخواست بھیجنے سے پہلے اپنا پروفائل مکمل اور ایکٹیویٹ کریں۔',
        [
          { text: 'Later', style: 'cancel' },
          {
            text: 'Go to Profile / پروفائل پر جائیں',
            onPress: () => navigation.navigate('MainTabs', { screen: 'MyProfile' }),
          },
        ]
      );
      return;
    }

    // 4. CNIC Identity verification check
    let verified = isIdentityVerified;
    if (!verified && refreshUser) {
      const fresh = await refreshUser();
      if (fresh?.is_identity_verified) {
        verified = true;
      }
    }

    if (!verified) {
      Alert.alert(
        'Identity Verification Required / شناختی تصدیق لازمی ہے',
        'To maintain a safe, family-vetted environment, CNIC / NICOP / Overseas Passport and live selfie verification is required before sending a proposal.\n\nIf parents or a guardian manage this profile for a daughter/son, the parent/guardian may submit their own ID and live selfie (no candidate photo needed).',
        [
          { text: 'Later', style: 'cancel' },
          {
            text: 'Verify Identity Now / تصدیق کریں',
            style: 'default',
            onPress: () => navigation.navigate('Verification'),
          },
        ]
      );
      return;
    }
    setProposalModalOpen(true);
  };

  const handleSendProposal = async () => {
    let verified = isIdentityVerified;
    if (!verified && refreshUser) {
      const fresh = await refreshUser();
      if (fresh?.is_identity_verified) {
        verified = true;
      }
    }

    if (!verified) {
      setProposalModalOpen(false);
      Alert.alert(
        'Identity Verification Required',
        'Your CNIC and live selfie must be verified before you can send a formal Rishta proposal.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Verify Identity Now', onPress: () => navigation.navigate('Verification') },
        ]
      );
      return;
    }

    if (senderQuestions.trim().length < 10) {
      Alert.alert(
        'Question Required / سوال لازمی ہے',
        'Please write at least one question for the candidate (minimum 10 characters) or tap a suggested question below.\n\nتجویز بھیجنے سے پہلے امیدوار کے لیے کم از کم ایک سوال ضرور لکھیں۔'
      );
      return;
    }

    setSendingProposal(true);
    try {
      await requestsApi.sendRequest({
        profile_code: profileCode,
        sender_intro: senderIntro.trim(),
        sender_questions: senderQuestions.trim(),
      });
      setProposalModalOpen(false);
      setSenderIntro('');
      setSenderQuestions('');
      setProposalSuccessVisible(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send proposal. Please try again.';
      if (msg.toLowerCase().includes('identity') || msg.toLowerCase().includes('cnic')) {
        setProposalModalOpen(false);
        Alert.alert(
          'CNIC Verification Required',
          msg,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Verify CNIC Now', onPress: () => navigation.navigate('Verification') },
          ]
        );
      } else {
        Alert.alert('Unable to Send', msg);
      }
    } finally {
      setSendingProposal(false);
    }
  };

  const screenTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 12);
  const modalTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 16);

  if (loading || !candidate) {
    return (
      <SafeAreaView style={[styles.container, styles.center, { paddingTop: screenTopPadding }]}>
        <ActivityIndicator size="large" color={Colors.magenta[500]} />
      </SafeAreaView>
    );
  }

  const isMale = candidate.gender === 'male';

  return (
    <SafeAreaView style={[styles.container, { paddingTop: screenTopPadding }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.topBarTitleRow}>
          <Text style={styles.topBarTitle}>Biodata #{candidate.profile_code}</Text>
          <TouchableOpacity
            style={styles.copyButton}
            onPress={handleCopyCode}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={copied ? 'checkmark-circle' : 'copy-outline'}
              size={15}
              color={copied ? Colors.emerald[400] : Colors.slate[400]}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.topBarActions}>
          <TouchableOpacity
            style={styles.actionIconButton}
            onPress={handleToggleShortlist}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isShortlisted ? 'heart' : 'heart-outline'}
              size={22}
              color={isShortlisted ? Colors.rose[500] : Colors.slate[400]}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionIconButton}
            onPress={handleIgnoreProfile}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="eye-off-outline" size={20} color={Colors.slate[400]} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionIconButton}
            onPress={() => setReportModalOpen(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="flag-outline" size={19} color={Colors.rose[400]} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + (activeRequest ? 240 : 120), 140) }]}>
        {/* Profile Card Header */}
        <Card style={styles.profileHeaderCard}>
          <GenderAvatar
            gender={candidate.gender}
            size={80}
            photoUrl={candidate.photo_url || candidate.avatar}
            style={{ alignSelf: 'center', marginBottom: 12 }}
          />

          <View style={styles.profileTitleRow}>
            <Text style={styles.profileTitle}>Candidate #{candidate.profile_code}</Text>
            <TouchableOpacity
              style={styles.copyButton}
              onPress={handleCopyCode}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={copied ? 'checkmark-circle' : 'copy-outline'}
                size={18}
                color={copied ? Colors.emerald[400] : Colors.slate[400]}
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.profileSubtitle}>Managed by {candidate.managed_by || 'Family'}</Text>

          <View style={styles.badgesRow}>
            {(candidate.is_identity_verified || candidate.verifications?.identity_verified) && (
              candidate.verifications?.identity_holder_type === 'guardian' ? (
                <Badge
                  label={`Parent / Guardian ID${candidate.verifications?.guardian_relation ? ` (${candidate.verifications.guardian_relation})` : ''}`}
                  variant="info"
                />
              ) : (
                <Badge label="ID Submitted" variant="success" />
              )
            )}
            <Badge label="Privacy Protected" variant="default" />
          </View>
        </Card>

        {/* Basic Details Section */}
        <Text style={styles.sectionTitle}>Demographic & Personal Profile</Text>
        <Card style={styles.detailsCard}>
          <DetailRow icon="calendar-outline" label="Age" value={candidate.age ? `${candidate.age} Years` : 'Not specified'} />
          <DetailRow icon="resize-outline" label="Height" value={candidate.height ? `${candidate.height} cm` : 'Not specified'} />
          <DetailRow
            icon="globe-outline"
            label="Country"
            value={candidate.is_overseas ? `🌍 ${candidate.country}` : (candidate.country || 'Pakistan')}
          />
          <DetailRow icon="location-outline" label="City / Region" value={candidate.city || 'Not specified'} />
          <DetailRow icon="moon-outline" label="Religion & Sect" value={`${candidate.religion || 'Islam'} • ${candidate.sect || 'Sunni'}`} />
          <DetailRow icon="heart-outline" label="Marital Status" value={candidate.marital_status ? candidate.marital_status.replace('_', ' ').toUpperCase() : 'Never Married'} />
        </Card>

        {/* Education & Career Section */}
        <Text style={styles.sectionTitle}>Education & Profession</Text>
        <Card style={styles.detailsCard}>
          <DetailRow icon="school-outline" label="Education" value={candidate.education || 'Not specified'} />
          <DetailRow icon="briefcase-outline" label="Profession" value={candidate.profession || 'Not specified'} />
          {candidate.income_range && (
            <DetailRow icon="cash-outline" label="Income Bracket" value={candidate.income_range} />
          )}
        </Card>

        {/* About / Bio Statement */}
        {candidate.about && (
          <>
            <Text style={styles.sectionTitle}>About Candidate / تعارف</Text>
            <Card style={styles.detailsCard}>
              <Text style={styles.aboutText}>{candidate.about}</Text>
            </Card>
          </>
        )}

        {/* Family Background */}
        {candidate.family_background && (
          <>
            <Text style={styles.sectionTitle}>Family Background / خاندانی پس منظر</Text>
            <Card style={styles.detailsCard}>
              <Text style={styles.aboutText}>{candidate.family_background}</Text>
            </Card>
          </>
        )}

        {/* Child Safety & Moderation Assurance Card */}
        <Card style={styles.safetyCard}>
          <View style={styles.safetyCardContent}>
            <View style={styles.safetyCardIconWrap}>
              <Ionicons name="shield-checkmark" size={18} color={Colors.cyan[400]} />
            </View>
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={styles.safetyCardTitle}>Safe & Moderated Platform</Text>
              <Text style={styles.safetyCardDesc}>
                Zero tolerance for underage profiles, CSAE, or fake accounts.
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setReportModalOpen(true)}
              style={styles.safetyReportButton}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="flag" size={13} color={Colors.rose[400]} style={{ marginRight: 4 }} />
              <Text style={styles.safetyReportButtonText}>Report</Text>
            </TouchableOpacity>
          </View>
        </Card>
      </ScrollView>

      {/* Fixed Bottom Action Bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {!activeRequest ? (
          <Button
            title="Send Formal Rishta Proposal"
            onPress={handleOpenProposalModal}
            variant="primary"
            size="lg"
            icon={() => <Ionicons name="heart" size={18} color={Colors.brand.goldText} />}
            style={styles.proposalButton}
          />
        ) : activeRequest.is_sender ? (
          <View style={styles.activeRequestBox}>
            <View style={styles.activeRequestHeader}>
              <Ionicons name="time" size={16} color={Colors.gold[400]} />
              <Text style={styles.activeRequestTitle}>
                {activeRequest.status === 'accepted'
                  ? 'Proposal Accepted / رشتہ منظور'
                  : activeRequest.admin_status === 'pending_review'
                  ? 'Proposal Sent (Under Admin Review)'
                  : 'Proposal Sent to Candidate'}
              </Text>
            </View>
            <Text style={styles.activeRequestSubtitle}>
              {activeRequest.status === 'accepted'
                ? 'Both candidate families have accepted this rishta proposal.'
                : 'You have an active proposal with this candidate. Go to Proposals to track status.'}
            </Text>
            <Button
              title="View in Proposals Tab / تجاویز دیکھیں"
              onPress={handleGoToProposals}
              variant="secondary"
              size="sm"
              style={{ marginTop: 8 }}
            />
          </View>
        ) : (
          <View style={styles.activeRequestBox}>
            <View style={styles.activeRequestHeader}>
              <Ionicons name="mail-unread" size={16} color={Colors.magenta[400]} />
              <Text style={styles.activeRequestTitle}>
                {activeRequest.status === 'accepted'
                  ? 'Proposal Accepted / رشتہ منظور'
                  : 'Candidate Sent You a Proposal!'}
              </Text>
            </View>
            <Text style={styles.activeRequestSubtitle}>
              {activeRequest.status === 'accepted'
                ? 'Both candidate families have accepted this rishta proposal.'
                : 'This candidate has sent you a proposal. Respond directly from your Proposals tab.'}
            </Text>
            <Button
              title="Respond to Proposal / جواب دیں"
              onPress={handleGoToProposals}
              variant="primary"
              size="sm"
              style={{ marginTop: 8 }}
            />
          </View>
        )}
      </View>

      {/* Comprehensive Proposal Modal with Both Question Fields */}
      <Modal
        visible={proposalModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setProposalModalOpen(false)}
      >
        <SafeAreaView style={[styles.proposalModalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

          {/* Modal Header */}
          <View style={styles.proposalModalHeader}>
            <TouchableOpacity
              onPress={() => setProposalModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.proposalModalTitle}>Send Formal Proposal</Text>
              <Text style={styles.proposalModalUrduTitle}>رشتہ تجویز اور سوالات بھیجیں</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView contentContainerStyle={[styles.proposalModalScroll, { paddingBottom: Math.max(insets.bottom + 60, 80) }]}>
              {/* Target Candidate Summary Banner */}
              <View style={styles.targetBanner}>
                <View style={styles.targetIconWrap}>
                  <Ionicons name="heart" size={20} color={Colors.magenta[400]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.targetName}>
                    Candidate #{candidate.profile_code} ({candidate.age} yrs • {candidate.city || 'Pakistan'})
                  </Text>
                  <Text style={styles.targetSubtitle}>
                    {candidate.education || 'Graduate'} • {candidate.profession || 'Professional'}
                  </Text>
                </View>
              </View>

              {/* Admin Moderation Notice */}
              <View style={styles.moderationNotice}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="shield-checkmark" size={16} color={Colors.gold[400]} />
                  <Text style={styles.moderationTitle}>Admin Review & Privacy Assurance</Text>
                </View>
                <Text style={styles.moderationText}>
                  Your proposal details and questions will be reviewed by the RaabtaNow administration team before being delivered to ensure respectful communication and privacy.
                </Text>
                <Text style={styles.moderationUrduText}>
                  آپ کے سوالات اور تفصیلات ایڈمن کے جائزے کے بعد امیدوار کو پہنچائی جائیں گی تاکہ شائستگی اور پرائیویسی برقرار رہے۔
                </Text>
              </View>

              {/* CNIC Verification Alert if unverified */}
              {!isIdentityVerified && (
                <View style={styles.unverifiedBanner}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                    <Ionicons name="alert-circle" size={18} color={Colors.rose[400]} />
                    <Text style={styles.unverifiedText}>
                      CNIC & Live Selfie verification is required to deliver proposals.
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.verifyNowBtn}
                    onPress={() => {
                      setProposalModalOpen(false);
                      navigation.navigate('Verification');
                    }}
                  >
                    <Text style={styles.verifyNowBtnText}>Verify Now</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Field 1: Tell about yourself & family */}
              <View style={styles.fieldSection}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="person-outline" size={16} color={Colors.magenta[400]} />
                  <Text style={styles.fieldLabel}>
                    1. Share about yourself & family
                  </Text>
                  <Text style={styles.fieldUrduLabel}>(اپنے اور فیملی کے بارے میں)</Text>
                </View>
                <TextInput
                  style={styles.textArea}
                  placeholder="Share details about your education, job/profession, family background, lifestyle, or partner preferences..."
                  placeholderTextColor={Colors.slate[500]}
                  multiline
                  numberOfLines={4}
                  maxLength={2500}
                  value={senderIntro}
                  onChangeText={setSenderIntro}
                  textAlignVertical="top"
                />
                <View style={styles.counterRow}>
                  <Text style={styles.counterHint}>Optional but recommended to increase response rate</Text>
                  <Text style={styles.counterText}>{senderIntro.length}/2500</Text>
                </View>
              </View>

              {/* Field 2: Questions to ask from candidate (Mandatory) */}
              <View style={styles.fieldSection}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="help-circle-outline" size={17} color={Colors.cyan ? Colors.cyan[400] : '#38bdf8'} />
                  <Text style={styles.fieldLabel}>
                    2. Questions to ask from the candidate *
                  </Text>
                  <Text style={styles.fieldUrduLabel}>(سوال لکھنا لازمی ہے)</Text>
                </View>
                <TextInput
                  style={[styles.textArea, { borderColor: 'rgba(56, 189, 248, 0.4)' }]}
                  placeholder="Ask specific questions regarding career aspirations, city relocation, religious practice, family values..."
                  placeholderTextColor={Colors.slate[500]}
                  multiline
                  numberOfLines={4}
                  maxLength={2500}
                  value={senderQuestions}
                  onChangeText={setSenderQuestions}
                  textAlignVertical="top"
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {[
                    'Are you comfortable with a joint or separate family setup?',
                    'What is your expected marriage timeline?',
                    'Would your parents like to connect early?',
                    'What are your thoughts on career after marriage?',
                  ].map((q) => (
                    <TouchableOpacity
                      key={q}
                      onPress={() =>
                        setSenderQuestions((prev) =>
                          prev.trim() ? `${prev.trim()}\n• ${q}` : q
                        )
                      }
                      style={{
                        backgroundColor: 'rgba(6, 182, 212, 0.12)',
                        borderColor: 'rgba(6, 182, 212, 0.35)',
                        borderWidth: 1,
                        borderRadius: 14,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                      }}
                    >
                      <Text style={{ fontSize: 10.5, color: Colors.cyan ? Colors.cyan[200] : '#a5f3fc' }}>
                        + {q}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.counterRow}>
                  <Text style={styles.counterHint}>Required (min 10 chars) — candidates can reply safely before accepting</Text>
                  <Text style={styles.counterText}>{senderQuestions.length}/2500</Text>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>

          {/* Sticky Bottom Actions */}
          <View style={[styles.proposalModalActions, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <Button
              title="Cancel / منسوخ"
              variant="secondary"
              onPress={() => setProposalModalOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              title="Submit Proposal / تجویز بھیجیں"
              variant="primary"
              onPress={handleSendProposal}
              loading={sendingProposal}
              icon={() => <Ionicons name="send" size={15} color={Colors.brand.goldText} />}
              style={{ flex: 1.5 }}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* In-App Safety Reporting & Child Protection Modal */}
      <SafetyReportModal
        visible={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        reportedProfileCode={candidate?.profile_code}
      />

      {/* Spring Checkmark Success Popup */}
      <SuccessPopModal
        visible={proposalSuccessVisible}
        title="Proposal Submitted!"
        subtitle="Your proposal and questions have been submitted for admin review and will be delivered respectfully to the candidate family once approved."
        urduSubtitle="آپ کی رشتہ تجویز موصول ہوگئی ہے اور ایڈمن ریویو کے بعد خاندان کو بھیج دی جائے گی۔"
        buttonText="View Proposals"
        onClose={() => {
          setProposalSuccessVisible(false);
          handleGoToProposals();
        }}
      />
    </SafeAreaView>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailLeft}>
        <Ionicons name={icon} size={16} color={Colors.slate[400]} style={{ marginRight: 8 }} />
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navy[900],
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
  },
  backButton: {
    padding: 6,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionIconButton: {
    padding: 6,
  },
  topBarTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  topBarTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 4,
  },
  copyButton: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  profileHeaderCard: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 20,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  profileTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
  },
  profileSubtitle: {
    fontSize: 13,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 8,
    marginBottom: 8,
    marginLeft: 4,
  },
  detailsCard: {
    marginBottom: 16,
    paddingVertical: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surface.border,
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.text.secondary,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  aboutText: {
    fontSize: 14,
    color: Colors.text.body,
    lineHeight: 22,
    paddingVertical: 4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface.card,
    borderTopWidth: 1,
    borderTopColor: Colors.surface.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  proposalButton: {
    shadowColor: '#D9A720',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  activeRequestBox: {
    backgroundColor: Colors.surface.header,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
  },
  activeRequestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  activeRequestTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
  },
  activeRequestSubtitle: {
    fontSize: 12,
    color: Colors.text.body,
    lineHeight: 17,
  },
  proposalModalContainer: {
    flex: 1,
    backgroundColor: Colors.surface.canvas,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0,
  },
  proposalModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surface.border,
    backgroundColor: Colors.surface.card,
  },
  modalCloseBtn: {
    padding: 4,
  },
  proposalModalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  proposalModalUrduTitle: {
    fontSize: 11.5,
    color: Colors.brand.purple,
    fontWeight: '700',
    marginTop: 1,
  },
  proposalModalScroll: {
    padding: 20,
    paddingBottom: 40,
  },
  targetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: Colors.surface.header,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
    marginBottom: 16,
  },
  targetIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface.pinkBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
  },
  targetSubtitle: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  moderationNotice: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.surface.aboutBg,
    borderWidth: 1,
    borderColor: Colors.surface.aboutBorder,
    marginBottom: 16,
    gap: 6,
  },
  moderationTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.surface.aboutLabel,
  },
  moderationText: {
    fontSize: 12,
    color: Colors.text.body,
    lineHeight: 17,
  },
  moderationUrduText: {
    fontSize: 12,
    color: Colors.surface.aboutLabel,
    textAlign: 'right',
    lineHeight: 20,
  },
  unverifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.rose[100],
    borderWidth: 1,
    borderColor: Colors.rose[200],
    marginBottom: 16,
    gap: 10,
  },
  unverifiedText: {
    fontSize: 12,
    color: Colors.rose[700],
    fontWeight: '600',
    lineHeight: 17,
    flex: 1,
  },
  verifyNowBtn: {
    backgroundColor: Colors.rose[600],
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  verifyNowBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.white,
  },
  fieldSection: {
    marginBottom: 18,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  fieldUrduLabel: {
    fontSize: 11.5,
    color: Colors.text.secondary,
  },
  textArea: {
    backgroundColor: Colors.surface.card,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    padding: 12,
    color: Colors.text.primary,
    fontSize: 14,
    minHeight: 90,
    lineHeight: 20,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingHorizontal: 4,
  },
  counterHint: {
    fontSize: 11,
    color: Colors.text.muted,
    flex: 1,
  },
  counterText: {
    fontSize: 11,
    color: Colors.text.muted,
  },
  proposalModalActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: Colors.surface.card,
    borderTopWidth: 1,
    borderTopColor: Colors.surface.border,
  },
  safetyCard: {
    marginTop: 14,
    marginBottom: 8,
    padding: 12,
    backgroundColor: Colors.surface.header,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  safetyCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  safetyCardIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EFF9FA',
    borderWidth: 1,
    borderColor: '#CBEAF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyCardTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  safetyCardDesc: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  safetyReportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.rose[100],
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.3)',
  },
  safetyReportButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.rose[300],
  },
});
