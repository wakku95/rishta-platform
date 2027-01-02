import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';

export default function Badge({
  label,
  variant = 'default', // 'success', 'gold', 'magenta', 'danger', 'default'
  size = 'sm',
  icon: Icon = null,
  style,
}) {
  const getBadgeColors = () => {
    switch (variant) {
      case 'success':
        return {
          bg: '#ECFDF5',
          border: '#C6EBD8',
          text: '#166545',
        };
      case 'info':
        return {
          bg: '#EFF9FA',
          border: '#CBEAF0',
          text: '#0B5F73',
        };
      case 'gold':
        return {
          bg: '#FFF7DF',
          border: '#F3DC94',
          text: '#7A5600',
        };
      case 'magenta':
        return {
          bg: '#FCE7F0',
          border: '#F7C6DA',
          text: '#9D1450',
        };
      case 'danger':
        return {
          bg: '#FFF1F2',
          border: '#FECDD3',
          text: '#BE123C',
        };
      default:
        return {
          bg: '#F5EFFA',
          border: '#E0D2EC',
          text: '#3D1756',
        };
    }
  };

  const colors = getBadgeColors();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
          paddingVertical: size === 'sm' ? 2 : 4,
          paddingHorizontal: size === 'sm' ? 8 : 10,
        },
        style,
      ]}
    >
      {Icon && <Icon style={{ marginRight: 4 }} />}
      <Text style={[styles.text, { color: colors.text, fontSize: size === 'sm' ? 10 : 12 }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
    flexShrink: 1,
    maxWidth: '100%',
  },
  text: {
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flexShrink: 1,
  },
});
