import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';

/**
 * Gender-based Avatar component for RaabtaNow candidate profiles.
 * Seamlessly matches the official web platform avatars with graceful fallbacks.
 */
export default function GenderAvatar({
  gender = 'female',
  size = 48,
  photoUrl = null,
  circular = true,
  style,
}) {
  const isMale = String(gender).toLowerCase() === 'male';

  const defaultAvatar = isMale
    ? require('../../../assets/male_avatar.png')
    : require('../../../assets/female_avatar.png');

  const borderRadius = circular ? Math.round(size / 2) : Math.round(size * 0.28);

  return (
    <View
      style={[
        styles.avatarContainer,
        {
          width: size,
          height: size,
          borderRadius,
          borderColor: Colors.surface.borderStrong,
          backgroundColor: Colors.white,
        },
        style,
      ]}
    >
      <Image
        source={photoUrl ? { uri: photoUrl } : defaultAvatar}
        style={{
          width: size - 4,
          height: size - 4,
          borderRadius: Math.max(0, borderRadius - 2),
        }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  avatarContainer: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
