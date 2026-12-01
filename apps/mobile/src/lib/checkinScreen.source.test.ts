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
    // Story 34.9: the 2500 literal moved into the default branch of `successDismissMs` (lib/checkinView.ts); the pin follows it.
    expect(stripComments(read('lib/checkinView.ts'))).toMatch(/export function successDismissMs\(screenReaderOn: boolean\): number \{\s*if \(screenReaderOn\) return 5000;\s*return 2500;\s*\}/);
    expect(logic).not.toContain('2500');
    expect(logic).toContain('setTimeout(() => setShowNudge(true), NUDGE_DELAY_MS)');
    expect(logic).toContain('}, FLASH_DURATION_MS);');
    expect(logic).toContain('}, successDismissMs(screenReaderOnRef.current));');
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
    // Story 34.8 extends this one: a rejected openSettings() is handled (the effect, opening the settings, is the same).
    expect(logic).toMatch(/function handleOpenSettings\(\) \{\s*void openSettingsSafely\(\(\) => Linking\.openSettings\(\)\);/);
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
  it('there are the four the story names plus the overlay button (Story 34.8), and no other kind of file beside them', () => {
    expect(components()).toEqual(['CheckInHeader.tsx', 'CheckInOverlay.tsx', 'CheckInPermissionFace.tsx', 'OverlayButton.tsx', 'ScannerViewfinder.tsx']);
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

// Story 34.8: the redesign's source rules. Unlike the pins above these may be edited by a later story, but never weakened.
const part = (name: string) => stripComments(read(`components/checkin/${name}.tsx`));
const ALL_FILES = ['CheckInHeader', 'CheckInOverlay', 'CheckInPermissionFace', 'OverlayButton', 'ScannerViewfinder'];

describe('Check In is restyled on tokens (Story 34.8)', () => {
  it.each(ALL_FILES)('%s holds no hex literal, no rgba and no emoji or text glyph used as an icon', (name) => {
    const code = part(name);
    expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(code).not.toMatch(/[✓✕⚠🔒]/u);
    expect(code).not.toMatch(/\bINFO_STATUS\b|info-status/);
  });

  it('the screen holds no hex literal and no gym accent: the scanner colours do not follow the gym', () => {
    expect(screen).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(screen).not.toMatch(/useGymAccentColor|useAccent/);
    for (const name of ALL_FILES) expect(part(name), name).not.toMatch(/useGymAccentColor|useAccent|accentFill/);
  });

  it('the brackets pulse through useFinitePulse and the infinite loop is gone', () => {
    const viewfinder = part('ScannerViewfinder');
    expect(viewfinder).toContain("useFinitePulse({ low: PULSES.brackets.low, runKey: 0, active: pulsing })");
    expect(viewfinder).not.toMatch(/Animated\.loop|PULSE_DURATION_MS/);
    expect(viewfinder).toContain('opacity: flash ? 1 : opacity');
    expect(viewfinder).not.toMatch(/flash && \{ borderColor/);
  });

  it('the scan target is 220 with 32 arms, a 3 stroke and the lg radius, and the camera is still decoded in full (no scan-area prop)', () => {
    const viewfinder = part('ScannerViewfinder');
    expect(viewfinder).toContain('const SCAN_TARGET_SIZE = 220;');
    expect(viewfinder).toContain('const CORNER_SIZE = 32;');
    expect(viewfinder).toContain('const CORNER_BORDER_WIDTH = 3;');
    expect(viewfinder).toContain('radiusTokens.lg');
    expect(screen).not.toMatch(/scanArea|rectOfInterest|cropRect/);
  });

  it('the close glyph is the Phosphor x and the title row sits on the scanner scrim in scanner-text', () => {
    const header = part('CheckInHeader');
    expect(header).toContain('<Icon name="x" size="md" color="scanner-text" />');
    expect(header).toContain('colors.scannerScrim');
    expect(header).toContain('colors.scannerText');
    expect(header).toContain('onPress={onClose}');
  });

  it('the offline Banner is a warning under the title row, shown while isConnected is false, with the new key', () => {
    expect(screen).toMatch(/!scanner\.isConnected && \(\s*<View style=\{styles\.banner\}>\s*<Banner tone="warning" message=\{t\('checkin\.offlineBanner'\)\} \/>/);
    expect(screen.indexOf('<CheckInHeader')).toBeLessThan(screen.indexOf('<Banner'));
    expect(logic).toContain('    isConnected,\n');
  });

  it('the scan hook still reads isConnected from the offline sync context and adds no connectivity logic', () => {
    expect(logic.match(/useOfflineSync\(\)/g)).toHaveLength(1);
    expect(logic).not.toMatch(/NetInfo|addEventListener\('(?!change)/);
  });

  it('the overlay is one modal alert for every result, with a live region on Android and no other alert in the Check In files', () => {
    const overlay = part('CheckInOverlay');
    expect(overlay.match(/accessibilityRole="alert"/g)).toHaveLength(1);
    expect(overlay).toContain('accessibilityViewIsModal');
    expect(overlay).toContain('liveRegionProps(overlayPoliteness(kind), Platform.OS)');
    for (const name of ALL_FILES.filter((n) => n !== 'CheckInOverlay')) expect(part(name), name).not.toMatch(/accessibilityRole="alert"|accessibilityRole: 'alert'/);
    expect(screen).not.toMatch(/accessibilityRole/);
  });

  it('the overlay body scrolls so the button is reachable at 200% font scale, and fades in over duration-base', () => {
    const overlay = part('CheckInOverlay');
    expect(overlay).toContain('<ScrollView');
    expect(overlay).toContain('motionDurations.base');
    expect(overlay).toContain("paddingTop: spacingTokens['hero-top']");
  });

  it('the denied face calls openSettings from an outline button in scanner-frame', () => {
    const face = part('CheckInPermissionFace');
    expect(face).toContain('onPress={onOpenSettings}');
    expect(face).toContain('borderColor: colors.scannerFrame');
    expect(face).toContain('name="lock-simple" size="xl"');
  });

  it('the overlay button is on-fill over fill at least 52 high with the control radius', () => {
    const button = part('OverlayButton');
    expect(button).toContain("minHeight: spacingTokens['control-height']");
    expect(button).toContain('borderRadius: radiusTokens.control');
    expect(button).toContain('variant="button"');
  });

  it('PermissionNotice and Check In open the settings through the handler that swallows a rejection', () => {
    expect(stripComments(read('components/ui/PermissionNotice.tsx'))).toContain('void openSettingsSafely(() => Linking.openSettings());');
    expect(logic).toContain('void openSettingsSafely(() => Linking.openSettings());');
    expect(logic).not.toMatch(/void Linking\.openSettings\(\)/);
  });
});

// Story 34.9: labels, modal overlays, announcements, focus and the screen reader timing rule. These pins may be edited by a later story, never weakened.
describe('Check In is announced to a screen reader (Story 34.9)', () => {
  it('the camera container is labelled from the catalogue, the decoration is hidden and the title is a header', () => {
    const viewfinder = part('ScannerViewfinder');
    expect(viewfinder).toContain("accessibilityLabel={t('checkin.a11y.cameraLabel')}");
    expect(viewfinder.match(/\{\.\.\.DECORATION\}/g)).toHaveLength(2);
    expect(viewfinder).toContain("accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants'");
    expect(part('CheckInHeader')).toContain('accessibilityRole="header"');
  });

  it('the permission faces carry labels', () => {
    const face = part('CheckInPermissionFace');
    expect(face).toContain("accessibilityLabel={t('checkin.a11y.permissionPendingLabel')}");
    expect(face).toContain("accessibilityLabel={t('checkin.a11y.permissionDeniedLabel')}");
    expect(face).toContain("accessibilityHint={t('checkin.a11y.openSettingsHint')}");
  });

  it('the reading order is the title row, the offline banner, the camera layer, then the overlay', () => {
    const at = (needle: string) => {
      const index = screen.indexOf(needle);
      expect(index, needle).toBeGreaterThan(-1);
      return index;
    };
    expect(at('<CheckInHeader')).toBeLessThan(at('<Banner'));
    expect(at('<Banner')).toBeLessThan(at('<ScannerViewfinder'));
    expect(at('<ScannerViewfinder')).toBeLessThan(at('<CheckInOverlay'));
    expect(screen).toContain("importantForAccessibility={overlay === 'none' ? 'auto' : 'no-hide-descendants'}");
    // iOS ignores importantForAccessibility, and the overlay's modal flag only hides the overlay's siblings, not the camera label behind it.
    expect(screen).toContain("accessibilityElementsHidden={overlay !== 'none'}");
    expect(screen).toContain('titleRef={scanner.overlayTitleRef}');
    expect(screen).toContain('screenReaderOn={scanner.screenReaderOn}');
  });

  it('the first text of the overlay takes the title ref, and the success overlay is a button only with a screen reader on', () => {
    const overlay = part('CheckInOverlay');
    expect(overlay).toContain('<Text ref={titleRef} variant="title"');
    expect(overlay).toContain('ref={copy.title ? undefined : titleRef}');
    expect(overlay).toContain("const tappable = screenReaderOn && (kind === 'success' || kind === 'success-offline');");
    expect(overlay).toMatch(/\{tappable \? \(\s*<TapSurface/);
  });

  it('every focusable control shows the FocusRing: close and Open settings in scanner-text, the overlay controls in the overlay on-fill', () => {
    expect(part('CheckInHeader')).toContain('<FocusRing visible={focus.focused} radius={radiusTokens.control} color={colors.scannerText} />');
    expect(part('CheckInPermissionFace')).toContain('<FocusRing visible={focus.focused} radius={radiusTokens.control} color={colors.scannerText} />');
    expect(part('OverlayButton')).toContain('<FocusRing visible={focus.focused} radius={radiusTokens.control} color={ringColor} />');
    const overlay = part('CheckInOverlay');
    expect(overlay.match(/<FocusRing /g)).toHaveLength(2);
    expect(overlay).toContain('ringColor={colors.foreground}');
    for (const name of ['CheckInHeader', 'CheckInPermissionFace', 'OverlayButton', 'CheckInOverlay']) {
      expect(part(name).match(/<Pressable/g)?.length ?? 0, name).toBe(part(name).match(/onFocus=\{focus\.onFocus\}/g)?.length ?? 0);
    }
  });

  it('the hook announces through announce and focusElement from lib/a11y, only with a screen reader on, and reads the dismiss delay from successDismissMs', () => {
    expect(logic).toContain("import { announce, focusElement } from '@/lib/a11y';");
    expect(logic).toContain("import { announcementPlan, type CheckinAnnouncementEvent } from '@/lib/checkinAnnouncements';");
    expect(logic).toMatch(/announcementPlan\(\{\s*event: announcementEvent,\s*previous: lastAnnouncedRef\.current,\s*screenReaderOn,\s*overlayShowing,\s*os: Platform\.OS,\s*busy: announcementBusy,\s*\}\)/);
    expect(logic).toContain('const announcementBusy = flash || validating;');
    expect(logic).toContain('lastAnnouncedRef.current = plan.last;');
    expect(logic).toContain('if (plan.speak) announce(t(plan.speak.key, plan.speak.params));');
    expect(logic).toContain('if (plan.focus) focusElement(overlayTitleRef);');
    // The decision itself is pure and table-tested (lib/checkinAnnouncements.test.ts); the hook no longer decides.
    expect(logic).not.toContain('checkinAnnouncement(');
    expect(logic).toContain('const screenReaderOn = useScreenReader(isFocused);');
    expect(logic).toContain('successDismissMs(screenReaderOnRef.current)');
  });

  it('the tap-dismissed overlay clears the success timer, and the frozen timings are untouched', () => {
    expect(logic).toMatch(/setSuccessCheckedInAt\(null\);\s*if \(successTimerRef\.current\) clearTimeout\(successTimerRef\.current\);\s*processingRef\.current = false;/);
    expect(logic).toContain('const NUDGE_DELAY_MS = 15000;');
    expect(logic).toContain('const FLASH_DURATION_MS = 300;');
  });

  it('the screen reader flag is a flag store read at first subscription and re-read on focus (use-screen-reader.ts)', () => {
    const hook = stripComments(read('hooks/use-screen-reader.ts'));
    expect(hook).toContain('createFlagStore({');
    expect(hook).toContain('AccessibilityInfo.isScreenReaderEnabled()');
    expect(hook).toContain("addEventListener('screenReaderChanged', listener)");
    expect(hook).toContain('if (focused) store.refresh();');
  });

  it('haptics: the two call sites are pinned above, and no component calls Haptics at all', () => {
    for (const name of ALL_FILES) expect(part(name), name).not.toMatch(/Haptics\./);
    expect(screen).not.toMatch(/Haptics\./);
    expect(logic.match(/Haptics\./g)).toHaveLength(4);
  });

  it('every new string is a catalogue key: no literal sentence in the Check In files', () => {
    for (const name of ALL_FILES) expect(part(name), name).not.toMatch(/accessibility(Label|Hint)=["'{]['"]?[A-Z]/);
    expect(read('locales/en.json')).toContain('"cameraLabel": "Camera. Point your phone at the QR code at the gym entrance."');
  });
});

// Story 34 closure review (DoD-S4): the Check In files use logical (start/end) style keys, so the screen mirrors in RTL.
describe('Check In style keys are logical (DoD-S4)', () => {
  const PHYSICAL = /\b(left|right|marginLeft|marginRight|paddingLeft|paddingRight|borderLeftWidth|borderRightWidth|borderTopLeftRadius|borderTopRightRadius|borderBottomLeftRadius|borderBottomRightRadius|borderLeftColor|borderRightColor)\s*:/;
  const files = readdirSync(fileURLToPath(new URL('../components/checkin/', import.meta.url)))
    .filter((name) => name.endsWith('.tsx') && !name.includes('.test.'))
    .map((name) => `components/checkin/${name}`);

  it('no physical left/right style key in components/checkin/*.tsx or the Check In screen', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const file of [...files, SCREEN]) expect(stripComments(read(file)), file).not.toMatch(PHYSICAL);
  });
});
