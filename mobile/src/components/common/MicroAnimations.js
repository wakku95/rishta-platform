import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Modal, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

/**
 * 1. Shimmer Skeleton Card Loader (Matches the exact redesigned CandidateCard silhouette)
 * Smooth native-driver opacity pulse — zero heavy dependencies, 60fps on all devices.
 */
export function ShimmerCardSkeleton({ count = 3 }) {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.skeletonList}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.skeletonCard}>
          <View style={styles.skeletonTopLine} />
          <View style={styles.skeletonHeader}>
            <View style={styles.skeletonTopRow}>
              <Animated.View style={[styles.bar, { width: 130, height: 11, opacity: pulse }]} />
              <View style={styles.skeletonIcons}>
                <Animated.View style={[styles.iconStub, { opacity: pulse }]} />
                <Animated.View style={[styles.iconStub, { opacity: pulse }]} />
              </View>
            </View>
            <View style={styles.skeletonMainRow}>
              <Animated.View style={[styles.avatarStub, { opacity: pulse }]} />
              <View style={{ flex: 1, gap: 7 }}>
                <Animated.View style={[styles.bar, { width: '72%', height: 16, opacity: pulse }]} />
                <Animated.View style={[styles.bar, { width: '44%', height: 12, opacity: pulse }]} />
              </View>
            </View>
          </View>
          <View style={styles.skeletonBody}>
            <View style={styles.skeletonGrid}>
              <View style={styles.skeletonCell}>
                <Animated.View style={[styles.barLight, { width: 58, height: 10, opacity: pulse }]} />
                <Animated.View style={[styles.bar, { width: '82%', height: 14, opacity: pulse }]} />
              </View>
              <View style={styles.skeletonCell}>
                <Animated.View style={[styles.barLight, { width: 64, height: 10, opacity: pulse }]} />
                <Animated.View style={[styles.bar, { width: '78%', height: 14, opacity: pulse }]} />
              </View>
              <View style={styles.skeletonCell}>
                <Animated.View style={[styles.barLight, { width: 46, height: 10, opacity: pulse }]} />
                <Animated.View style={[styles.bar, { width: '66%', height: 14, opacity: pulse }]} />
              </View>
              <View style={styles.skeletonCell}>
                <Animated.View style={[styles.barLight, { width: 74, height: 10, opacity: pulse }]} />
                <Animated.View style={[styles.bar, { width: '70%', height: 14, opacity: pulse }]} />
              </View>
            </View>
            <Animated.View style={[styles.aboutStub, { opacity: pulse }]} />
            <Animated.View style={[styles.ctaStub, { opacity: pulse }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * 2. Gentle Floating Empty-State Icon Wrapper (±4px slow vertical float)
 */
export function FloatingEmptyIcon({ children, style }) {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -4.5,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 4.5,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  return (
    <Animated.View style={[style, { transform: [{ translateY: floatAnim }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * 3. Smooth Spring Checkmark Success Popup Modal
 * Used when a Proposal is sent or CNIC/Education Verification is submitted.
 */
export function SuccessPopModal({
  visible,
  title = 'Submitted Successfully!',
  subtitle = '',
  urduSubtitle = '',
  buttonText = 'Continue',
  onClose,
}) {
  const scaleAnim = useRef(new Animated.Value(0.35)).current;
  const ringAnim = useRef(new Animated.Value(0.7)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      scaleAnim.setValue(0.35);
      ringAnim.setValue(0.7);
      fadeAnim.setValue(0);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 110,
          useNativeDriver: true,
        }),
        Animated.spring(ringAnim, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, scaleAnim, ringAnim, fadeAnim]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <Animated.View style={[styles.modalCard, { transform: [{ scale: ringAnim }] }]}>
          <Animated.View style={[styles.checkRing, { transform: [{ scale: scaleAnim }] }]}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={38} color="#FFFFFF" />
            </View>
          </Animated.View>

          <Text style={styles.successTitle}>{title}</Text>
          {!!subtitle && <Text style={styles.successSubtitle}>{subtitle}</Text>}
          {!!urduSubtitle && <Text style={styles.successUrdu}>{urduSubtitle}</Text>}

          <TouchableOpacity
            style={styles.doneBtn}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.doneBtnText}>{buttonText}</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  skeletonList: {
    padding: 16,
    paddingTop: 10,
  },
  skeletonCard: {
    backgroundColor: Colors.surface.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    marginBottom: 16,
    overflow: 'hidden',
  },
  skeletonTopLine: {
    height: 4,
    backgroundColor: '#D9C6E8',
  },
  skeletonHeader: {
    backgroundColor: Colors.surface.header,
    paddingHorizontal: 15,
    paddingTop: 11,
    paddingBottom: 13,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EAE0F2',
  },
  skeletonTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonIcons: {
    flexDirection: 'row',
    gap: 5,
  },
  iconStub: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#E5D8F0',
  },
  skeletonMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarStub: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E5D8F0',
  },
  skeletonBody: {
    paddingHorizontal: 15,
    paddingTop: 14,
    paddingBottom: 15,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
    columnGap: 12,
    marginBottom: 14,
  },
  skeletonCell: {
    width: '47%',
    gap: 5,
  },
  bar: {
    borderRadius: 6,
    backgroundColor: '#E5D8F0',
  },
  barLight: {
    borderRadius: 5,
    backgroundColor: '#EFE7F6',
  },
  aboutStub: {
    height: 68,
    borderRadius: 14,
    backgroundColor: '#FFF7DF',
    borderWidth: 1,
    borderColor: '#F3DC94',
    marginBottom: 12,
  },
  ctaStub: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F9DF8C',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(41, 36, 58, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surface.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    paddingHorizontal: 22,
    paddingVertical: 26,
    alignItems: 'center',
    shadowColor: '#6B2F8F',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
  },
  checkRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#ECFDF5',
    borderWidth: 2,
    borderColor: '#C6EBD8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  checkCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 13.5,
    color: Colors.text.body,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 6,
  },
  successUrdu: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.brand.purpleDark,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 10,
  },
  doneBtn: {
    width: '100%',
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.brand.gold,
    borderWidth: 1,
    borderColor: Colors.brand.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  doneBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.brand.goldText,
  },
});
