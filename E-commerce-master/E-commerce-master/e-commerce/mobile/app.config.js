module.exports = {
  name: 'SafwanShop',
  slug: 'e-commerce',
  version: '0.0.1',
  platforms: ['ios', 'android'],
  ios: {
    bundleIdentifier: 'com.safwanshop',
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.safwanshop',
  },
  extra: {
    eas: {
      projectId: 'f408bfce-cc30-42f6-b8dc-dfba4b31b028',
    },
  },
};
