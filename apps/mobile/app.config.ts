import { colors } from '@zoobazar/design-tokens';
import type { ExpoConfig } from 'expo/config';

const API_ORIGIN_VARIABLE = 'ZOOBAZAR_API_ORIGIN';
const DEFAULT_API_ORIGIN = 'http://localhost:8080';

function origin(variable: string, fallback: string): string {
  const raw = process.env[variable]?.trim();
  if (raw === undefined || raw === '') return fallback;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`${variable} is not an absolute URL: ${JSON.stringify(raw)}`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${variable} must be http or https, not ${url.protocol}`);
  }
  return url.origin + url.pathname.replace(/\/+$/, '');
}

const config: ExpoConfig = {
  name: 'ZooBazar',
  slug: 'zoobazar',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  scheme: 'zoobazar',
  ios: {
    bundleIdentifier: 'az.zoobazar.app',
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'az.zoobazar.app',
    adaptiveIcon: {
      backgroundColor: colors.orange500,
    },
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        backgroundColor: colors.orange500,
        image: './assets/splash-placeholder.png',
        imageWidth: 200,
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    apiOrigin: origin(API_ORIGIN_VARIABLE, DEFAULT_API_ORIGIN),
  },
};

export default config;
