const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Expo Config Plugin to:
 * 1. Mark screen orientation hardware features as optional (fixes tablet/desktop availability)
 * 2. Remove restricted broad media storage permissions (READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, READ_EXTERNAL_STORAGE)
 *    so the app complies 100% with Google Play's Photo and Video Permissions policy.
 */
const withHardwareFeatures = (config) => {
  return withAndroidManifest(config, (config) => {
    const androidManifest = config.modResults;
    const manifestRoot = androidManifest.manifest || androidManifest;

    if (!manifestRoot.$) {
      manifestRoot.$ = {};
    }

    // Ensure xmlns:tools exists for tools:node="remove"
    if (!manifestRoot.$['xmlns:tools']) {
      manifestRoot.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }

    // 1. Hardware features
    if (!manifestRoot['uses-feature']) {
      manifestRoot['uses-feature'] = [];
    }

    const features = [
      {
        $: {
          'android:name': 'android.hardware.screen.portrait',
          'android:required': 'false',
        },
      },
      {
        $: {
          'android:name': 'android.hardware.screen.landscape',
          'android:required': 'false',
        },
      },
    ];

    for (const item of features) {
      const idx = manifestRoot['uses-feature'].findIndex(
        (f) => f.$ && f.$['android:name'] === item.$['android:name']
      );
      if (idx !== -1) {
        manifestRoot['uses-feature'][idx] = item;
      } else {
        manifestRoot['uses-feature'].push(item);
      }
    }

    // 2. Remove broad media storage permissions to comply with Google Play Photo/Video policy
    if (!manifestRoot['uses-permission']) {
      manifestRoot['uses-permission'] = [];
    }

    const restrictedPermissions = [
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_MEDIA_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ];

    // Remove any existing declarations
    manifestRoot['uses-permission'] = manifestRoot['uses-permission'].filter(
      (p) => !p.$ || !restrictedPermissions.includes(p.$['android:name'])
    );

    // Explicitly add tools:node="remove" so sub-libraries don't merge them in
    for (const perm of restrictedPermissions) {
      manifestRoot['uses-permission'].push({
        $: {
          'android:name': perm,
          'tools:node': 'remove',
        },
      });
    }

    return config;
  });
};

module.exports = withHardwareFeatures;
