const path = require('node:path');
const preset = require('jest-expo/jest-preset');

const PNPM_ALLOWLIST = '(?!(.pnpm|';
const [storePattern, ...otherPatterns] = preset.transformIgnorePatterns;

if (typeof storePattern !== 'string' || !storePattern.includes(PNPM_ALLOWLIST)) {
  throw new Error('jest-expo transformIgnorePatterns no longer starts with the pnpm allowlist');
}

module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: [path.join(__dirname, 'jest.setup.ts')],
  resolver: require.resolve('react-native-worklets/jest/resolver.js'),
  transformIgnorePatterns: [
    storePattern.replace(PNPM_ALLOWLIST, `${PNPM_ALLOWLIST}use-intl|intl-messageformat|@formatjs|zustand|`),
    ...otherPatterns,
  ],
  moduleNameMapper: {
    '^@/(.*)$': path.join(__dirname, 'src/$1'),
    '^@zoobazar/design-tokens$': path.join(__dirname, '../../packages/design-tokens/src/index.ts'),
  },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.{ts,tsx}'],
};
