import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Subtle decorative geometric background layer for light-theme screens.
 * Uses pure React Native Views + Ionicons (zero extra dependencies, pointerEvents="none").
 * Low opacity (8-12%) keeps cards, forms, and text crisp and effortless to read.
 */
export default function BackgroundShapes({ variant = 'welcome' }) {
  return (
    <View style={styles.layer} pointerEvents="none">
      {/* Top-right soft lavender circle */}
      <View
        style={[
          styles.circle,
          {
            width: 210,
            height: 210,
            borderRadius: 105,
            backgroundColor: 'rgba(107, 47, 143, 0.065)',
            top: variant === 'welcome' ? -60 : -85,
            right: -65,
          },
        ]}
      />

      {/* Top-left subtle rotated rounded diamond (soft triangle/geometric feel) */}
      <View
        style={[
          styles.diamond,
          {
            width: 110,
            height: 110,
            borderRadius: 24,
            backgroundColor: 'rgba(246, 199, 68, 0.11)',
            top: variant === 'welcome' ? 70 : 35,
            left: -48,
          },
        ]}
      />

      {/* Mid-right soft outlined circle */}
      <View
        style={[
          styles.ring,
          {
            width: 84,
            height: 84,
            borderRadius: 42,
            borderColor: 'rgba(180, 23, 90, 0.11)',
            top: variant === 'welcome' ? 230 : 185,
            right: -24,
          },
        ]}
      />

      {/* Bottom-left soft lavender blob */}
      <View
        style={[
          styles.circle,
          {
            width: 180,
            height: 180,
            borderRadius: 90,
            backgroundColor: 'rgba(233, 223, 242, 0.45)',
            bottom: -65,
            left: -55,
          },
        ]}
      />

      {/* Bottom-right soft warm gold diamond */}
      <View
        style={[
          styles.diamond,
          {
            width: 96,
            height: 96,
            borderRadius: 22,
            backgroundColor: 'rgba(246, 199, 68, 0.10)',
            bottom: 40,
            right: -32,
          },
        ]}
      />

      {/* Subtle outlined floating hearts */}
      <View style={[styles.heartWrap, { top: variant === 'welcome' ? 118 : 76, right: 26 }]}>
        <Ionicons name="heart-outline" size={20} color="rgba(180, 23, 90, 0.16)" />
      </View>
      <View style={[styles.heartWrap, { bottom: 135, left: 22 }]}>
        <Ionicons name="heart-outline" size={16} color="rgba(107, 47, 143, 0.16)" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
  },
  diamond: {
    position: 'absolute',
    transform: [{ rotate: '45deg' }],
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
  heartWrap: {
    position: 'absolute',
  },
});
