const { getSentryExpoConfig } = require('@sentry/react-native/metro');

// Story 14.1: swaps the plain expo/metro-config base for Sentry's wrapper
// (source-map/debug-id injection for error symbolication) -- both
// pre-existing customizations below survive the swap untouched.
const config = getSentryExpoConfig(__dirname);

// expo-sqlite's web implementation (wa-sqlite) ships a .wasm binary that
// Metro doesn't recognize as a bundleable asset by default -- without this,
// `expo start --web` fails to resolve it entirely ("Unable to resolve
// module ./wa-sqlite.wasm"). Web is only used for taking Play Store
// screenshots; the native apps never hit this path.
config.resolver.assetExts.push('wasm');

// pnpm regenerates dangling junctions under node_modules/.ignored on this
// Windows setup (Developer Mode/symlink privileges are incomplete), and
// Metro's FallbackWatcher throws EACCES trying to lstat them. Excluding
// the directory from Metro's crawl avoids the crash entirely.
config.resolver.blockList = [
  /node_modules[\\/]\.ignored([\\/].*)?$/,
  // Story 38.3: packages this app does not use and removed from package.json (expo-symbols, @expo/ui, react-native-gesture-handler). expo-router lists them
  // as optional peers and pnpm still installs them next to it, so without this Metro would bundle them anyway (expo-symbols alone brings a 956 KB Material
  // Symbols font). Blocked, their JavaScript resolves the way it does on an install that never had them: expo-router's own try/catch around each optional
  // require takes the "not installed" path, and a hard import of one would fail the export instead of crashing a phone.
  // Natively they differ: expo-symbols (iOS) and @expo/ui (Android and iOS) are no longer autolinked, but react-native-gesture-handler still IS, on both:
  // react-native-drawer-layout (a dependency of expo-router) requires it as a peer. Its native code is in the build, unused; this app imports none of it.
  // src/lib/hexAndDeadCode.source.test.ts checks these patterns against sample paths and pins the installed gesture handler to the Expo SDK's version.
  /node_modules[\\/](?:expo-symbols|@expo[\\/]ui|react-native-gesture-handler)[\\/]/,
];

// Local Epic 19 QA in Expo Go only (scripts/epic19-qa/start-mobile.sh sets QA_EXPO_GO=1): Expo Go on
// Android cannot import expo-notifications, so swap in a no-op stub. Inert in every real build.
if (process.env.QA_EXPO_GO === '1') {
  const path = require('path');
  const stub = path.resolve(__dirname, '../../scripts/epic19-qa/stubs/expo-notifications.js');
  const upstream = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (moduleName === 'expo-notifications') return { type: 'sourceFile', filePath: stub };
    return (upstream ?? context.resolveRequest)(context, moduleName, platform);
  };
}

module.exports = config;
