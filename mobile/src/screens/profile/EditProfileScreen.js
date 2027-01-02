import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  BackHandler,
} from 'react-native';
import { Colors } from '../../constants/colors';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { profilesApi } from '../../api/profiles';
import { useAuth } from '../../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Canonical fallback options matching website
const COUNTRIES = [
  { value: 'Pakistan', label: 'Pakistan' },
  { value: 'United Kingdom', label: 'United Kingdom (UK)' },
  { value: 'United States', label: 'United States (USA)' },
  { value: 'Canada', label: 'Canada' },
  { value: 'United Arab Emirates', label: 'United Arab Emirates (UAE)' },
  { value: 'Saudi Arabia', label: 'Saudi Arabia (KSA)' },
  { value: 'Australia', label: 'Australia' },
  { value: 'Qatar', label: 'Qatar' },
  { value: 'Kuwait', label: 'Kuwait' },
  { value: 'Oman', label: 'Oman' },
  { value: 'Bahrain', label: 'Bahrain' },
  { value: 'Germany', label: 'Germany' },
  { value: 'Italy', label: 'Italy' },
  { value: 'Spain', label: 'Spain' },
  { value: 'France', label: 'France' },
  { value: 'Norway', label: 'Norway' },
  { value: 'Ireland', label: 'Ireland' },
  { value: 'Malaysia', label: 'Malaysia' },
  { value: 'Turkey', label: 'Turkey' },
  { value: 'South Africa', label: 'South Africa' },
  { value: 'New Zealand', label: 'New Zealand' },
  { value: 'Other Overseas', label: 'Other Overseas Country' },
];

const CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan',
  'Peshawar', 'Quetta', 'Hyderabad', 'Gujranwala', 'Sialkot', 'Bahawalpur',
  'Sargodha', 'Abbottabad', 'Sukkur', 'Other'
];

const EDUCATIONS = [
  'Matric / O-Level', 'Intermediate / A-Level', 'Diploma',
  "Bachelor's", "Master's", 'MPhil', 'PhD', 'Other'
];

const PROFESSIONS = [
  'Software / IT', 'Engineering', 'Medical / Healthcare', 'Education',
  'Business', 'Finance / Banking', 'Government', 'Law', 'Marketing / Sales',
  'Freelance / Self-employed', 'Skilled Professional', 'Student', 'Homemaker', 'Other'
];

const SECTS = ['Sunni', 'Shia', 'Ahle-Hadith', 'Other', 'Prefer not to say'];

const MARITAL_STATUSES = [
  { value: 'never_married', label: 'Never Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' },
  { value: 'separated', label: 'Separated' },
  { value: 'married', label: 'Married (2nd / 3rd Marriage)' },
];

const MANAGED_BY = [
  { value: 'myself', label: 'Myself (Candidate)' },
  { value: 'parent', label: 'Parent (Father / Mother)' },
  { value: 'sibling', label: 'Brother / Sister' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'family', label: 'Other Family Member' },
];

// Generates height options from 120 cm (3'11") to 220 cm (7'3")
const HEIGHT_OPTIONS = Array.from({ length: 101 }, (_, i) => {
  const cm = 120 + i;
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { value: cm, label: `${feet}'${inches}" (${cm} cm)` };
});

const DOB_MONTHS = [
  { key: '01', label: 'January (01)', short: 'Jan' },
  { key: '02', label: 'February (02)', short: 'Feb' },
  { key: '03', label: 'March (03)', short: 'Mar' },
  { key: '04', label: 'April (04)', short: 'Apr' },
  { key: '05', label: 'May (05)', short: 'May' },
  { key: '06', label: 'June (06)', short: 'Jun' },
  { key: '07', label: 'July (07)', short: 'Jul' },
  { key: '08', label: 'August (08)', short: 'Aug' },
  { key: '09', label: 'September (09)', short: 'Sep' },
  { key: '10', label: 'October (10)', short: 'Oct' },
  { key: '11', label: 'November (11)', short: 'Nov' },
  { key: '12', label: 'December (12)', short: 'Dec' },
];

const getDaysInMonth = (yearStr, monthStr) => {
  const y = parseInt(yearStr, 10) || 2000; // Default leap year when year not chosen yet
  const m = parseInt(monthStr, 10) || 1;
  return new Date(y, m, 0).getDate();
};

const calculateAgeFromDob = (yearStr, monthStr, dayStr) => {
  if (!yearStr || !monthStr || !dayStr) return null;
  const y = parseInt(yearStr, 10);
  const m = parseInt(monthStr, 10);
  const d = parseInt(dayStr, 10);
  const today = new Date();
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }
  return age;
};

export default function EditProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [isExistingProfile, setIsExistingProfile] = useState(false);
  const [isIdentityVerified, setIsIdentityVerified] = useState(false);
  const [isGuardianIdentityVerified, setIsGuardianIdentityVerified] = useState(false);
  const [isEducationVerified, setIsEducationVerified] = useState(false);

  // Form State
  const [gender, setGender] = useState('male');
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [city, setCity] = useState('Lahore');
  const [height, setHeight] = useState(175);
  const [education, setEducation] = useState("Bachelor's");
  const [profession, setProfession] = useState('Software / IT');
  const [religion, setReligion] = useState('Islam');
  const [sect, setSect] = useState('Sunni');
  const [maritalStatus, setMaritalStatus] = useState('never_married');
  const [managedBy, setManagedBy] = useState('myself');
  const [about, setAbout] = useState('');
  const [familyBackground, setFamilyBackground] = useState('');

  // Dropdown modal state for selectors
  const [pickerModal, setPickerModal] = useState({
    visible: false,
    title: '',
    options: [],
    selected: '',
    onSelect: null,
  });

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const res = await profilesApi.getMyProfile();
        const d = res.data || res;
        if (d && (d.id || d.profile_code)) {
          setIsExistingProfile(true);
          setIsIdentityVerified(Boolean(d.verifications?.identity_verified || d.identity_verified || user?.is_identity_verified));
          setIsGuardianIdentityVerified(d.verifications?.identity_holder_type === 'guardian');
          setIsEducationVerified(Boolean(d.verifications?.education_verified || d.education_verified));

          setGender(d.gender || 'male');
          const dobMatch = String(d.date_of_birth || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
          if (dobMatch) {
            setDobYear(dobMatch[1]);
            setDobMonth(dobMatch[2]);
            setDobDay(dobMatch[3]);
          } else {
            setDobYear('');
            setDobMonth('');
            setDobDay('');
          }
          const loadedCountry = d.country || 'Pakistan';
          setCountry(loadedCountry);
          setCity(d.city || (loadedCountry !== 'Pakistan' ? '' : 'Lahore'));
          setHeight(d.height || 175);
          setEducation(d.education || "Bachelor's");
          setProfession(d.profession || 'Software / IT');
          setReligion(d.religion || 'Islam');
          setSect(d.sect || 'Sunni');
          setMaritalStatus(d.marital_status || 'never_married');
          setManagedBy(d.managed_by || 'myself');
          setAbout(d.about || '');
          setFamilyBackground(d.family_background || '');
        }
      } catch (err) {
        // If 404, it's a new profile
        setIsExistingProfile(false);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [user]);

  const openPicker = (title, options, selected, onSelect) => {
    setPickerModal({
      visible: true,
      title,
      options,
      selected,
      onSelect: (val) => {
        onSelect(val);
        setPickerModal((prev) => ({ ...prev, visible: false }));
      },
    });
  };

  // Close dropdown modal on Android hardware Back button
  useEffect(() => {
    if (!pickerModal.visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setPickerModal((prev) => ({ ...prev, visible: false }));
      return true;
    });
    return () => sub.remove();
  }, [pickerModal.visible]);

  const dateOfBirth = dobYear && dobMonth && dobDay ? `${dobYear}-${dobMonth}-${dobDay}` : '';
  const calculatedAge = calculateAgeFromDob(dobYear, dobMonth, dobDay);

  const handleSelectDobMonth = (mKey) => {
    setDobMonth(mKey);
    if (dobDay) {
      const maxD = getDaysInMonth(dobYear, mKey);
      if (parseInt(dobDay, 10) > maxD) {
        setDobDay(String(maxD).padStart(2, '0'));
      }
    }
  };

  const handleSelectDobYear = (yKey) => {
    setDobYear(yKey);
    if (dobDay && dobMonth) {
      const maxD = getDaysInMonth(yKey, dobMonth);
      if (parseInt(dobDay, 10) > maxD) {
        setDobDay(String(maxD).padStart(2, '0'));
      }
    }
  };

  const handleSubmit = async () => {
    if (!dobDay || !dobMonth || !dobYear || !dateOfBirth) {
      Alert.alert(
        'Required Field',
        'Please select your complete Date of Birth (Day, Month, and Year).'
      );
      return;
    }

    if (calculatedAge !== null && (calculatedAge < 18 || calculatedAge > 80)) {
      Alert.alert(
        'Invalid Age',
        calculatedAge < 18
          ? 'You must be at least 18 years of age to create a matrimonial profile.'
          : 'Please select a valid Date of Birth (maximum age is 80 years).'
      );
      return;
    }

    if (!city || city.trim().length < 2) {
      Alert.alert(
        'City Required',
        country === 'Pakistan'
          ? 'Please select your current city.'
          : `Please enter the city where the candidate resides in ${country}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        gender,
        date_of_birth: dateOfBirth,
        country: country || 'Pakistan',
        city: city.trim(),
        height: parseInt(height, 10),
        education,
        profession,
        religion,
        sect: religion === 'Islam' ? sect : null,
        marital_status: maritalStatus,
        managed_by: managedBy,
        about: about.trim(),
        family_background: familyBackground.trim(),
      };

      await profilesApi.saveProfile(payload);
      await refreshUser();
      Alert.alert('Profile Saved', 'Your matrimonial profile has been updated successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to save profile.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const screenTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 12);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { paddingTop: screenTopPadding }]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.magenta[500]} />
        </View>
      </SafeAreaView>
    );
  }

  const heightLabel = HEIGHT_OPTIONS.find((h) => h.value === height)?.label || `${height} cm`;
  const maritalLabel = MARITAL_STATUSES.find((m) => m.value === maritalStatus)?.label || maritalStatus;
  const managedLabel = MANAGED_BY.find((m) => m.value === managedBy)?.label || managedBy;
  const countryLabel = COUNTRIES.find((c) => c.value === country)?.label || country || 'Pakistan';

  const currentYear = new Date().getFullYear();
  const dobYearOptions = Array.from({ length: 63 }, (_, i) => {
    const y = String(currentYear - 18 - i);
    return { key: y, label: y };
  });
  const maxDaysInSelection = getDaysInMonth(dobYear, dobMonth);
  const dobDayOptions = Array.from({ length: maxDaysInSelection }, (_, i) => {
    const d = String(i + 1).padStart(2, '0');
    return { key: d, label: d };
  });
  const selectedMonthObj = DOB_MONTHS.find((m) => m.key === dobMonth);

  return (
    <SafeAreaView style={[styles.container, { paddingTop: screenTopPadding }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.headerTitle}>
            {isExistingProfile ? 'Edit Profile / معلومات تبدیل کریں' : 'Create Profile / نیا بائیوڈیٹا'}
          </Text>
          <Text style={styles.headerSubtitle}>Structured matrimonial details</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 80, 100) }]}
          keyboardShouldPersistTaps="handled"
        >
        {/* Strict Privacy Notice */}
        <View style={styles.privacyBanner}>
          <Ionicons name="shield-checkmark" size={18} color={Colors.cyan[400]} style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.privacyBannerTitle}>Strict Matrimonial Privacy Rules:</Text>
            <Text style={styles.privacyBannerText}>
              RaabtaNow never shows your house address, phone number, or photo publicly. Structured fields (age, height, city, education) are visible to prospective proposals.
            </Text>
          </View>
        </View>

        {/* 1. Basic Demographics */}
        <Text style={styles.sectionHeader}>1. Basic Demographics / بنیادی معلومات</Text>
        <Card style={styles.card}>
          {/* Gender (Locked if profile exists) */}
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Gender / جنس</Text>
              {isExistingProfile && <Text style={styles.lockedBadge}>🔒 Locked</Text>}
            </View>
            <View style={styles.genderOptions}>
              {['male', 'female'].map((g) => {
                const selected = gender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    disabled={isExistingProfile}
                    onPress={() => setGender(g)}
                    style={[
                      styles.genderChip,
                      selected && styles.genderChipSelected,
                      isExistingProfile && styles.disabledChip,
                    ]}
                  >
                    <Ionicons
                      name={g === 'male' ? 'male' : 'female'}
                      size={14}
                      color={selected ? Colors.white : Colors.slate[400]}
                    />
                    <Text style={[styles.genderChipText, selected && styles.genderChipTextSelected]}>
                      {g === 'male' ? 'Male / مرد' : 'Female / خاتون'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {isExistingProfile && (
              <Text style={styles.helperText}>Gender cannot be changed once profile is created.</Text>
            )}
          </View>

          {/* Date of Birth (Locked once profile is created) */}
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Date of Birth / تاریخِ پیدائش</Text>
              {(isExistingProfile || isIdentityVerified) && (
                <Text style={styles.lockedBadge}>
                  {isIdentityVerified ? '🔒 CNIC Verified' : '🔒 Locked'}
                </Text>
              )}
            </View>
            <View style={styles.dobRow}>
              {/* Day */}
              <TouchableOpacity
                disabled={isExistingProfile || isIdentityVerified}
                style={[styles.dobTrigger, (isExistingProfile || isIdentityVerified) && styles.disabledInput]}
                onPress={() =>
                  openPicker(
                    'Select Day / تاریخ منتخب کریں',
                    dobDayOptions,
                    dobDay,
                    (val) => setDobDay(val)
                  )
                }
                accessibilityLabel="Select birth day"
              >
                <Text
                  style={[
                    styles.dobTriggerText,
                    !dobDay && styles.dobPlaceholderText,
                    (isExistingProfile || isIdentityVerified) && styles.disabledText,
                  ]}
                  numberOfLines={1}
                >
                  {dobDay || 'Day'}
                </Text>
                <Ionicons name="chevron-down" size={14} color={Colors.slate[400]} />
              </TouchableOpacity>

              {/* Month */}
              <TouchableOpacity
                disabled={isExistingProfile || isIdentityVerified}
                style={[styles.dobTrigger, styles.dobMonthTrigger, (isExistingProfile || isIdentityVerified) && styles.disabledInput]}
                onPress={() =>
                  openPicker(
                    'Select Month / مہینہ منتخب کریں',
                    DOB_MONTHS.map((m) => ({ key: m.key, label: m.label })),
                    dobMonth,
                    handleSelectDobMonth
                  )
                }
                accessibilityLabel="Select birth month"
              >
                <Text
                  style={[
                    styles.dobTriggerText,
                    !selectedMonthObj && styles.dobPlaceholderText,
                    (isExistingProfile || isIdentityVerified) && styles.disabledText,
                  ]}
                  numberOfLines={1}
                >
                  {selectedMonthObj ? selectedMonthObj.short : 'Month'}
                </Text>
                <Ionicons name="chevron-down" size={14} color={Colors.slate[400]} />
              </TouchableOpacity>

              {/* Year */}
              <TouchableOpacity
                disabled={isExistingProfile || isIdentityVerified}
                style={[styles.dobTrigger, (isExistingProfile || isIdentityVerified) && styles.disabledInput]}
                onPress={() =>
                  openPicker(
                    'Select Year / سال منتخب کریں',
                    dobYearOptions,
                    dobYear,
                    handleSelectDobYear
                  )
                }
                accessibilityLabel="Select birth year"
              >
                <Text
                  style={[
                    styles.dobTriggerText,
                    !dobYear && styles.dobPlaceholderText,
                    (isExistingProfile || isIdentityVerified) && styles.disabledText,
                  ]}
                  numberOfLines={1}
                >
                  {dobYear || 'Year'}
                </Text>
                <Ionicons name="chevron-down" size={14} color={Colors.slate[400]} />
              </TouchableOpacity>
            </View>

            {calculatedAge !== null && (
              <View
                style={[
                  styles.dobPreviewPill,
                  (calculatedAge < 18 || calculatedAge > 80) && styles.dobPreviewPillWarning,
                ]}
              >
                <Ionicons
                  name={calculatedAge >= 18 && calculatedAge <= 80 ? 'checkmark-circle' : 'alert-circle'}
                  size={13}
                  color={calculatedAge >= 18 && calculatedAge <= 80 ? Colors.emerald[400] : Colors.amber[400]}
                />
                <Text
                  style={[
                    styles.dobPreviewText,
                    (calculatedAge < 18 || calculatedAge > 80) && styles.dobPreviewTextWarning,
                  ]}
                >
                  {calculatedAge >= 18 && calculatedAge <= 80
                    ? `${dobDay} ${selectedMonthObj?.short || dobMonth} ${dobYear} • Calculated Age: ${calculatedAge} yrs`
                    : `Calculated Age: ${calculatedAge} yrs (Must be 18 to 80 years)`}
                </Text>
              </View>
            )}

            <Text style={styles.helperText}>
              {isIdentityVerified
                ? 'Date of birth is verified and locked via CNIC identity document.'
                : isExistingProfile
                ? 'Date of birth cannot be changed once profile is created. Contact Support if an administrative correction is required.'
                : 'Must be 18 to 80 years old. DOB is strictly private; only calculated age is shown (locked once saved).'}
            </Text>
          </View>

          {/* Height */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Height / قد</Text>
            <TouchableOpacity
              style={styles.pickerTrigger}
              onPress={() =>
                openPicker(
                  'Select Height / قد منتخب کریں',
                  HEIGHT_OPTIONS.map((h) => ({ key: h.value, label: h.label })),
                  height,
                  (val) => setHeight(val)
                )
              }
            >
              <Text style={styles.pickerTriggerText}>{heightLabel}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />
            </TouchableOpacity>
          </View>

          {/* Marital Status (Locked if Identity verified) */}
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Marital Status / ازدواجی حیثیت</Text>
              {isIdentityVerified && <Text style={styles.lockedBadge}>🔒 CNIC Verified</Text>}
            </View>
            <TouchableOpacity
              disabled={isIdentityVerified}
              style={[styles.pickerTrigger, isIdentityVerified && styles.disabledInput]}
              onPress={() =>
                openPicker(
                  'Marital Status',
                  MARITAL_STATUSES.map((m) => ({ key: m.value, label: m.label })),
                  maritalStatus,
                  (val) => setMaritalStatus(val)
                )
              }
            >
              <Text style={styles.pickerTriggerText}>{maritalLabel}</Text>
              {!isIdentityVerified && <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />}
            </TouchableOpacity>
          </View>
        </Card>

        {/* 2. Location & Faith */}
        <Text style={styles.sectionHeader}>2. Location & Faith / ملک، شہر و مذہب</Text>
        <Card style={styles.card}>
          {/* Country */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Country of Residence / رہائشی ملک</Text>
            <TouchableOpacity
              style={styles.pickerTrigger}
              onPress={() =>
                openPicker(
                  'Select Country / رہائشی ملک',
                  COUNTRIES.map((c) => ({ key: c.value, label: c.label })),
                  country,
                  (val) => {
                    setCountry(val);
                    if (val === 'Pakistan' && !CITIES.includes(city)) {
                      setCity('Lahore');
                    } else if (val !== 'Pakistan' && CITIES.includes(city)) {
                      setCity('');
                    }
                  }
                )
              }
            >
              <Text style={styles.pickerTriggerText}>
                {country !== 'Pakistan' ? `🌍 ${countryLabel}` : countryLabel}
              </Text>
              <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />
            </TouchableOpacity>
            {country !== 'Pakistan' && (
              <Text style={[styles.helperText, { color: Colors.cyan[300] }]}>
                🌍 Overseas Mode: Verify with NICOP/Passport &amp; unlock contact via International WhatsApp + Email OTP.
              </Text>
            )}
          </View>

          {/* City */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>
              {country === 'Pakistan' ? 'Current City / رہائشی شہر' : `City in ${country} / شہر کا نام`}
            </Text>
            {country === 'Pakistan' ? (
              <TouchableOpacity
                style={styles.pickerTrigger}
                onPress={() =>
                  openPicker(
                    'Select City / شہر منتخب کریں',
                    CITIES.map((c) => ({ key: c, label: c })),
                    city,
                    (val) => setCity(val)
                  )
                }
              >
                <Text style={styles.pickerTriggerText}>{city}</Text>
                <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />
              </TouchableOpacity>
            ) : (
              <TextInput
                style={[styles.textArea, { minHeight: 44 }]}
                value={city}
                onChangeText={setCity}
                maxLength={60}
                placeholder="e.g. London, Dubai, Riyadh, Toronto, Houston"
                placeholderTextColor={Colors.slate[500]}
              />
            )}
          </View>

          {/* Sect */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Sect / مسلک</Text>
            <TouchableOpacity
              style={styles.pickerTrigger}
              onPress={() =>
                openPicker(
                  'Select Sect / مسلک',
                  SECTS.map((s) => ({ key: s, label: s })),
                  sect,
                  (val) => setSect(val)
                )
              }
            >
              <Text style={styles.pickerTriggerText}>{sect}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />
            </TouchableOpacity>
          </View>

          {/* Managed By */}
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Profile Managed By / پروفائل کون چلا رہا ہے</Text>
              {isGuardianIdentityVerified && <Text style={styles.lockedBadge}>🔒 Guardian ID</Text>}
            </View>
            <TouchableOpacity
              style={styles.pickerTrigger}
              onPress={() =>
                openPicker(
                  'Profile Managed By',
                  (isGuardianIdentityVerified
                    ? MANAGED_BY.filter((m) => m.value !== 'myself')
                    : MANAGED_BY
                  ).map((m) => ({ key: m.value, label: m.label })),
                  managedBy,
                  (val) => setManagedBy(val)
                )
              }
            >
              <Text style={styles.pickerTriggerText}>{managedLabel}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />
            </TouchableOpacity>
          </View>
        </Card>

        {/* 3. Education & Career */}
        <Text style={styles.sectionHeader}>3. Education & Career / تعلیم و پیشہ</Text>
        <Card style={styles.card}>
          {/* Education (Locked if degree verified) */}
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Highest Qualification / تعلیم</Text>
              {isEducationVerified && <Text style={styles.lockedBadge}>🔒 Degree Verified</Text>}
            </View>
            <TouchableOpacity
              disabled={isEducationVerified}
              style={[styles.pickerTrigger, isEducationVerified && styles.disabledInput]}
              onPress={() =>
                openPicker(
                  'Highest Education',
                  EDUCATIONS.map((e) => ({ key: e, label: e })),
                  education,
                  (val) => setEducation(val)
                )
              }
            >
              <Text style={styles.pickerTriggerText}>{education}</Text>
              {!isEducationVerified && <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />}
            </TouchableOpacity>
          </View>

          {/* Profession */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Profession / پیشہ</Text>
            <TouchableOpacity
              style={styles.pickerTrigger}
              onPress={() =>
                openPicker(
                  'Profession',
                  PROFESSIONS.map((p) => ({ key: p, label: p })),
                  profession,
                  (val) => setProfession(val)
                )
              }
            >
              <Text style={styles.pickerTriggerText}>{profession}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.slate[400]} />
            </TouchableOpacity>
          </View>
        </Card>

        {/* 4. Bio & Family Background */}
        <Text style={styles.sectionHeader}>4. About & Family / تعارف و خاندانی پس منظر</Text>
        <Card style={styles.card}>
          {/* Strict Warning Box */}
          <View style={styles.warningBox}>
            <Ionicons name="alert-circle" size={16} color="#fb7185" />
            <View style={{ flex: 1 }}>
              <Text style={styles.warningBoxTitle}>
                ⚠️ Strict Privacy Rule / ضروری رازداری اصول:
              </Text>
              <Text style={styles.warningBoxText}>
                Do NOT write phone numbers, email addresses, social media links, or exact house numbers. About Candidate is displayed publicly to matches.
              </Text>
              <Text style={styles.warningBoxUrdu} dir="rtl">
                فون نمبر، سوشل میڈیا آئی ڈی یا گھر کا پتہ یہاں مت لکھیں۔ تعارف کا یہ حصہ رشتہ تلاش کرنے والوں کو عوامی طور پر دکھایا جاتا ہے۔
              </Text>
            </View>
          </View>

          {/* About Candidate / Bio */}
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>About Me / Bio (اپنے بارے میں تعارف)</Text>
              <View style={styles.publicBadge}>
                <Ionicons name="globe-outline" size={11} color={Colors.cyan[400]} />
                <Text style={styles.publicBadgeText}>Public / عوامی</Text>
              </View>
            </View>

            {/* Public Display Warning Banner */}
            <View style={styles.publicNoticeCard}>
              <Ionicons name="information-circle" size={16} color={Colors.cyan[400]} style={{ marginTop: 1 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.publicNoticeTitle}>
                  📢 Public Display Notice / عوامی نمائش کا نوٹس:
                </Text>
                <Text style={styles.publicNoticeText}>
                  یہ معلومات (Bio) آپ کے پروفائل کارڈ پر عوامی طور پر تمام رشتہ تلاش کرنے والوں کو دکھائی جائے گی تاکہ وہ آپ کے بارے میں جان سکیں۔ اس میں کوئی ذاتی فون نمبر یا پتہ مت لکھیں۔
                </Text>
                <Text style={styles.publicNoticeSubText}>
                  This info is displayed publicly on your profile card to all matching candidates and families. Do not write contact numbers here.
                </Text>
              </View>
            </View>

            <TextInput
              style={[styles.textArea, { minHeight: 90 }]}
              multiline
              numberOfLines={4}
              value={about}
              onChangeText={setAbout}
              placeholder="Describe personality, values, outlook, and religious practice..."
              placeholderTextColor={Colors.slate[500]}
              textAlignVertical="top"
              maxLength={2000}
            />
            <Text style={styles.charCount}>{about.length} / 2000</Text>
          </View>

          {/* Family Background */}
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Family Background / خاندانی پس منظر</Text>
              <View style={styles.publicBadge}>
                <Ionicons name="globe-outline" size={11} color={Colors.cyan[400]} />
                <Text style={styles.publicBadgeText}>Admin Reviewed</Text>
              </View>
            </View>
            <TextInput
              style={[styles.textArea, { minHeight: 90 }]}
              multiline
              numberOfLines={4}
              value={familyBackground}
              onChangeText={setFamilyBackground}
              placeholder="Describe parents' profession, siblings, family values, and native origin..."
              placeholderTextColor={Colors.slate[500]}
              textAlignVertical="top"
              maxLength={2000}
            />
            <Text style={styles.charCount}>{familyBackground.length} / 2000</Text>
            <Text style={styles.helperText}>
              Displayed publicly on your profile after Admin review. Do NOT write phone numbers, exact house address, or private names. (ایڈمن کی منظوری کے بعد عوامی طور پر دکھایا جائے گا — فون نمبر یا مکمل پتہ مت لکھیں)
            </Text>
          </View>
        </Card>

        {/* Action Button */}
        <Button
          title={submitting ? 'Saving Profile...' : 'Save Profile / محفوظ کریں'}
          variant="primary"
          loading={submitting}
          onPress={handleSubmit}
          style={styles.submitButton}
        />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Simple Options Modal */}
      {pickerModal.visible && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom + 16, 32) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{pickerModal.title}</Text>
              <TouchableOpacity onPress={() => setPickerModal((p) => ({ ...p, visible: false }))}>
                <Ionicons name="close" size={22} color={Colors.text.primary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }}>
              {pickerModal.options.map((opt) => {
                const isSelected = opt.key === pickerModal.selected;
                return (
                  <TouchableOpacity
                    key={String(opt.key)}
                    style={[styles.modalOption, isSelected && styles.modalOptionSelected]}
                    onPress={() => pickerModal.onSelect(opt.key)}
                  >
                    <Text style={[styles.modalOptionText, isSelected && styles.modalOptionTextSelected]}>
                      {opt.label}
                    </Text>
                    {isSelected && <Ionicons name="checkmark" size={18} color={Colors.magenta[400]} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navy[900],
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 6 : 4,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
  },
  backButton: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: Colors.slate[400],
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    borderColor: 'rgba(6, 182, 212, 0.3)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 16,
  },
  privacyBannerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.cyan[300],
  },
  privacyBannerText: {
    fontSize: 11,
    color: Colors.slate[300],
    lineHeight: 16,
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
    letterSpacing: 0.3,
    marginBottom: 8,
    marginTop: 12,
  },
  card: {
    backgroundColor: Colors.navy[850],
    borderColor: Colors.navy[750],
    borderRadius: 14,
    padding: 14,
    gap: 14,
    marginBottom: 12,
  },
  fieldRow: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.slate[200],
  },
  lockedBadge: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#7A5600',
    backgroundColor: '#FFF7DF',
    borderWidth: 1,
    borderColor: '#F3DC94',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  publicBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
  },
  publicBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.cyan[400],
  },
  publicNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    borderColor: 'rgba(6, 182, 212, 0.3)',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 8,
    marginBottom: 4,
  },
  publicNoticeTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.cyan[300],
  },
  publicNoticeText: {
    fontSize: 11,
    color: Colors.slate[200],
    lineHeight: 16,
    marginTop: 2,
  },
  publicNoticeSubText: {
    fontSize: 10,
    color: Colors.slate[400],
    lineHeight: 14,
    marginTop: 3,
  },
  input: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.text.primary,
    fontSize: 14,
  },
  disabledInput: {
    backgroundColor: '#F2EDF7',
    borderColor: '#DFD8E8',
    color: '#696276',
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface.card,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  pickerTriggerText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  dobRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dobTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface.card,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 11,
    minWidth: 0,
  },
  dobMonthTrigger: {
    flex: 1.15,
  },
  dobTriggerText: {
    color: Colors.text.primary,
    fontSize: 13.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  dobPlaceholderText: {
    color: Colors.slate[500],
    fontWeight: '500',
  },
  disabledText: {
    color: Colors.slate[400],
  },
  dobPreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 2,
  },
  dobPreviewPillWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  dobPreviewText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.emerald[300],
    flex: 1,
  },
  dobPreviewTextWarning: {
    color: Colors.amber[300],
  },
  helperText: {
    fontSize: 10,
    color: Colors.slate[400],
    lineHeight: 14,
  },
  genderOptions: {
    flexDirection: 'row',
    gap: 10,
  },
  genderChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.slate[700],
  },
  genderChipSelected: {
    backgroundColor: Colors.magenta[600],
    borderColor: Colors.magenta[500],
  },
  disabledChip: {
    opacity: 0.6,
  },
  genderChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.slate[300],
  },
  genderChipTextSelected: {
    color: Colors.white,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.rose[100],
    borderColor: Colors.rose[200],
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  warningBoxTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.rose[700],
  },
  warningBoxText: {
    fontSize: 11,
    color: Colors.text.body,
    lineHeight: 16,
    marginTop: 2,
  },
  warningBoxUrdu: {
    fontSize: 11.5,
    color: Colors.rose[700],
    lineHeight: 18,
    textAlign: 'right',
    marginTop: 4,
  },
  textArea: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 10,
    padding: 12,
    color: Colors.text.primary,
    fontSize: 14,
  },
  charCount: {
    fontSize: 10,
    color: Colors.slate[400],
    textAlign: 'right',
  },
  submitButton: {
    marginTop: 8,
    marginBottom: 20,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
    zIndex: 100,
  },
  modalContent: {
    backgroundColor: Colors.navy[900],
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.slate[750] || '#334155',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surface.border,
  },
  modalOptionSelected: {
    backgroundColor: 'rgba(225, 29, 116, 0.1)',
    borderRadius: 8,
  },
  modalOptionText: {
    fontSize: 13,
    color: Colors.slate[300],
  },
  modalOptionTextSelected: {
    color: Colors.magenta[400],
    fontWeight: '800',
  },
});
