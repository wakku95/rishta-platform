import React, { useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Share } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import GenderAvatar from '../common/GenderAvatar';
import { useAuth } from '../../contexts/AuthContext';

const URDU_SCRIPT_REGEX = /[\u0600-\u06FF]/;

function formatMaritalStatus(status) {
  switch (status) {
    case 'never_married':
      return 'Never married';
    case 'divorced':
      return 'Divorced';
    case 'widowed':
      return 'Widowed';
    case 'separated':
      return 'Separated';
    case 'married':
      return 'Married (2nd/3rd)';
    default:
      return status || null;
  }
}

function formatManagedBy(managed, isAssisted) {
  if (!managed) return isAssisted ? 'Matchmaker assisted' : 'Family managed';
  switch (String(managed).toLowerCase()) {
    case 'myself':
      return 'Self managed';
    case 'parent':
      return 'Parent managed';
    case 'sibling':
      return 'Sibling managed';
    case 'guardian':
      return 'Guardian managed';
    case 'family':
      return 'Family managed';
    default:
      return `${managed} managed`;
  }
}

/**
 * Redesigned RaabtaNow Mobile Candidate Card
 * Matches the web premium light theme: 4px gradient bar, #F5EFFA soft header,
 * white circular avatar (#D9C6E8 border), right-aligned wrapping badges,
 * clean 2-column details grid, #FFF7DF About box, and #F6C744 gold CTA button.
 */
export default function CandidateCard({
  candidate,
  onPress,
  onToggleShortlist,
  onIgnore,
  isShortlisted = false,
}) {
  const { user, authenticated } = useAuth();
  const bookmarkScale = useRef(new Animated.Value(1)).current;

  const handleShortlistPress = () => {
    Animated.sequence([
      Animated.spring(bookmarkScale, {
        toValue: 1.28,
        friction: 4,
        tension: 180,
        useNativeDriver: true,
      }),
      Animated.spring(bookmarkScale, {
        toValue: 1,
        friction: 5,
        tension: 140,
        useNativeDriver: true,
      }),
    ]).start();
    if (onToggleShortlist) {
      onToggleShortlist(targetCode, isAssisted);
    }
  };

  if (!candidate) return null;

  const displayCode =
    candidate.listing_code ||
    candidate.profile_code ||
    (candidate.id ? `RN-${candidate.id}` : 'RN');

  const isAssisted = !!candidate.listing_code || !!candidate.is_assisted;
  const isIdentityVerified =
    !!candidate.is_identity_verified ||
    !!candidate.verifications?.identity_verified;
  const isGuardianVerified =
    candidate.verifications?.identity_holder_type === 'guardian';
  const isEducationVerified = !!candidate.verifications?.education_verified;

  const targetCode = candidate.profile_code || candidate.listing_code;
  const viewerProfile = user?.profile || null;

  const isSameCity = Boolean(
    authenticated &&
      viewerProfile?.city &&
      candidate.city &&
      String(viewerProfile.city).trim().toLowerCase() ===
        String(candidate.city).trim().toLowerCase()
  );

  const isSameSect = Boolean(
    authenticated &&
      viewerProfile?.sect &&
      candidate.sect &&
      String(viewerProfile.sect).trim().toLowerCase() ===
        String(candidate.sect).trim().toLowerCase()
  );

  const isNewProfile = Boolean(
    candidate.created_at &&
      Date.now() - new Date(candidate.created_at).getTime() <= 14 * 24 * 60 * 60 * 1000
  );

  const locationDisplay = candidate.is_overseas
    ? candidate.location_display ||
      [candidate.city, candidate.country].filter(Boolean).join(', ')
    : candidate.city;

  const headlineText = [
    candidate.age ? `${candidate.age} yrs` : null,
    locationDisplay || null,
  ]
    .filter(Boolean)
    .join(' · ');

  const genderLabel = candidate.gender
    ? String(candidate.gender).toLowerCase() === 'male'
      ? 'Groom'
      : 'Bride'
    : null;

  const managedText = formatManagedBy(candidate.managed_by, isAssisted);
  const heightDisplay =
    candidate.height_formatted || (candidate.height ? `${candidate.height} cm` : null);
  const maritalDisplay = formatMaritalStatus(candidate.marital_status);
  const faithDisplay =
    candidate.religion === 'Islam' && candidate.sect
      ? `${candidate.religion} · ${candidate.sect}`
      : candidate.religion || candidate.sect || null;

  const aboutText = typeof candidate.about === 'string' ? candidate.about.trim() : '';
  const hasAbout = aboutText.length > 0;
  const isUrduAbout = !hasAbout || URDU_SCRIPT_REGEX.test(aboutText);

  const hasAnyBadge =
    isSameCity ||
    isSameSect ||
    isIdentityVerified ||
    isEducationVerified ||
    isAssisted ||
    candidate.is_overseas ||
    isNewProfile;

  const handleShareProfile = async () => {
    try {
      const profileUrl = isAssisted
        ? `https://raabtanow.com/search?code=${encodeURIComponent(String(displayCode))}`
        : `https://raabtanow.com/profiles/${encodeURIComponent(String(displayCode))}`;

      const summaryParts = [
        genderLabel || null,
        candidate.age ? `${candidate.age} yrs` : null,
        locationDisplay || null,
        candidate.education || null,
        candidate.profession || null,
      ].filter(Boolean);

      const message = `RaabtaNow Matrimonial Profile #${displayCode}\n${summaryParts.join(' · ')}\n\nView full biodata: ${profileUrl}`;

      await Share.share({
        title: `RaabtaNow Profile #${displayCode}`,
        message,
      });
    } catch (e) {
      console.warn('Share profile error:', e);
    }
  };

  return (
    <View style={styles.card}>
      {/* 4px Brand Gradient Top Accent Line */}
      <LinearGradient
        colors={['#6B2F8F', '#B4175A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topGradientBar}
      />

      {/* Soft Light Lavender Header (#F5EFFA) */}
      <View style={styles.header}>
        {/* Top Row: #Code · Managed By + Compact Action Icons */}
        <View style={styles.topRow}>
          <Text style={styles.codeMetaText} numberOfLines={1}>
            <Text style={styles.codeBold}>#{displayCode}</Text>
            <Text style={styles.managedText}> · {managedText}</Text>
          </Text>

          <View style={styles.iconActions}>
            <TouchableOpacity
              onPress={handleShareProfile}
              style={styles.iconBtn}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              activeOpacity={0.75}
              accessibilityLabel={`Share profile ${displayCode}`}
            >
              <Ionicons
                name="share-social-outline"
                size={14}
                color={Colors.brand.purple}
              />
            </TouchableOpacity>

            {onToggleShortlist && (
              <Animated.View style={{ transform: [{ scale: bookmarkScale }] }}>
                <TouchableOpacity
                  onPress={handleShortlistPress}
                  style={[styles.iconBtn, isShortlisted && styles.iconBtnShortlisted]}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  activeOpacity={0.75}
                  accessibilityLabel={isShortlisted ? 'Remove from shortlist' : 'Save to shortlist'}
                >
                  <Ionicons
                    name={isShortlisted ? 'bookmark' : 'bookmark-outline'}
                    size={14}
                    color={isShortlisted ? Colors.brand.goldText : Colors.brand.purple}
                  />
                </TouchableOpacity>
              </Animated.View>
            )}

            {onIgnore && (
              <TouchableOpacity
                onPress={() => onIgnore(candidate)}
                style={styles.iconBtn}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                activeOpacity={0.75}
                accessibilityLabel="Not interested or hide profile"
              >
                <Ionicons name="eye-off-outline" size={14} color={Colors.brand.purple} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Main Row: White Circular Avatar + Age/City + Groom/Bride & Right-Aligned Wrapping Badges */}
        <View style={styles.mainHeaderRow}>
          <GenderAvatar
            gender={candidate.gender}
            size={48}
            photoUrl={candidate.photo_url || candidate.avatar}
            circular
            style={styles.avatar}
          />

          <View style={styles.headerTextCol}>
            <Text style={styles.headline} numberOfLines={1}>
              {headlineText || `#${displayCode}`}
            </Text>

            {(genderLabel || hasAnyBadge) && (
              <View style={styles.subBadgeRow}>
                {genderLabel && <Text style={styles.genderText}>{genderLabel}</Text>}

                {hasAnyBadge && (
                  <View style={styles.badgesWrap}>
                    {isSameCity && (
                      <View style={[styles.badgePill, styles.badgePink]}>
                        <Text style={styles.badgePinkText}>Same city</Text>
                      </View>
                    )}
                    {isSameSect && (
                      <View style={[styles.badgePill, styles.badgePink]}>
                        <Text style={styles.badgePinkText}>Same sect</Text>
                      </View>
                    )}
                    {!isSameCity && !isSameSect && isNewProfile && (
                      <View style={[styles.badgePill, styles.badgePink]}>
                        <Text style={styles.badgePinkText}>New profile</Text>
                      </View>
                    )}
                    {isAssisted && (
                      <View style={[styles.badgePill, styles.badgeGold]}>
                        <Text style={styles.badgeGoldText}>Assisted</Text>
                      </View>
                    )}
                    {candidate.is_overseas && (
                      <View style={[styles.badgePill, styles.badgeTeal]}>
                        <Text style={styles.badgeTealText}>Overseas</Text>
                      </View>
                    )}
                    {isIdentityVerified &&
                      (isGuardianVerified ? (
                        <View style={[styles.badgePill, styles.badgeTeal]}>
                          <Ionicons name="people-outline" size={10} color="#0B5F73" />
                          <Text style={styles.badgeTealText}>Guardian ID</Text>
                        </View>
                      ) : (
                        <View style={[styles.badgePill, styles.badgeGreen]}>
                          <Ionicons name="card-outline" size={10} color="#166545" />
                          <Text style={styles.badgeGreenText}>ID Submitted</Text>
                        </View>
                      ))}
                    {isEducationVerified && (
                      <View style={[styles.badgePill, styles.badgePurple]}>
                        <Ionicons name="school-outline" size={10} color="#5B2A82" />
                        <Text style={styles.badgePurpleText}>Education</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Card Body */}
      <View style={styles.body}>
        {/* Clean 2-Column Details Grid (No cluttered boxes) */}
        <View style={styles.detailsGrid}>
          {candidate.education ? (
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>Education</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {candidate.education}
              </Text>
            </View>
          ) : null}

          {candidate.profession ? (
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>Profession</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {candidate.profession}
              </Text>
            </View>
          ) : null}

          {heightDisplay ? (
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>Height</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {heightDisplay}
              </Text>
            </View>
          ) : null}

          {maritalDisplay ? (
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>Marital status</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {maritalDisplay}
              </Text>
            </View>
          ) : null}

          {faithDisplay ? (
            <View style={styles.detailCellFull}>
              <Text style={styles.detailLabel}>Faith and sect</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {faithDisplay}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Compact Warm Cream About Box (#FFF7DF) */}
        <View style={styles.aboutBox}>
          <Text style={styles.aboutLabel}>ABOUT</Text>
          <Text
            style={[styles.aboutText, isUrduAbout && styles.aboutTextUrdu]}
            numberOfLines={2}
          >
            {hasAbout ? aboutText : 'ابھی کچھ نہیں لکھا'}
          </Text>
        </View>

        {/* Primary Gold CTA Button (48px, #F6C744, text #2B1A05) */}
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => onPress && onPress(candidate)}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`View biodata of candidate ${displayCode}`}
        >
          <Text style={styles.ctaButtonText}>View candidate biodata</Text>
          <Ionicons name="arrow-forward" size={16} color={Colors.brand.goldText} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#6B2F8F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.11,
    shadowRadius: 16,
    elevation: 4,
  },
  topGradientBar: {
    height: 4,
    width: '100%',
  },
  header: {
    backgroundColor: Colors.surface.header,
    borderBottomWidth: 1,
    borderBottomColor: '#EAE0F2',
    paddingHorizontal: 15,
    paddingTop: 11,
    paddingBottom: 13,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  codeMetaText: {
    flex: 1,
    fontSize: 12,
    color: Colors.text.muted,
  },
  codeBold: {
    fontWeight: '800',
    color: Colors.brand.purpleDark,
  },
  managedText: {
    fontWeight: '500',
    color: Colors.text.muted,
  },
  iconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnShortlisted: {
    backgroundColor: Colors.brand.gold,
    borderColor: Colors.brand.goldBorder,
  },
  mainHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatar: {
    flexShrink: 0,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  headline: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
    lineHeight: 22,
  },
  subBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 8,
    rowGap: 6,
    marginTop: 4,
  },
  genderText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.text.muted,
  },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginLeft: 'auto',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  badgePink: {
    backgroundColor: Colors.surface.pinkBg,
  },
  badgePinkText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.surface.pinkText,
  },
  badgeGold: {
    backgroundColor: '#FFF7DF',
    borderWidth: 1,
    borderColor: '#F3DC94',
  },
  badgeGoldText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7A5600',
  },
  badgeTeal: {
    backgroundColor: '#EFF9FA',
    borderWidth: 1,
    borderColor: '#CBEAF0',
  },
  badgeTealText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0B5F73',
  },
  badgeGreen: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#C6EBD8',
  },
  badgeGreenText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#166545',
  },
  badgePurple: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
  },
  badgePurpleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#5B2A82',
  },
  body: {
    paddingHorizontal: 15,
    paddingTop: 14,
    paddingBottom: 15,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
    columnGap: 12,
    marginBottom: 14,
  },
  detailCell: {
    width: '47%',
  },
  detailCellFull: {
    width: '100%',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.text.muted,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#231B33',
  },
  aboutBox: {
    minHeight: 74,
    borderRadius: 14,
    backgroundColor: Colors.surface.aboutBg,
    borderWidth: 1,
    borderColor: Colors.surface.aboutBorder,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  aboutLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.surface.aboutLabel,
    marginBottom: 3,
  },
  aboutText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
    color: '#231B33',
  },
  aboutTextUrdu: {
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 22,
  },
  ctaButton: {
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.brand.gold,
    borderWidth: 1,
    borderColor: Colors.brand.goldBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#D9A720',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 2,
  },
  ctaButtonText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.brand.goldText,
  },
});
