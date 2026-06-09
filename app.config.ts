import { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Gymly',
  slug: 'gymly',
  scheme: 'gymly',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.gymly.app',
  },
  android: {
    package: 'com.gymly.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: ['expo-dev-client', '@sentry/react-native'],
  extra: { eas: { projectId: '' } }, // filled later by `eas init` (deferred — needs Expo login)
};

export default config;
