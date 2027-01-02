import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  TextInput,
} from 'react-native';
import { Colors } from '../../constants/colors';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { verificationApi } from '../../api/verification';
import { useAuth } from '../../contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SuccessPopModal } from '../../components/common/MicroAnimations';

export default function VerificationScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, refreshUser, logout, freeCnicCreditMode, freeCnicCreditAmount } = useAuth();
  const [activeTab, setActiveTab] = useState('identity'); // 'identity' | 'education'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Identity files & holder selection
  const [holderType, setHolderType] = useState('candidate'); // 'candidate' | 'guardian'
  const [guardianRelation, setGuardianRelation] = useState('father');
  const [guardianName, setGuardianName] = useState('');
  const [frontImage, setFrontImage] = useState(null);
  const [backImage, setBackImage] = useState(null);
  const [selfieImage, setSelfieImage] = useState(null);

  const GUARDIAN_RELATIONS = [
    { key: 'father', label: 'Father / والد' },
    { key: 'mother', label: 'Mother / والدہ' },
    { key: 'brother', label: 'Brother / بھائی' },
    { key: 'sister', label: 'Sister / بہن' },
    { key: 'guardian', label: 'Guardian / سرپرست' },
  ];

  // Education state
  const [eduDoc, setEduDoc] = useState(null);
  const [eduLabel, setEduLabel] = useState('');
  const [successPopup, setSuccessPopup] = useState({ visible: false, title: '', subtitle: '', urduSubtitle: '' });

  const fetchStatus = async () => {
    try {
      const res = await verificationApi.getStatus();
      const statusData = res.data || res;
      setData(statusData);
      setSessionExpired(false);
      const managedBy = statusData?.summary?.managed_by;
      if (statusData?.identity?.holder_type === 'guardian' || (managedBy && managedBy !== 'myself')) {
        setHolderType('guardian');
        if (statusData?.identity?.guardian_relation) {
          setGuardianRelation(statusData.identity.guardian_relation);
        } else if (managedBy === 'sibling') {
          setGuardianRelation('brother');
        } else if (managedBy === 'guardian') {
          setGuardianRelation('guardian');
        } else {
          setGuardianRelation('father');
        }
        if (statusData?.identity?.guardian_name) {
          setGuardianName(statusData.identity.guardian_name);
        }
      }
      if (
        statusData?.identity?.status === 'approved' ||
        statusData?.education?.status === 'approved' ||
        statusData?.summary?.identity_verified ||
        statusData?.summary?.education_verified
      ) {
        await refreshUser();
      }
    } catch (err) {
      console.warn('Failed to fetch status:', err);
      if (
        err.response?.status === 401 ||
        err.message?.includes('401') ||
        err.message?.toLowerCase().includes('unauthenticated')
      ) {
        setSessionExpired(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const pickImage = async (setter, title = 'Document') => {
    Alert.alert(
      `Upload ${title}`,
      'Choose a clear photo from your gallery or take a new photo with camera:',
      [
        {
          text: 'Choose from Gallery / گیلری',
          onPress: async () => {
            try {
              // Android System Photo Picker & iOS PHPicker do not require broad media library permissions
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.8,
                allowsEditing: true,
              });
              if (!result.canceled && result.assets && result.assets.length > 0) {
                setter(result.assets[0]);
              }
            } catch (err) {
              console.warn('Gallery picker error:', err);
              Alert.alert('Gallery Error', 'Unable to open photo gallery. Please try again.');
            }
          },
        },
        {
          text: 'Take Photo with Camera / کیمرہ',
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Camera permission is required to capture photos.');
              return;
            }
            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              cameraType: ImagePicker.CameraType?.back || 'back',
              quality: 0.8,
              allowsEditing: true,
            });
            if (!result.canceled && result.assets && result.assets.length > 0) {
              setter(result.assets[0]);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  // Live selfie camera capture only
  const takeLiveSelfie = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Required / کیمرہ کی اجازت درکار ہے',
          'Live selfie verification requires direct camera access to verify real presence. Please grant camera permission in your settings.'
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        cameraType: ImagePicker.CameraType?.front || 'front',
        quality: 0.8,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelfieImage(result.assets[0]);
      }
    } catch (err) {
      console.warn('Live selfie camera error:', err);
      Alert.alert('Camera Error', 'Unable to launch camera. Please check device camera permissions.');
    }
  };

  const handleIdentitySubmit = async () => {
    if (!selfieImage) {
      Alert.alert('Photo Required', 'Please capture your live selfie or select a recent face photo to complete identity verification.');
      return;
    }
    if (!frontImage || !backImage) {
      Alert.alert('Incomplete Documents', 'Please select both Front and Back photos of your CNIC.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();

      const appendFile = (form, key, asset, defaultFileName) => {
        let uri = asset.uri;
        if (uri && uri.includes('?')) {
          uri = uri.split('?')[0];
        }
        let name = asset.fileName || defaultFileName;
        if (!name.match(/\.(jpe?g|png|webp|pdf|heic|heif)$/i)) {
          name = `${name}.jpg`;
        }
        let type = asset.mimeType || 'image/jpeg';
        if (!type || type.includes('octet-stream') || type.includes('heic') || type.includes('heif')) {
          type = 'image/jpeg';
        }

        form.append(key, {
          uri,
          name,
          type,
        });
      };

      appendFile(formData, 'front', frontImage, 'front.jpg');
      appendFile(formData, 'back', backImage, 'back.jpg');
      appendFile(formData, 'live_selfie', selfieImage, 'live_selfie.jpg');
      formData.append('holder_type', holderType);
      if (holderType === 'guardian') {
        formData.append('guardian_relation', guardianRelation);
        if (guardianName.trim()) {
          formData.append('guardian_name', guardianName.trim());
        }
      }

      await verificationApi.submitIdentity(formData);
      await refreshUser();
      setFrontImage(null);
      setBackImage(null);
      setSelfieImage(null);
      fetchStatus();
      setSuccessPopup({
        visible: true,
        title: 'Documents Submitted!',
        subtitle:
          holderType === 'guardian'
            ? 'Your Parent/Guardian CNIC and live selfie have been submitted for admin review. Once approved, the Parent / Guardian ID Submitted badge will appear on your profile.'
            : 'Your CNIC documents have been submitted and are in the admin audit queue. Once approved, the ID Submitted badge will be active on your account.',
        urduSubtitle: 'آپ کی شناختی دستاویزات موصول ہوگئی ہیں اور جلد ایڈمن ریویو مکمل ہو جائے گا۔',
      });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEducationSubmit = async () => {
    if (!eduDoc) {
      Alert.alert('Document Required', 'Please select a photo or scan of your degree, diploma, or transcript.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      let uri = eduDoc.uri;
      let name = eduDoc.fileName || 'degree.jpg';
      if (!name.match(/\.(jpe?g|png|webp|pdf)$/i)) {
        name = `${name}.jpg`;
      }
      let type = eduDoc.mimeType || 'image/jpeg';
      if (type.startsWith('image/') && !type.includes('jpeg') && !type.includes('png') && !type.includes('webp')) {
        type = 'image/jpeg';
      }

      formData.append('document', {
        uri,
        name,
        type,
      });

      if (eduLabel.trim()) {
        formData.append('label', eduLabel.trim());
      }

      await verificationApi.submitEducation(formData);
      await refreshUser();
      setEduDoc(null);
      setEduLabel('');
      fetchStatus();
      setSuccessPopup({
        visible: true,
        title: 'Degree Submitted!',
        subtitle:
          'Your educational credential has been submitted for admin verification. Once verified, the Education badge will be visible on your profile.',
        urduSubtitle: 'آپ کی تعلیمی ڈگری موصول ہوگئی ہے اور تصدیق کے بعد بیج شو ہو جائے گا۔',
      });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApiError = (err) => {
    console.warn('Upload error details:', err.response?.data || err.message);
    const isUnauth =
      err.response?.status === 401 ||
      err.message?.includes('401') ||
      err.message?.toLowerCase().includes('unauthenticated') ||
      err.response?.data?.error_code === 'UNAUTHENTICATED';

    if (isUnauth) {
      setSessionExpired(true);
      Alert.alert(
        'Session Expired / سیشن ختم ہوگیا',
        'Your login session is expired or invalid. Please sign in with your email and password to upload your verification documents.',
        [
          {
            text: 'Sign In Again / دوبارہ لاگ ان کریں',
            onPress: async () => {
              await logout();
              navigation.navigate('Login');
            },
          },
        ]
      );
      return;
    }

    const errors = err.response?.data?.errors;
    const firstError = errors ? Object.values(errors).flat()[0] : null;
    const msg =
      firstError ||
      err.response?.data?.message ||
      err.message ||
      'Failed to upload verification documents.';
    Alert.alert('Upload Error / اپ لوڈ خرابی', msg);
  };

  const screenTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 12);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.center, { paddingTop: screenTopPadding }]}>
        <ActivityIndicator size="large" color={Colors.magenta[500]} />
      </SafeAreaView>
    );
  }

  const identity = data?.identity;
  const isIdApproved = identity?.status === 'approved' || data?.summary?.identity_verified;
  const isIdPending = identity?.status === 'pending';
  const isIdRejected = identity?.status === 'rejected';

  const education = data?.education;
  const isEduApproved = education?.status === 'approved' || data?.summary?.education_verified;
  const isEduPending = education?.status === 'pending';
  const isEduRejected = education?.status === 'rejected';
  const isEligibleForCnicCredit =
    (freeCnicCreditMode === 'all' || (freeCnicCreditMode === 'female_only' && user?.gender === 'female')) &&
    freeCnicCreditAmount > 0 &&
    !user?.has_cnic_record &&
    !isIdApproved;

  return (
    <SafeAreaView style={[styles.container, { paddingTop: screenTopPadding }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Trust & Verification / تصدیق</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'identity' && styles.tabButtonActive]}
          onPress={() => setActiveTab('identity')}
        >
          <Ionicons
            name={isIdApproved ? 'shield-checkmark' : 'card-outline'}
            size={16}
            color={activeTab === 'identity' ? Colors.magenta[400] : Colors.slate[400]}
          />
          <Text style={[styles.tabText, activeTab === 'identity' && styles.tabTextActive]}>
            CNIC Identity
          </Text>
          {isIdApproved && (
            <View style={styles.verifiedDot} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'education' && styles.tabButtonActive]}
          onPress={() => setActiveTab('education')}
        >
          <Ionicons
            name={isEduApproved ? 'school' : 'school-outline'}
            size={16}
            color={activeTab === 'education' ? Colors.magenta[400] : Colors.slate[400]}
          />
          <Text style={[styles.tabText, activeTab === 'education' && styles.tabTextActive]}>
            Education Degree
          </Text>
          {isEduApproved && (
            <View style={styles.verifiedDot} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 80, 100) }]}>
        {/* Session Expired Re-auth Prompt */}
        {sessionExpired && (
          <Card style={styles.sessionExpiredCard}>
            <View style={styles.sessionExpiredHeader}>
              <Ionicons name="log-in-outline" size={24} color={Colors.rose[400]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sessionExpiredTitle}>Session Expired / سیشن ختم ہوگیا</Text>
                <Text style={styles.sessionExpiredSubtitle}>
                  Your authentication session has expired. Please sign in again with your email and password to submit verification documents.
                </Text>
              </View>
            </View>
            <Button
              title="Sign In Again / دوبارہ لاگ ان کریں"
              variant="magenta"
              size="md"
              onPress={async () => {
                await logout();
                navigation.navigate('Login');
              }}
              style={{ marginTop: 12 }}
            />
          </Card>
        )}

        {/* IDENTITY TAB CONTENT */}
        {activeTab === 'identity' && (
          <View>
            {/* Status Card */}
            <Card style={styles.statusCard}>
              <View style={styles.statusHeader}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name={isIdApproved ? 'shield-checkmark' : isIdPending ? 'time' : 'shield-outline'}
                    size={26}
                    color={isIdApproved ? Colors.emerald[400] : isIdPending ? Colors.gold[400] : Colors.magenta[400]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>
                    {isIdApproved
                      ? 'Identity Verified Account'
                      : isIdPending
                      ? 'Verification Under Review'
                      : isIdRejected
                      ? 'Verification Needs Re-submission'
                      : 'Submit CNIC & Live Selfie'}
                  </Text>
                  <Text style={styles.statusSubtitle}>
                    {isIdApproved
                      ? 'Your account holds the Green Trust Badge. Your date of birth and marital status are securely locked.'
                      : isIdPending
                      ? 'Admin is auditing your CNIC and live selfie (usually within a few hours).'
                      : isIdRejected
                      ? `Reason: ${identity?.rejection_reason || 'Document unclear'}. Please re-upload clear photos.`
                      : 'CNIC verification gives you verified credibility and lets you send proposals.'}
                  </Text>
                </View>
              </View>
              {isEligibleForCnicCredit && (
                <View style={styles.creditPromoBox}>
                  <Ionicons name="ticket-outline" size={16} color={Colors.amber[300]} />
                  <Text style={styles.creditPromoText}>
                    Verify your CNIC &amp; live selfie to earn {freeCnicCreditAmount} Free Contact Unlock Credit upon approval.
                  </Text>
                </View>
              )}
            </Card>

            {/* If not approved and not pending, or rejected, show upload form */}
            {(!isIdApproved && !isIdPending) || isIdRejected ? (
              <View style={styles.uploadSection}>
                {/* 100% Privacy & Confidentiality Guarantee Banner */}
                <Card style={styles.privacyCard}>
                  <View style={styles.privacyCardHeader}>
                    <View style={styles.privacyIconCircle}>
                      <Ionicons name="shield-checkmark" size={20} color={Colors.emerald[400]} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.privacyCardTitle}>
                        100% Confidential & Secure / مکمل رازداری کی ضمانت
                      </Text>
                      <Text style={styles.privacyCardUrdu}>
                        آپ کا شناختی کارڈ (CNIC) اور لائیو تصویر مکمل طور پر محفوظ اور پرائیویٹ رکھی جاتی ہے۔ یہ دستاویزات کسی بھی دوسرے صارف، امیدوار یا عوام کے ساتھ ہرگز شیئر نہیں کی جائیں گی۔ یہ صرف تصدیق (Verification) کے لیے ایڈمن ٹیم کے پاس محفوظ رہتی ہیں تاکہ جعلی پروفائلز کا سدِباب ہو سکے۔
                      </Text>
                      <Text style={styles.privacyCardEnglish}>
                        Your CNIC / NICOP / Overseas Passport documents and live selfie are strictly encrypted. They will NEVER be displayed on your profile or shared with other candidates. Used solely for one-time admin verification.
                      </Text>
                    </View>
                  </View>
                </Card>

                {/* Whose CNIC Selector (Candidate vs Parent/Guardian) */}
                <Card style={styles.holderSelectorCard}>
                  <Text style={styles.holderSelectorTitle}>
                    Whose CNIC &amp; Live Selfie? / آپ کس کا شناختی کارڈ جمع کروا رہے ہیں؟
                  </Text>
                  <View style={styles.holderToggleRow}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setHolderType('candidate')}
                      style={[
                        styles.holderOptionBtn,
                        holderType === 'candidate' && styles.holderOptionBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.holderOptionTitle,
                          holderType === 'candidate' && styles.holderOptionTitleActive,
                        ]}
                      >
                        Candidate (Self)
                      </Text>
                      <Text style={styles.holderOptionSub}>امیدوار خود</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setHolderType('guardian')}
                      style={[
                        styles.holderOptionBtn,
                        holderType === 'guardian' && styles.holderOptionBtnGuardianActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.holderOptionTitle,
                          holderType === 'guardian' && styles.holderOptionTitleGuardianActive,
                        ]}
                      >
                        Parent / Guardian
                      </Text>
                      <Text style={styles.holderOptionSub}>والد یا سرپرست</Text>
                    </TouchableOpacity>
                  </View>

                  {holderType === 'guardian' && (
                    <View style={styles.guardianDetailsBox}>
                      <View style={styles.guardianInfoBanner}>
                        <Text style={styles.guardianInfoText}>
                          بیٹی یا امیدوار کی تصویر یا شناختی کارڈ کی ضرورت نہیں۔ والد یا سرپرست اپنا شناختی کارڈ اور اپنی لائیو سیلفی اپ لوڈ کریں۔ منظوری کے بعد Parent / Guardian ID Submitted بیج ظاہر ہوگا۔
                        </Text>
                      </View>

                      <Text style={styles.guardianFieldLabel}>Relationship / رشتہ *</Text>
                      <View style={styles.relationChipsRow}>
                        {GUARDIAN_RELATIONS.map((rel) => {
                          const selected = guardianRelation === rel.key;
                          return (
                            <TouchableOpacity
                              key={rel.key}
                              activeOpacity={0.8}
                              onPress={() => setGuardianRelation(rel.key)}
                              style={[
                                styles.relationChip,
                                selected && styles.relationChipActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.relationChipText,
                                  selected && styles.relationChipTextActive,
                                ]}
                              >
                                {rel.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <Text style={styles.guardianFieldLabel}>Guardian Name (Optional)</Text>
                      <TextInput
                        style={styles.textInput}
                        value={guardianName}
                        onChangeText={setGuardianName}
                        maxLength={120}
                        placeholder="e.g. Muhammad Tariq"
                        placeholderTextColor={Colors.slate[500]}
                      />
                    </View>
                  )}
                </Card>

                <Text style={styles.sectionTitle}>
                  {holderType === 'guardian'
                    ? 'Parent / Guardian ID (CNIC / NICOP / Passport)'
                    : 'Identity Documents (CNIC / NICOP / Passport)'}
                </Text>

                {/* 1. CNIC / NICOP / Passport Front */}
                <DocumentUploadBox
                  label={
                    holderType === 'guardian'
                      ? '1. Guardian CNIC / NICOP / Passport Front *'
                      : '1. CNIC / NICOP / Passport Front *'
                  }
                  hint="Select a clear photo from gallery or camera"
                  icon="card-outline"
                  buttonText="Select ID Front (Gallery / Camera)"
                  image={frontImage}
                  onPress={() => pickImage(setFrontImage, 'ID Front')}
                  onRemove={() => setFrontImage(null)}
                />

                {/* 2. CNIC / NICOP / Passport Back */}
                <DocumentUploadBox
                  label={
                    holderType === 'guardian'
                      ? '2. Guardian CNIC / NICOP / Passport Back *'
                      : '2. CNIC / NICOP / Passport Back (or Info Page) *'
                  }
                  hint="Select a clear photo from gallery or camera"
                  icon="card-outline"
                  buttonText="Select ID Back (Gallery / Camera)"
                  image={backImage}
                  onPress={() => pickImage(setBackImage, 'ID Back')}
                  onRemove={() => setBackImage(null)}
                />

                {/* 3. Live Selfie */}
                <DocumentUploadBox
                  label={
                    holderType === 'guardian'
                      ? '3. Guardian Live Selfie / سرپرست کی لائیو سیلفی *'
                      : '3. Live Selfie / لائیو سیلفی (Clear Face) *'
                  }
                  hint="Direct camera capture only. To guarantee identity safety and prevent duplicate accounts."
                  icon="camera"
                  buttonText="Open Camera & Take Live Selfie"
                  isLiveCamera
                  image={selfieImage}
                  onPress={takeLiveSelfie}
                  onRemove={() => setSelfieImage(null)}
                />

                <Button
                  title="Submit ID / CNIC for Audit"
                  variant="gold"
                  size="lg"
                  loading={submitting}
                  onPress={handleIdentitySubmit}
                  style={{ marginTop: 16 }}
                />
              </View>
            ) : null}
          </View>
        )}

        {/* EDUCATION TAB CONTENT */}
        {activeTab === 'education' && (
          <View>
            {/* Status Card */}
            <Card style={styles.statusCard}>
              <View style={styles.statusHeader}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name={isEduApproved ? 'school' : isEduPending ? 'time' : 'school-outline'}
                    size={26}
                    color={isEduApproved ? Colors.emerald[400] : isEduPending ? Colors.gold[400] : Colors.magenta[400]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>
                    {isEduApproved
                      ? 'Education Verified Badge Active'
                      : isEduPending
                      ? 'Education Under Review'
                      : isEduRejected
                      ? 'Degree Needs Re-submission'
                      : 'Verify Your Degree / تعلیمی سند'}
                  </Text>
                  <Text style={styles.statusSubtitle}>
                    {isEduApproved
                      ? `Degree verified: ${education?.label || 'Degree/Diploma'}. Your education status is locked and authentic.`
                      : isEduPending
                      ? 'Admin is auditing your educational degree/transcript.'
                      : isEduRejected
                      ? `Reason: ${education?.rejection_reason || 'Document unreadable'}. Please re-upload.`
                      : 'Upload your highest degree, diploma, or transcript to earn the verified education badge.'}
                  </Text>
                </View>
              </View>
            </Card>

            {(!isEduApproved && !isEduPending) || isEduRejected ? (
              <View style={styles.uploadSection}>
                <Text style={styles.sectionTitle}>Degree / Certificate Upload</Text>

                {/* Degree Label Input */}
                <Card style={[styles.docBox, { padding: 14 }]}>
                  <Text style={styles.docLabel}>Degree Title / تعلیمی ڈگری کا نام (Optional)</Text>
                  <Text style={styles.docHint}>e.g. BS Computer Science, MBBS, MBA, ACCA, Intermediate</Text>
                  <TextInput
                    style={styles.textInput}
                    value={eduLabel}
                    onChangeText={setEduLabel}
                    placeholder="Enter degree or qualification title"
                    placeholderTextColor={Colors.slate[500]}
                  />
                </Card>

                {/* Degree Document Picker */}
                <DocumentUploadBox
                  label="Degree / Transcript Document / تعلیمی دستاویز *"
                  hint="Select a clear photo or scan of your degree, diploma, or marksheet."
                  icon="document-attach-outline"
                  buttonText="Select Degree Document (Gallery / Camera)"
                  image={eduDoc}
                  onPress={() => pickImage(setEduDoc, 'Education Document')}
                  onRemove={() => setEduDoc(null)}
                />

                <Button
                  title="Submit Degree for Verification"
                  variant="magenta"
                  size="lg"
                  loading={submitting}
                  onPress={handleEducationSubmit}
                  style={{ marginTop: 16 }}
                />
              </View>
            ) : null}
          </View>
        )}

        {/* Privacy Assurance */}
        <View style={styles.privacyNote}>
          <Ionicons name="lock-closed" size={16} color={Colors.slate[400]} />
          <Text style={styles.privacyText}>
            Privacy Guaranteed: Your CNIC, live selfie, and education certificates are strictly accessible only to vetted administration for identity authentication. They are never shared publicly or displayed to other users.
          </Text>
        </View>
      </ScrollView>

      <SuccessPopModal
        visible={successPopup.visible}
        title={successPopup.title}
        subtitle={successPopup.subtitle}
        urduSubtitle={successPopup.urduSubtitle}
        buttonText="Done"
        onClose={() => setSuccessPopup((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}

function DocumentUploadBox({
  label,
  hint,
  icon = 'camera-outline',
  buttonText = 'Tap to Capture or Select Photo',
  isLiveCamera = false,
  image,
  onPress,
  onRemove,
}) {
  return (
    <Card style={styles.docBox}>
      <View style={styles.docHeaderRow}>
        <Text style={styles.docLabel}>{label}</Text>
        {isLiveCamera && (
          <View style={styles.liveCameraBadge}>
            <Ionicons name="videocam" size={12} color={Colors.emerald[400]} />
            <Text style={styles.liveCameraBadgeText}>Live Camera Only</Text>
          </View>
        )}
      </View>
      {hint ? <Text style={styles.docHint}>{hint}</Text> : null}

      {image ? (
        <View style={styles.previewContainer}>
          <Image source={{ uri: image.uri }} style={styles.previewImage} />
          <TouchableOpacity style={styles.removeButton} onPress={onRemove}>
            <Ionicons name="close-circle" size={26} color={Colors.rose[400]} />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={[
            styles.uploadPlaceholder,
            isLiveCamera && styles.uploadPlaceholderLive,
          ]}
          onPress={onPress}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.cameraIconContainer,
              isLiveCamera && styles.cameraIconContainerLive,
            ]}
          >
            <Ionicons
              name={icon}
              size={24}
              color={isLiveCamera ? Colors.emerald[300] : Colors.magenta[400]}
            />
          </View>
          <Text
            style={[
              styles.uploadPlaceholderText,
              isLiveCamera && styles.uploadPlaceholderTextLive,
            ]}
          >
            {buttonText}
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navy[900],
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 6 : 4,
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
  topBarTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.navy[950],
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    position: 'relative',
  },
  tabButtonActive: {
    backgroundColor: Colors.navy[850],
    borderWidth: 1,
    borderColor: Colors.magenta[500],
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.slate[400],
  },
  tabTextActive: {
    color: Colors.brand.purpleDark,
    fontWeight: '800',
  },
  verifiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.emerald[400],
    position: 'absolute',
    top: 6,
    right: 8,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  statusCard: {
    marginBottom: 20,
  },
  sessionExpiredCard: {
    marginBottom: 20,
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  sessionExpiredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sessionExpiredTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.rose[400],
  },
  sessionExpiredSubtitle: {
    fontSize: 12,
    color: Colors.slate[300],
    marginTop: 2,
    lineHeight: 16,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.navy[950],
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  statusSubtitle: {
    fontSize: 12,
    color: Colors.slate[300],
    marginTop: 2,
    lineHeight: 16,
  },
  uploadSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.slate[300],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  docBox: {
    marginBottom: 14,
  },
  docHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  docLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.slate[200],
    flex: 1,
  },
  docHint: {
    fontSize: 11,
    color: Colors.slate[400],
    marginBottom: 10,
    lineHeight: 15,
  },
  textInput: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text.primary,
    marginTop: 4,
  },
  liveCameraBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  liveCameraBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.emerald[400],
    textTransform: 'uppercase',
  },
  uploadPlaceholder: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.navy[750],
    borderRadius: 12,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.navy[950],
    gap: 8,
  },
  uploadPlaceholderLive: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  cameraIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.navy[900],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIconContainerLive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  uploadPlaceholderText: {
    fontSize: 12,
    color: Colors.slate[300],
    fontWeight: '600',
  },
  uploadPlaceholderTextLive: {
    color: Colors.emerald[400],
    fontWeight: '700',
  },
  previewContainer: {
    position: 'relative',
    height: 160,
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.navy[950],
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.navy[800],
  },
  privacyText: {
    fontSize: 11,
    color: Colors.slate[400],
    lineHeight: 16,
    flex: 1,
  },
  privacyCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderWidth: 1,
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  privacyCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  privacyIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  privacyCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.emerald[400],
    marginBottom: 6,
  },
  privacyCardUrdu: {
    fontSize: 12,
    color: Colors.slate[200],
    lineHeight: 20,
    marginBottom: 6,
    textAlign: 'left',
  },
  privacyCardEnglish: {
    fontSize: 10.5,
    color: Colors.slate[400],
    lineHeight: 16,
  },
  creditPromoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: Colors.surface.aboutBg,
    borderWidth: 1,
    borderColor: Colors.surface.aboutBorder,
  },
  creditPromoText: {
    flex: 1,
    fontSize: 12,
    color: Colors.surface.aboutLabel,
    fontWeight: '700',
    lineHeight: 17,
  },
  holderSelectorCard: {
    padding: 14,
    marginBottom: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  holderSelectorTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 10,
  },
  holderToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  holderOptionBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.surface.borderStrong,
    backgroundColor: Colors.surface.card,
    alignItems: 'center',
  },
  holderOptionBtnActive: {
    borderColor: Colors.brand.purple,
    backgroundColor: Colors.surface.header,
  },
  holderOptionBtnGuardianActive: {
    borderColor: '#0B5F73',
    backgroundColor: '#EFF9FA',
  },
  holderOptionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.text.body,
  },
  holderOptionTitleActive: {
    color: Colors.brand.purpleDark,
  },
  holderOptionTitleGuardianActive: {
    color: '#0B5F73',
  },
  holderOptionSub: {
    fontSize: 10.5,
    color: Colors.slate[400],
    marginTop: 2,
  },
  guardianDetailsBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.slate[800],
  },
  guardianInfoBanner: {
    backgroundColor: '#EFF9FA',
    borderColor: '#CBEAF0',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  guardianInfoText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0B5F73',
    lineHeight: 19,
  },
  guardianFieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.slate[300],
    marginBottom: 6,
    marginTop: 4,
  },
  relationChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  relationChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.slate[700],
    backgroundColor: Colors.navy[900],
  },
  relationChipActive: {
    borderColor: '#0B5F73',
    backgroundColor: '#EFF9FA',
  },
  relationChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.text.body,
  },
  relationChipTextActive: {
    color: '#0B5F73',
    fontWeight: '800',
  },
});
