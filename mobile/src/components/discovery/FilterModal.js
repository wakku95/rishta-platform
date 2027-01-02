import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  TextInput,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { Colors } from '../../constants/colors';
import Button from '../common/Button';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const COUNTRIES = [
  { label: 'All Countries', value: '' },
  { label: 'Pakistan Only', value: 'Pakistan' },
  { label: '🌍 All Overseas', value: 'overseas' },
  { label: 'United Kingdom (UK)', value: 'United Kingdom' },
  { label: 'United States (USA)', value: 'United States' },
  { label: 'Canada', value: 'Canada' },
  { label: 'UAE (Dubai/Abu Dhabi)', value: 'United Arab Emirates' },
  { label: 'Saudi Arabia (KSA)', value: 'Saudi Arabia' },
  { label: 'Australia', value: 'Australia' },
  { label: 'Qatar', value: 'Qatar' },
  { label: 'Kuwait', value: 'Kuwait' },
  { label: 'Oman', value: 'Oman' },
  { label: 'Bahrain', value: 'Bahrain' },
  { label: 'Germany', value: 'Germany' },
  { label: 'Italy', value: 'Italy' },
  { label: 'Malaysia', value: 'Malaysia' },
  { label: 'Turkey', value: 'Turkey' },
  { label: 'Other Overseas', value: 'Other Overseas' },
];

const CITIES = [
  'All',
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Gujranwala',
  'Sialkot',
  'Hyderabad',
  'Quetta',
  'Bahawalpur',
  'Sargodha',
  'Abbottabad',
  'Sukkur',
];

const RELIGIONS = [
  { label: 'Any Religion', value: '' },
  { label: 'Islam', value: 'Islam' },
  { label: 'Christianity', value: 'Christianity' },
  { label: 'Hinduism', value: 'Hinduism' },
  { label: 'Sikhism', value: 'Sikhism' },
  { label: 'Other', value: 'Other' },
];

const SECTS = ['All', 'Sunni', 'Shia', 'Ahle-Hadith', 'Other', 'Prefer not to say'];

const EDUCATIONS = [
  { label: 'Any Education', value: '' },
  { label: 'Matric / O-Level', value: 'Matric / O-Level' },
  { label: 'Intermediate / A-Level', value: 'Intermediate / A-Level' },
  { label: 'Diploma', value: 'Diploma' },
  { label: "Bachelor's", value: "Bachelor's" },
  { label: "Master's", value: "Master's" },
  { label: 'MPhil', value: 'MPhil' },
  { label: 'PhD', value: 'PhD' },
];

const PROFESSIONS = [
  { label: 'Any Profession', value: '' },
  { label: 'Software / IT', value: 'Software / IT' },
  { label: 'Engineering', value: 'Engineering' },
  { label: 'Medical / Healthcare', value: 'Medical / Healthcare' },
  { label: 'Education', value: 'Education' },
  { label: 'Business', value: 'Business' },
  { label: 'Finance / Banking', value: 'Finance / Banking' },
  { label: 'Government', value: 'Government' },
  { label: 'Law', value: 'Law' },
  { label: 'Marketing / Sales', value: 'Marketing / Sales' },
  { label: 'Freelance / Self-employed', value: 'Freelance / Self-employed' },
  { label: 'Skilled Professional', value: 'Skilled Professional' },
  { label: 'Student', value: 'Student' },
  { label: 'Homemaker', value: 'Homemaker' },
  { label: 'Retired', value: 'Retired' },
  { label: 'Other', value: 'Other' },
];

const MARITAL_STATUSES = [
  { label: 'All', value: '' },
  { label: 'Never Married (غیر شادی شدہ)', value: 'never_married' },
  { label: 'Divorced (طلاق یافتہ)', value: 'divorced' },
  { label: 'Widowed (بیوہ / رنڈوا)', value: 'widowed' },
  { label: 'Separated (علیحدگی)', value: 'separated' },
  { label: 'Married (2nd / 3rd Marriage)', value: 'married' },
];

export default function FilterModal({
  visible,
  onClose,
  initialFilters = {},
  onApply,
  onReset,
}) {
  const insets = useSafeAreaInsets();
  const [profileCode, setProfileCode] = useState(initialFilters.profile_code || '');
  const [gender, setGender] = useState(initialFilters.gender || '');
  const [country, setCountry] = useState(initialFilters.country || '');
  const [city, setCity] = useState(initialFilters.city || 'All');
  const [religion, setReligion] = useState(initialFilters.religion || '');
  const [sect, setSect] = useState(initialFilters.sect || 'All');
  const [education, setEducation] = useState(initialFilters.education || '');
  const [profession, setProfession] = useState(initialFilters.profession || '');
  const [maritalStatus, setMaritalStatus] = useState(initialFilters.marital_status || '');
  const [minAge, setMinAge] = useState(initialFilters.min_age ? String(initialFilters.min_age) : '');
  const [maxAge, setMaxAge] = useState(initialFilters.max_age ? String(initialFilters.max_age) : '');

  // Synchronize internal state whenever modal opens or initialFilters change
  useEffect(() => {
    if (visible) {
      setProfileCode(initialFilters.profile_code || '');
      setGender(initialFilters.gender || '');
      setCountry(initialFilters.country || '');
      setCity(initialFilters.city || 'All');
      setReligion(initialFilters.religion || '');
      const s = initialFilters.sect || 'All';
      setSect(s === 'Ahle Hadith' ? 'Ahle-Hadith' : s);
      setEducation(initialFilters.education || '');
      setProfession(initialFilters.profession || '');
      setMaritalStatus(initialFilters.marital_status || '');
      setMinAge(initialFilters.min_age ? String(initialFilters.min_age) : '');
      setMaxAge(initialFilters.max_age ? String(initialFilters.max_age) : '');
    }
  }, [visible, initialFilters]);

  const handleApply = () => {
    const cleanMin = minAge.trim();
    const cleanMax = maxAge.trim();
    const minNum = cleanMin !== '' ? parseInt(cleanMin, 10) : null;
    const maxNum = cleanMax !== '' ? parseInt(cleanMax, 10) : null;

    if (minNum !== null && (Number.isNaN(minNum) || minNum < 18 || minNum > 80)) {
      Alert.alert('Invalid Minimum Age', 'Minimum age must be between 18 and 80 years.');
      return;
    }
    if (maxNum !== null && (Number.isNaN(maxNum) || maxNum < 18 || maxNum > 80)) {
      Alert.alert('Invalid Maximum Age', 'Maximum age must be between 18 and 80 years.');
      return;
    }
    if (minNum !== null && maxNum !== null && maxNum < minNum) {
      Alert.alert('Invalid Age Range', 'Maximum age must be greater than or equal to Minimum age.');
      return;
    }

    const filters = {};
    const cleanCode = profileCode.trim().replace(/^#+/, '');
    if (cleanCode) filters.profile_code = cleanCode;
    if (gender) filters.gender = gender;
    if (country) filters.country = country;
    if (city && city !== 'All' && city.trim() !== '') filters.city = city.trim();
    if (religion) filters.religion = religion;
    if ((!religion || religion === 'Islam') && sect && sect !== 'All') {
      filters.sect = sect === 'Ahle Hadith' ? 'Ahle-Hadith' : sect;
    }
    if (education) filters.education = education;
    if (profession) filters.profession = profession;
    if (maritalStatus && !(gender === 'female' && maritalStatus === 'married')) {
      filters.marital_status = maritalStatus;
    }
    if (minNum !== null) filters.min_age = String(minNum);
    if (maxNum !== null) filters.max_age = String(maxNum);

    onApply(filters);
    onClose();
  };

  const handleReset = () => {
    setProfileCode('');
    setGender('');
    setCountry('');
    setCity('All');
    setReligion('');
    setSect('All');
    setEducation('');
    setProfession('');
    setMaritalStatus('');
    setMinAge('');
    setMaxAge('');
    if (onReset) onReset();
    onClose();
  };

  const modalTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 16);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { paddingTop: modalTopPadding }]}>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

        {/* Modal Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Filter Profiles / فلٹرز</Text>
          <TouchableOpacity onPress={handleReset}>
            <Text style={styles.resetText}>Reset All</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={[styles.scrollBody, { paddingBottom: Math.max(insets.bottom + 80, 100) }]}
            keyboardShouldPersistTaps="handled"
          >
          {/* Search by Profile Code */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Search Profile Code / نمبر سے تلاش</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="search-outline" size={18} color={Colors.slate[400]} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.input}
                placeholder="e.g. RK-7F4K92"
                placeholderTextColor={Colors.slate[500]}
                value={profileCode}
                onChangeText={setProfileCode}
                autoCapitalize="characters"
              />
              {profileCode ? (
                <TouchableOpacity onPress={() => setProfileCode('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.slate[400]} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {/* Looking For Gender */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Looking For / رشتہ کی تلاش</Text>
            <View style={styles.pillRow}>
              {[
                { label: 'All Rishtay', value: '' },
                { label: 'Bride (دلہن / Female)', value: 'female' },
                { label: 'Groom (دلہا / Male)', value: 'male' },
              ].map((item) => {
                const active = gender === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      setGender(item.value);
                      if (item.value === 'female' && maritalStatus === 'married') {
                        setMaritalStatus('');
                      }
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Age Range */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Age Range / عمر کی حد (Years)</Text>
            <View style={styles.ageRow}>
              <View style={styles.ageInputBox}>
                <Text style={styles.ageLabel}>Min Age</Text>
                <TextInput
                  style={styles.ageInput}
                  placeholder="20"
                  placeholderTextColor={Colors.slate[500]}
                  keyboardType="numeric"
                  maxLength={2}
                  value={minAge}
                  onChangeText={setMinAge}
                />
              </View>
              <Text style={styles.ageDivider}>to</Text>
              <View style={styles.ageInputBox}>
                <Text style={styles.ageLabel}>Max Age</Text>
                <TextInput
                  style={styles.ageInput}
                  placeholder="45"
                  placeholderTextColor={Colors.slate[500]}
                  keyboardType="numeric"
                  maxLength={2}
                  value={maxAge}
                  onChangeText={setMaxAge}
                />
              </View>
            </View>
          </View>

          {/* Country / Residence */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Country / رہائشی ملک</Text>
            <View style={styles.pillWrap}>
              {COUNTRIES.map((item) => {
                const active = country === item.value;
                return (
                  <TouchableOpacity
                    key={item.value || 'all_countries'}
                    style={[styles.smallChip, active && styles.smallChipActive]}
                    onPress={() => {
                      setCountry(item.value);
                      setCity(item.value && item.value !== 'Pakistan' ? '' : 'All');
                    }}
                  >
                    <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* City / Location */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              {(!country || country === 'Pakistan') ? 'City / شہر' : 'Overseas City (Optional) / بیرونِ ملک شہر'}
            </Text>
            {(!country || country === 'Pakistan') ? (
              <View style={styles.pillWrap}>
                {CITIES.map((c) => {
                  const active = (city === c) || (!city && c === 'All');
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.smallChip, active && styles.smallChipActive]}
                      onPress={() => setCity(c)}
                    >
                      <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={styles.inputContainer}>
                <Ionicons name="globe-outline" size={18} color={Colors.cyan[400]} style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. London, Dubai, Riyadh, Toronto"
                  placeholderTextColor={Colors.slate[500]}
                  value={city === 'All' ? '' : city}
                  onChangeText={setCity}
                />
                {city && city !== 'All' ? (
                  <TouchableOpacity onPress={() => setCity('')}>
                    <Ionicons name="close-circle" size={18} color={Colors.slate[400]} />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>

          {/* Religion */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Religion / مذہب</Text>
            <View style={styles.pillWrap}>
              {RELIGIONS.map((r) => {
                const active = religion === r.value;
                return (
                  <TouchableOpacity
                    key={r.value || 'any_religion'}
                    style={[styles.smallChip, active && styles.smallChipActive]}
                    onPress={() => {
                      setReligion(r.value);
                      if (r.value && r.value !== 'Islam') {
                        setSect('All');
                      }
                    }}
                  >
                    <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Sect (Shown for Any Religion or Islam) */}
          {(!religion || religion === 'Islam') && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Sect / مسلک</Text>
              <View style={styles.pillWrap}>
                {SECTS.map((s) => {
                  const active = (sect === s) || (!sect && s === 'All') || (s === 'Ahle-Hadith' && sect === 'Ahle Hadith');
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[styles.smallChip, active && styles.smallChipActive]}
                      onPress={() => setSect(s)}
                    >
                      <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                        {s === 'Ahle-Hadith' ? 'Ahle-Hadith / اہل حدیث' : s}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Minimum Education */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Minimum Education / کم از کم تعلیم</Text>
            <View style={styles.pillWrap}>
              {EDUCATIONS.map((edu) => {
                const active = education === edu.value;
                return (
                  <TouchableOpacity
                    key={edu.value || 'any_edu'}
                    style={[styles.smallChip, active && styles.smallChipActive]}
                    onPress={() => setEducation(edu.value)}
                  >
                    <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                      {edu.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Profession */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Profession / پیشہ</Text>
            <View style={styles.pillWrap}>
              {PROFESSIONS.map((prof) => {
                const active = profession === prof.value;
                return (
                  <TouchableOpacity
                    key={prof.value || 'any_prof'}
                    style={[styles.smallChip, active && styles.smallChipActive]}
                    onPress={() => setProfession(prof.value)}
                  >
                    <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                      {prof.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Marital Status */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Marital Status / ازدواجی حیثیت</Text>
            <View style={styles.pillWrap}>
              {MARITAL_STATUSES.filter((m) => !(gender === 'female' && m.value === 'married')).map((m) => {
                const active = maritalStatus === m.value;
                return (
                  <TouchableOpacity
                    key={m.value || 'any_marital'}
                    style={[styles.smallChip, active && styles.smallChipActive]}
                    onPress={() => setMaritalStatus(m.value)}
                  >
                    <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>

        {/* Modal Bottom Sticky CTA */}
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button
            title="Apply Filters / فلٹرز لاگو کریں"
            variant="primary"
            size="lg"
            onPress={handleApply}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface.canvas,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surface.border,
  },
  closeBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.rose[600],
  },
  scrollBody: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 22,
  },
  sectionLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.text.heading,
    marginBottom: 10,
    letterSpacing: 0.2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface.card,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  input: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: 14.5,
    fontWeight: '500',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.surface.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.surface.borderStrong,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: Colors.brand.purple,
    borderColor: Colors.brand.purple,
  },
  chipText: {
    fontSize: 12.5,
    color: Colors.text.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  chipTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },
  ageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ageInputBox: {
    flex: 1,
    backgroundColor: Colors.surface.card,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  ageLabel: {
    fontSize: 10.5,
    color: Colors.text.secondary,
    marginBottom: 4,
    fontWeight: '600',
  },
  ageInput: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '700',
    padding: 0,
  },
  ageDivider: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallChip: {
    paddingVertical: 7,
    paddingHorizontal: 13,
    backgroundColor: Colors.surface.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.surface.borderStrong,
  },
  smallChipActive: {
    backgroundColor: Colors.brand.purple,
    borderColor: Colors.brand.purple,
  },
  smallChipText: {
    fontSize: 12.5,
    color: Colors.text.body,
    fontWeight: '600',
  },
  smallChipTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },
  bottomBar: {
    padding: 16,
    backgroundColor: Colors.surface.card,
    borderTopWidth: 1,
    borderTopColor: Colors.surface.border,
  },
});
