import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 34.7: the Check In scan logic has no component test (the suite has no renderer), so the behaviour that must not move is pinned on the source. It was written
// first against `app/(tabs)/checkin.tsx`, then LOGIC was pointed at the hook the logic moved to; both passed.

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const SCREEN = 'app/(tabs)/checkin.tsx';
const LOGIC = 'hooks/use-checkin-scanner.ts';

const logic = stripComments(read(LOGIC));
const screen = stripComments(read(SCREEN));

/** The body of `handleBarcodeScanned` up to its first `await`. */
function guardOf(code: string): string {
  const start = code.indexOf('function handleBarcodeScanned(');
  expect(start).toBeGreaterThan(-1);
  const body = code.slice(start);
  return body.slice(0, body.indexOf('await'));
}

describe('the scan logic is as it was (Story 34.7)', () => {
  it('the three timing constants', () => {
    expect(logic).toContain('const NUDGE_DELAY_MS = 15000;');
    expect(logic).toContain('const FLASH_DURATION_MS = 300;');
    expect(logic).toContain('const SUCCESS_AUTO_DISMISS_MS = 2500;');
    expect(logic).toContain('setTimeout(() => setShowNudge(true), NUDGE_DELAY_MS)');
    expect(logic).toContain('}, FLASH_DURATION_MS);');
    expect(logic).toContain('}, SUCCESS_AUTO_DISMISS_MS);');
  });

  it('the camera is held back by a 400 ms setTimeout inside requestIdleCallback, then the screen is marked ready', () => {
    expect(logic).toMatch(
      /requestIdleCallback\(\(\) => \{\s*timer = setTimeout\(\(\) => \{\s*setCameraReady\(true\);\s*markScreenReady\('checkIn'\);\s*\}, 400\);\s*\}\);/,
    );
    expect(logic).toContain('cancelIdleCallback(task);');
    expect(logic).toMatch(/import \{ markScreenReady \} from '@\/lib\/perfMarks';/);
  });

  it('the processing guard is the first thing handleBarcodeScanned does, before any await', () => {
    const guard = guardOf(logic);
    expect(guard).toContain('if (processingRef.current) return;');
    expect(guard.indexOf('if (processingRef.current) return;')).toBeLessThan(guard.indexOf('processingRef.current = true;'));
    expect(guard).toContain('setValidating(true);');
  });

  it('an offline scan of a charged member shows offline verify, through shouldShowOfflineVerify on the charging context ref', () => {
    expect(logic).toContain('if (shouldShowOfflineVerify(chargingContextRef.current)) {');
    expect(logic).toMatch(/shouldShowOfflineVerify\(chargingContextRef\.current\)\) \{\s*setOfflineVerify\(true\);/);
  });

  it('exactly two haptics: Warning on offline verify, Error on session required', () => {
    expect(logic.match(/Haptics\.\w+(?:\.\w+)?/g)).toEqual([
      'Haptics.notificationAsync',
      'Haptics.NotificationFeedbackType.Warning',
      'Haptics.notificationAsync',
      'Haptics.NotificationFeedbackType.Error',
    ]);
    expect(logic).toMatch(/setOfflineVerify\(true\);\s*void Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Warning\)/);
    expect(logic).toMatch(/setSessionRequired\(true\);\s*void Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Error\)/);
  });

  it('the AppState listener re-requests the camera permission on foreground, and the permission is asked for once on mount', () => {
    expect(logic).toMatch(/AppState\.addEventListener\('change', \(nextState\) => \{\s*if \(nextState === 'active' && permission && !permission\.granted\) \{\s*void requestPermission\(\);/);
    expect(logic).toMatch(/permission\.status === 'undetermined' && permission\.canAskAgain\) \{\s*void requestPermission\(\);/);
  });

  it('focus re-arms the scanner and clears the three overlays that have no dismissing button of their own', () => {
    expect(logic).toMatch(/if \(isFocused\) processingRef\.current = false;/);
    expect(logic).toMatch(/if \(isFocused\) \{\s*setDeniedExpired\(false\);\s*setSessionRequired\(false\);\s*setOfflineVerify\(false\);\s*\}/);
    expect(logic).toContain('if (isFocused && isConnected) void refreshChargingContext();');
  });

  it('the camera is remounted on a measured size', () => {
    expect(logic).toContain('const [cameraSize, setCameraSize] = useState<{ width: number; height: number } | null>(null);');
    expect(logic).toContain('Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1 ? prev : { width, height }');
  });

  it('the handlers keep their effects, and the expired overlay does not call resetScanning', () => {
    expect(logic).toMatch(/function handleClose\(\) \{\s*router\.navigate\('\/'\);/);
    expect(logic).toMatch(/function handlePayNow\(\) \{\s*resetScanning\(\);\s*router\.push\('\/pay-session'\);/);
    expect(logic).toMatch(/function handleOpenSettings\(\) \{\s*void Linking\.openSettings\(\);/);
  });
});

describe('the camera element stays in the screen (Story 34.7)', () => {
  it('scans QR codes only, and is not given a handler while a result shows', () => {
    expect(screen).toContain("barcodeScannerSettings={{ barcodeTypes: ['qr'] }}");
    expect(screen).toContain('onBarcodeScanned={scanner.resultShowing ? undefined : scanner.handleBarcodeScanned}');
    expect(screen).not.toMatch(/barcodeTypes: \[[^\]]*(?:'(?!qr')\w+')/);
  });

  it('keeps a light status bar while focused, once', () => {
    expect(screen.match(/<StatusBar style="light" \/>/g)).toHaveLength(1);
  });
});

// The four components take props only. The directory is enumerated, so a fifth component is covered the day it is added.
const COMPONENTS_DIR = fileURLToPath(new URL('../components/checkin/', import.meta.url));

const FORBIDDEN_IMPORT = /from\s+['"][^'"]*(?:expo-camera|expo-haptics|\/supabase|services\/|offline-sync-context|use-checkin-scanner)[^'"]*['"]|\buseOfflineSync\b/;

/** The reasons a component's source breaks the rule; empty when it is clean. */
function violations(code: string): string[] {
  const body = stripComments(code);
  const found: string[] = [];
  if (FORBIDDEN_IMPORT.test(body)) found.push('imports camera, haptics, sync, service or scan-logic code');
  if (/\bsupabase\b/.test(body)) found.push('mentions supabase');
  return found;
}

const components = () => readdirSync(COMPONENTS_DIR).filter((name) => /\.tsx$/.test(name)).sort();

describe('the Check In components take props only (Story 34.7)', () => {
  it('there are the four the story names, and no other kind of file beside them', () => {
    expect(components()).toEqual(['CheckInHeader.tsx', 'CheckInOverlay.tsx', 'CheckInPermissionFace.tsx', 'ScannerViewfinder.tsx']);
    expect(readdirSync(COMPONENTS_DIR).filter((name) => !/\.tsx$/.test(name))).toEqual([]);
  });

  it.each(components())('%s imports no expo-camera, expo-haptics, sync, service or supabase code', (name) => {
    expect(violations(readFileSync(`${COMPONENTS_DIR}${name}`, 'utf8'))).toEqual([]);
  });

  it('the scan can see a violation (positive control: a component that imports expo-camera fails)', () => {
    expect(violations(`import { CameraView } from 'expo-camera';`)).toHaveLength(1);
    expect(violations(`import * as Haptics from 'expo-haptics';`)).toHaveLength(1);
    expect(violations(`import { useOfflineSync } from '@/lib/offline-sync-context';`)).toHaveLength(1);
    expect(violations(`import { recordCheckIn } from '@/services/checkin';`)).toHaveLength(1);
    expect(violations(`import { supabase } from '@/lib/supabase';`).length).toBeGreaterThan(0);
    // Clean code, including the hooks the components may use.
    expect(violations(`import { useTranslation } from 'react-i18next';\nimport { useTheme } from '@/hooks/use-theme';`)).toEqual([]);
  });
});

describe('Check In is composed from its pieces (Story 34.7)', () => {
  it('the screen holds no scan logic and stays under about 220 lines', () => {
    expect(screen).toContain('useCheckInScanner()');
    expect(screen).toContain('resolveCheckInOverlay(');
    expect(screen).not.toMatch(/services\/|useOfflineSync|expo-haptics|useCameraPermissions|AppState|processingRef/);
    expect(read(SCREEN).split('\n').length).toBeLessThan(220);
  });

  it('the hook holds the scan logic and no JSX', () => {
    expect(logic).not.toMatch(/<\/\w|\/>|StyleSheet/);
  });
});
