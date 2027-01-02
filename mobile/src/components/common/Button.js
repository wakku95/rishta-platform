import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, View } from 'react-native';
import { Colors } from '../../constants/colors';

export default function Button({
  title,
  onPress,
  variant = 'primary', // 'primary', 'gold', 'secondary', 'ghost', 'danger'
  size = 'md',        // 'sm', 'md', 'lg'
  disabled = false,
  loading = false,
  isLoading = false,
  icon: Icon = null,
  style,
  textStyle,
}) {
  const isBusy = Boolean(loading || isLoading);
  const flatStyle = StyleSheet.flatten(style) || {};
  const customBg = typeof flatStyle.backgroundColor === 'string' ? flatStyle.backgroundColor.toLowerCase() : null;
  const isCustomDarkBg =
    !disabled &&
    Boolean(customBg) &&
    customBg !== 'transparent' &&
    customBg !== '#ffffff' &&
    customBg !== '#fffdf9' &&
    customBg !== '#f5effa' &&
    customBg !== '#f7f3fa' &&
    customBg !== '#f6c744' &&
    customBg !== '#f5c84c';

  const getBackgroundColor = () => {
    if (disabled) return '#F2EDF7';
    switch (variant) {
      case 'primary':
      case 'gold':
        return Colors.brand.gold;
      case 'brand':
        return Colors.brand.purple;
      case 'secondary':
        return Colors.surface.card;
      case 'danger':
        return Colors.rose[600];
      case 'ghost':
        return 'transparent';
      default:
        return Colors.brand.gold;
    }
  };

  const getTextColor = () => {
    if (disabled) return '#696276';
    if (isCustomDarkBg) return Colors.white;
    switch (variant) {
      case 'primary':
      case 'gold':
        return Colors.brand.goldText;
      case 'secondary':
        return Colors.text.primary;
      case 'ghost':
        return Colors.brand.link;
      case 'brand':
      case 'danger':
      default:
        return Colors.white;
    }
  };

  const getBorderColor = () => {
    if (disabled) return '#DFD8E8';
    switch (variant) {
      case 'primary':
      case 'gold':
        return Colors.brand.goldBorder;
      case 'secondary':
        return '#D8CEE5';
      default:
        return 'transparent';
    }
  };

  const getPadding = () => {
    switch (size) {
      case 'sm':
        return { paddingVertical: 8, paddingHorizontal: 14 };
      case 'lg':
        return { paddingVertical: 14, paddingHorizontal: 20 };
      case 'md':
      default:
        return { paddingVertical: 12, paddingHorizontal: 16 };
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'sm':
        return 13;
      case 'lg':
        return 16;
      case 'md':
      default:
        return 15;
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      disabled={disabled || isBusy}
      style={[
        styles.button,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: isCustomDarkBg ? 'transparent' : getBorderColor(),
          borderWidth:
            !isCustomDarkBg && (variant === 'secondary' || variant === 'primary' || variant === 'gold' || disabled)
              ? 1
              : 0,
          opacity: isBusy ? 0.85 : 1,
          ...getPadding(),
        },
        style,
      ]}
    >
      {isBusy ? (
        <View style={styles.contentRow}>
          <ActivityIndicator color={getTextColor()} size="small" />
        </View>
      ) : (
        <View style={styles.contentRow}>
          {Icon && <Icon style={{ marginRight: 6 }} />}
          <Text style={[styles.text, { color: getTextColor(), fontSize: getFontSize() }, textStyle]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '700',
    textAlign: 'center',
  },
});
