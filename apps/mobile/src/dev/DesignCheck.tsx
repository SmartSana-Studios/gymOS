import { useRef, useState, type ReactNode } from 'react';
import { Animated, Image as NativeImage, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type HostInstance, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppearanceControl } from '@/components/AppearanceControl';
import { AmountText } from '@/components/ui/AmountText';
import { Avatar } from '@/components/ui/Avatar';
import { BackControl } from '@/components/ui/BackControl';
import { Banner } from '@/components/ui/Banner';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { FormFrame } from '@/components/ui/FormFrame';
import { GymLogo } from '@/components/ui/GymLogo';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { ListRow } from '@/components/ui/ListRow';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { PermissionNotice } from '@/components/ui/PermissionNotice';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { StatNumeral } from '@/components/ui/StatNumeral';
import { StatusChip } from '@/components/ui/StatusChip';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import { ToastHost, useToast } from '@/components/ui/Toast';
import { ICON_NAMES, ICON_SIZES, type IconSize } from '@/constants/icons';
import { PULSES } from '@/constants/motion';
import { Spacing } from '@/constants/theme';
import { elevationTokens } from '@/constants/tokens';
import { TYPOGRAPHY_NAMES, typographyTokens } from '@/constants/typography';
import { useAccessibilitySettings } from '@/hooks/use-accessibility-settings';
import { useBoldText } from '@/hooks/use-bold-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AnimatedCountInput, COUNT_INPUT_RESET, useCountUp } from '@/hooks/use-count-up';
import { useFinitePulse } from '@/hooks/use-finite-pulse';
import { useTheme } from '@/hooks/use-theme';
import { boxShadowOf } from '@/lib/cardLook';
import { lowestContrast, normaliseHex, resolveAccent } from '@/lib/accent';
import { ACCENT_FIXTURES, fixtureHex } from '@/lib/accentFixtures';
import { contrastRatio } from '@/lib/color-contrast';
import { announce, fontScaleBand, hitSlopFor } from '@/lib/a11y';
import { blurField, changeField, initialForm, submitForm, submitState, type FormRules } from '@/lib/fieldValidation';
import { spokenAmountFcfa, spokenCountdown, spokenKilograms, spokenRank, spokenWeeksInARow } from '@/lib/spoken';
import { i18n } from '@/lib/i18n';
import { ThemeScope, useScheme, useThemePreference } from '@/lib/theme-context';
import { resolveScheme } from '@/lib/themePreference';
import { STATUS_ROLES, type ResolvedColors, type Scheme, type StatusRole } from '@/lib/themeResolve';

// Story 32.3: the dev-only design check page (not one of the 31 production
// routes). `gymos://dev/design-check` on a development build. It is registered
// in the root Stack only when `__DEV__` is true (app/_layout.tsx). This file
// lives outside the router tree (src/dev); the route file
// app/dev/design-check.tsx requires it only when `__DEV__`, so Metro strips it
// from release bundles, and this screen renders nothing otherwise. Each later Epic 32 story adds its section.
// Story 32.4 adds the theme toggle and the Colour, Status and Elevation
// sections. The toggle forces a scheme for the page through `ThemeScope`; it
// never touches a stored preference. The copy here is English on purpose: the
// page is for the owner's device checks and never ships to a member.

const SAMPLE = 'Hello, GymOS';
const SCHEMES: readonly Scheme[] = ['dark', 'light'];

type Mode = 'device' | Scheme;
const MODES: readonly Mode[] = ['device', 'dark', 'light'];

// Story 38.6: `perf:bundle -- --check` searches the exported release bundle for this string and fails when it is there, which means this page was bundled
// (scripts/perf/budget.mjs, `DESIGN_CHECK_SENTINEL`). Only this file may hold it, and the page draws it and exports it, so that no minifier can drop it while the page is bundled.
export const RELEASE_SENTINEL = 'gymos-dev-only-design-check-page';

/** Colour rows: the role, its colour, and the colour it is measured against. */
const COLOUR_ROWS: readonly {
  name: string;
  pick: (c: ResolvedColors) => string;
  against: (c: ResolvedColors) => string;
}[] = [
  { name: 'surface', pick: (c) => c.surface, against: (c) => c.background },
  { name: 'surface-raised', pick: (c) => c.surfaceRaised, against: (c) => c.background },
  { name: 'text-primary', pick: (c) => c.textPrimary, against: (c) => c.background },
  { name: 'text-secondary', pick: (c) => c.textSecondary, against: (c) => c.background },
  { name: 'text-tertiary', pick: (c) => c.textTertiary, against: (c) => c.background },
  { name: 'border', pick: (c) => c.border, against: (c) => c.background },
  { name: 'border-strong', pick: (c) => c.borderStrong, against: (c) => c.background },
  { name: 'accent-fill', pick: (c) => c.accentFill, against: (c) => c.background },
  { name: 'accent-text', pick: (c) => c.accentText, against: (c) => c.background },
  { name: 'on-accent (on accent-fill)', pick: (c) => c.onAccent, against: (c) => c.accentFill },
  { name: 'inverse-surface', pick: (c) => c.inverseSurface, against: (c) => c.background },
  { name: 'inverse-text (on inverse-surface)', pick: (c) => c.inverseText, against: (c) => c.inverseSurface },
];

export default function DesignCheckScreen() {
  if (!__DEV__) return null;
  return <DesignCheck />;
}

function DesignCheck() {
  const [mode, setMode] = useState<Mode>('device');
  const page = <Page mode={mode} onMode={setMode} />;
  return mode === 'device' ? page : <ThemeScope scheme={mode}>{page}</ThemeScope>;
}

/** One column of a side-by-side section, rendered inside a forced scheme on that scheme's own background. */
function SchemeColumn({ scheme, children }: { scheme: Scheme; children: ReactNode }) {
  return (
    <ThemeScope scheme={scheme}>
      <ColumnBody scheme={scheme}>{children}</ColumnBody>
    </ThemeScope>
  );
}

function ColumnBody({ scheme, children }: { scheme: Scheme; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.column, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}>
      <Text variant="caption" themeColor="textTertiary">
        {scheme}
      </Text>
      {children}
    </View>
  );
}

function ColourSection() {
  return (
    <View style={styles.columns}>
      {SCHEMES.map((scheme) => (
        <SchemeColumn key={scheme} scheme={scheme}>
          <ColourRows />
        </SchemeColumn>
      ))}
    </View>
  );
}

function ColourRows() {
  const colors = useTheme().colors;
  return (
    <>
      {COLOUR_ROWS.map((row) => {
        const fill = row.pick(colors);
        return (
          <View key={row.name} style={styles.swatchRow}>
            <View style={[styles.swatch, { backgroundColor: fill, borderColor: colors.borderStrong }]} />
            <View style={styles.swatchText}>
              <Text variant="caption">{row.name}</Text>
              <Text variant="caption" themeColor="textSecondary">
                {contrastRatio(fill, row.against(colors)).toFixed(2)}
              </Text>
            </View>
          </View>
        );
      })}
    </>
  );
}

function StatusSection() {
  return (
    <View style={styles.columns}>
      {SCHEMES.map((scheme) => (
        <SchemeColumn key={scheme} scheme={scheme}>
          <StatusRows />
        </SchemeColumn>
      ))}
    </View>
  );
}

function StatusRows() {
  const colors = useTheme().colors;
  return (
    <>
      {STATUS_ROLES.map((role: StatusRole) => {
        const s = colors.status[role];
        return (
          <View key={role} style={styles.statusRow}>
            <Text variant="caption" themeColor="textSecondary">
              {role}
            </Text>
            <View style={[styles.chip, { backgroundColor: s.tint }]}>
              <Text variant="caption" style={{ color: s.text }}>
                {`${role} chip`}
              </Text>
            </View>
            <Text variant="body-small" style={{ color: s.text }}>
              {`${role} text`}
            </Text>
            <View style={[styles.fill, { backgroundColor: s.fill }]}>
              <Text variant="caption" style={{ color: s.onFill }}>
                {`${role} fill`}
              </Text>
            </View>
          </View>
        );
      })}
    </>
  );
}

function ElevationSection() {
  return (
    <View style={styles.columns}>
      {SCHEMES.map((scheme) => (
        <SchemeColumn key={scheme} scheme={scheme}>
          <ElevationRows scheme={scheme} />
        </SchemeColumn>
      ))}
    </View>
  );
}

function ElevationRows({ scheme }: { scheme: Scheme }) {
  const colors = useTheme().colors;
  const sheet =
    scheme === 'dark'
      ? { borderTopWidth: 1, borderTopColor: colors.borderStrong }
      : { boxShadow: boxShadowOf(elevationTokens['sheet-light'].shadow) };
  return (
    <>
      <Card variant="flat" style={styles.elevated}>
        <Text variant="body-small">flat</Text>
      </Card>
      <Card variant="raised" style={styles.elevated}>
        <Text variant="body-small">raised</Text>
      </Card>
      <View style={[styles.sheet, { backgroundColor: colors.surfaceRaised }, sheet]}>
        <Text variant="body-small">sheet</Text>
      </View>
    </>
  );
}

/** Story 32.5 (AC 4): the real Appearance control, the stored choice and the scheme it resolves to, and a text field and a counter held in this page's own
 * state. Change Appearance (here or in Profile), come back, change it again: the text and the count must still be there (no remount, NFR-034). */
function AppearanceSection() {
  const theme = useTheme();
  const preference = useThemePreference();
  const device = useColorScheme();
  const [text, setText] = useState('');
  const [count, setCount] = useState(0);
  return (
    <>
      <Text variant="heading" style={styles.section}>
        Appearance
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        The real control from Profile. Dark, Light and System are saved on this phone and applied at once.
      </Text>
      <AppearanceControl />
      <Text variant="body-small" style={styles.row}>
        {`Stored: ${preference}. Device: ${device ?? 'unknown'}. Resolved: ${resolveScheme(preference, device)}.`}
      </Text>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Type here, then change Appearance"
        placeholderTextColor={theme.colors.textTertiary}
        style={[styles.probe, { color: theme.colors.textPrimary, borderColor: theme.colors.borderStrong }]}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => setCount((n) => n + 1)}
        style={[styles.toggleButton, styles.row, { borderColor: theme.colors.borderStrong, backgroundColor: theme.colors.surfaceRaised }]}>
        <Text variant="body-small">{`Counter: ${count}`}</Text>
      </Pressable>
    </>
  );
}

/** Story 32.6: one gym colour in the active (forced) scheme: the numbers, then a primary button, a selected chip, a switch, a progress bar and a tab bar
 * sample, all drawn from `resolveAccent` (the same call `useAccent()` makes), so what shows here is what a gym with that colour gets. */
function AccentRow({ name, hex }: { name: string; hex: string }) {
  const colors = useTheme().colors;
  const scheme = useScheme();
  const accent = resolveAccent(hex, scheme);
  const ratio = (a: string, b: string) => contrastRatio(a, b).toFixed(2);
  return (
    <View style={styles.accentRow}>
      <Text variant="caption">{`${name} ${hex}`}</Text>
      <Text variant="caption" themeColor="textSecondary">
        {`fill ${accent.fill} ${lowestContrast(accent.fill, scheme).toFixed(2)}, text ${accent.text} ${lowestContrast(accent.text, scheme).toFixed(2)}, ${accent.onAccent === colors.scannerGround ? 'dark' : 'light'} on fill ${ratio(accent.onAccent, accent.fill)}`}
      </Text>
      <View style={[styles.sampleButton, { backgroundColor: accent.fill }]}>
        <Text variant="body-small" style={{ color: accent.onAccent }}>
          Primary button
        </Text>
      </View>
      <View style={[styles.sampleChip, { borderColor: accent.fill, backgroundColor: accent.muted }]}>
        <Text variant="body-small">{'\u2713 Selected chip'}</Text>
      </View>
      <View style={styles.sampleLine}>
        <View style={[styles.sampleTrack, { backgroundColor: accent.fill }]}>
          <View style={[styles.sampleThumb, { backgroundColor: accent.onAccent }]} />
        </View>
        <View style={[styles.sampleBar, { backgroundColor: colors.border }]}>
          <View style={[styles.sampleBarFill, { backgroundColor: accent.fill }]} />
        </View>
      </View>
      <View style={[styles.sampleTabBar, { backgroundColor: colors.surface }]}>
        <View style={[styles.sampleIndicator, { backgroundColor: accent.fill }]}>
          <View style={[styles.sampleGlyph, { backgroundColor: accent.onAccent }]} />
        </View>
        <Text variant="caption" style={{ color: accent.text }}>
          Home
        </Text>
      </View>
    </View>
  );
}

/** Story 32.6 (AC 6): the ten fixture colours, and one of your own, each with a primary button, a selected chip, a switch, a progress bar and a tab bar
 * sample, dark and light side by side. Everything must read; the ratios are printed. */
function AccentSection() {
  const theme = useTheme();
  const [custom, setCustom] = useState('');
  const customHex = normaliseHex(custom);
  return (
    <>
      <Text variant="heading" style={styles.section}>
        Accent
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        A gym colour after adjustment, in both themes. Fill is the lowest contrast against background, surface and surface-raised (floor 3); text floor 4.5; the label on the fill at least 4.58.
      </Text>
      <TextInput
        value={custom}
        onChangeText={setCustom}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={7}
        placeholder="Your own colour, #RRGGBB"
        placeholderTextColor={theme.colors.textTertiary}
        style={[styles.probe, { color: theme.colors.textPrimary, borderColor: theme.colors.borderStrong }]}
      />
      <View style={styles.columns}>
        {SCHEMES.map((scheme) => (
          <SchemeColumn key={scheme} scheme={scheme}>
            {customHex ? <AccentRow name="yours" hex={customHex} /> : null}
            {ACCENT_FIXTURES.map((f) => (
              <AccentRow key={f.name} name={f.name} hex={fixtureHex(f.rgb)} />
            ))}
          </SchemeColumn>
        ))}
      </View>
    </>
  );
}

/** Story 32.7 (AC 2): every registered glyph at the five sizes, Regular above Fill, dark and light side by side, each with its name. Glyphs sit in a
 * wrapping row, so the page needs no horizontal scroll at 200% font scale. */
const ICON_SIZE_NAMES = Object.keys(ICON_SIZES) as IconSize[];

function IconRows() {
  return (
    <>
      {ICON_NAMES.map((name) => (
        <View key={name} style={styles.iconRow}>
          <Text variant="caption">{name}</Text>
          <View style={styles.iconLine}>
            {ICON_SIZE_NAMES.map((size) => (
              <Icon key={size} name={name} size={size} />
            ))}
          </View>
          <View style={styles.iconLine}>
            {ICON_SIZE_NAMES.map((size) => (
              <Icon key={size} name={name} size={size} weight="fill" />
            ))}
          </View>
        </View>
      ))}
    </>
  );
}

function IconsSection() {
  return (
    <>
      <Text variant="heading" style={styles.section}>
        Icons
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        {`${ICON_NAMES.length} Phosphor glyphs at 16, 20, 24, 32 and 48, Regular on the first line and Fill on the second. None may be missing, a box or a different shape from its name.`}
      </Text>
      <View style={styles.columns}>
        {SCHEMES.map((scheme) => (
          <SchemeColumn key={scheme} scheme={scheme}>
            <IconRows />
          </SchemeColumn>
        ))}
      </View>
    </>
  );
}


/** Story 32.8 (AC 5): one count-up numeral (700 ms, ease-enter, one text node) with its static spoken label. */
function CountUpSample({ runKey }: { runKey: number }) {
  const theme = useTheme();
  const { inputProps } = useCountUp({ to: 12, runKey, label: spokenWeeksInARow(i18n.t, 12) });
  return (
    <AnimatedCountInput
      {...inputProps}
      style={[COUNT_INPUT_RESET, { color: theme.colors.textPrimary, fontSize: 48, lineHeight: 52, fontWeight: '800' }]}
    />
  );
}

/** Story 32.8 (AC 5): a pulse that stops after three cycles, on the at-risk outline swing (1 to 0.45), re-armed by a new key. */
function PulseSample({ runKey }: { runKey: number }) {
  const theme = useTheme();
  const { opacity, reduceMotion } = useFinitePulse({ low: PULSES.atRiskOutline.low, runKey });
  return (
    <Animated.View
      style={[styles.pulseBox, { borderColor: theme.colors.status.warning.fill, opacity }]}
      accessibilityLabel={reduceMotion ? 'Pulse, static because Reduce Motion is on' : 'Pulse, three cycles then static'}>
      <Text variant="body-small">{reduceMotion ? 'static (Reduce Motion)' : '3 cycles, then static'}</Text>
    </Animated.View>
  );
}

/** Story 32.8 (AC 5): the current Reduce Motion value, a count-up, a finite pulse and a fade, each replayed by a button; plus the hit-slop, font-scale and
 * spoken-label samples, so the owner can check them with a screen reader. */
function MotionSection() {
  const theme = useTheme();
  const settings = useAccessibilitySettings();
  const { fontScale } = useWindowDimensions();
  const [run, setRun] = useState(0);
  const [fade] = useState(() => new Animated.Value(1));
  const band = fontScaleBand(fontScale);
  const language = i18n.language === 'fr' ? 'fr' : 'en';
  const t = i18n.t.bind(i18n);
  const samples = [
    spokenWeeksInARow(t, 12),
    spokenCountdown(t, 299),
    spokenKilograms(t, 72.4, language),
    spokenRank(t, 4, 12),
    spokenAmountFcfa(t, 25000, language),
  ];

  const playFade = () => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: settings.reduceMotion ? 180 : 280, useNativeDriver: true }).start();
  };

  return (
    <>
      <Text variant="heading" style={styles.section}>
        Motion
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        Reduce Motion is the system setting (Settings, Accessibility). Turn it on: the count-up lands at once, the pulse is static and a pushed screen fades.
      </Text>
      <Text variant="body-small" style={styles.row}>
        {`Reduce Motion ${settings.reduceMotion ? 'on' : 'off'}, Increase Contrast ${settings.highContrast ? 'on' : 'off'}, Reduce Transparency ${settings.reduceTransparency ? 'on' : 'off'}, Bold Text ${settings.boldText ? 'on' : 'off'}`}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setRun((n) => n + 1);
          playFade();
        }}
        hitSlop={hitSlopFor(120, 28, 'ios')}
        style={[styles.toggleButton, styles.row, { borderColor: theme.colors.borderStrong, backgroundColor: theme.colors.surfaceRaised }]}>
        <Text variant="body-small">Replay</Text>
      </Pressable>
      <Animated.View style={[styles.row, { opacity: fade }]}>
        <Text variant="caption" themeColor="textSecondary">
          Count-up, 700 ms (a screen reader says the final value only)
        </Text>
        <CountUpSample runKey={run} />
        <Text variant="caption" themeColor="textSecondary" style={styles.row}>
          Finite pulse
        </Text>
        <PulseSample runKey={run} />
      </Animated.View>
      <Text variant="caption" themeColor="textSecondary" style={styles.row}>
        Fade (the Replay button also replays the fade of this block, 280 ms, 180 ms under Reduce Motion)
      </Text>
      <Text variant="body-small" style={styles.row}>
        {`Font scale ${fontScale.toFixed(2)}: ${band.list ? 'above 1.95 (calendar becomes a list)' : band.stack ? 'above 1.3 (controls stack)' : 'normal'}`}
      </Text>
      <Text variant="subheading" style={styles.row}>
        Spoken forms
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        With a screen reader on, each line is read as one phrase.
      </Text>
      {samples.map((sample) => (
        <Text key={sample} variant="body" accessibilityLabel={sample} style={styles.row}>
          {sample}
        </Text>
      ))}
    </>
  );
}

/** Story 32.9: one row of buttons for a scheme and a gym colour: every variant at rest, disabled and loading, plus the compact sizes. Pressed and focused are
 * live: press a button, or tab to it with a hardware keyboard. */
function ButtonRows({ accentColor }: { accentColor?: string }) {
  const none = () => undefined;
  return (
    <View style={styles.accentRow}>
      <Button label="Primary" accentColor={accentColor} onPress={none} />
      <Button label="Primary, disabled" accentColor={accentColor} disabled onPress={none} />
      <Button label="Primary, loading" accentColor={accentColor} loading onPress={none} />
      <Button label="Secondary" variant="secondary" onPress={none} />
      <Button label="Secondary, disabled" variant="secondary" disabled onPress={none} />
      <Button label="Tertiary" variant="tertiary" accentColor={accentColor} onPress={none} />
      <Button label="Tertiary, disabled" variant="tertiary" disabled onPress={none} />
      <Button label="Destructive" variant="destructive" onPress={none} />
      <Button label="A long label that wraps onto a second line and the button grows with it" variant="secondary" onPress={none} />
      <View style={styles.compactRow}>
        <Button label="Book" size="compact" accentColor={accentColor} onPress={none} />
        <Button label="Cancel" size="compact" variant="secondary" onPress={none} />
        <Button label="Remove" size="compact" variant="destructive" onPress={none} />
        <Button label="Details" size="compact" variant="tertiary" accentColor={accentColor} onPress={none} />
      </View>
    </View>
  );
}

const FORM_RULES: FormRules = {
  phone: { required: true, validate: (v) => (/^\d{9}$/.test(v) ? null : 'Enter the nine digits of your number.') },
  name: { required: true, validate: (v) => (v.trim().length > 12 ? 'Use 12 characters or fewer.' : null) },
};
const FORM_ORDER = ['phone', 'name'] as const;

/** Story 32.9 (UX-DR51): a form held in the validation machine: type without leaving the field (no error), leave it after an edit (error), keep typing (the
 * same error stays), fix it (the error clears), and tap Save with two bad fields (focus goes to the first, its message is announced). */
function ValidationDemo() {
  const [form, setForm] = useState(() => initialForm({ phone: '', name: '' }));
  const [note, setNote] = useState('');
  const phoneRef = useRef<TextInputInstance>(null);
  const nameRef = useRef<TextInputInstance>(null);
  const button = submitState(form, FORM_RULES);
  const save = () => {
    const result = submitForm(form, FORM_RULES, FORM_ORDER);
    setForm(result.form);
    if (result.focus === 'phone') phoneRef.current?.focus();
    if (result.focus === 'name') nameRef.current?.focus();
    if (result.announce) announce(result.announce);
    else setNote('Saved (nothing was sent).');
  };
  const field = (name: 'phone' | 'name') => ({
    value: form[name].value,
    error: form[name].error,
    onChangeText: (text: string) => setForm((f) => ({ ...f, [name]: changeField(f[name], text, FORM_RULES[name]) })),
    onBlur: () => setForm((f) => ({ ...f, [name]: blurField(f[name], FORM_RULES[name]) })),
  });
  return (
    <View style={styles.accentRow}>
      <Input ref={phoneRef} label="Phone number" keyboardType="number-pad" placeholder="6XXXXXXXX" helper="Nine digits" {...field('phone')} />
      <Input ref={nameRef} label="Name" {...field('name')} />
      <Button label="Save" disabled={button.disabled} onPress={save} />
      {note ? (
        <Text variant="body-small" themeColor="textSecondary">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

/** Story 32.9 (AC 5): the form frame, in a full-screen overlay so its keyboard behaviour can be judged: the last field scrolls into view above the keyboard and
 * the pinned button stays above it. */
function FormSample({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const [saved, setSaved] = useState(false);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView style={styles.screen}>
        <FormFrame
          action={
            <>
              <Button label={saved ? 'Saved, tap to save again' : 'Save entry'} onPress={() => setSaved(true)} />
              <Button label="Close" variant="tertiary" onPress={onClose} />
            </>
          }>
          <Text variant="heading">Form frame</Text>
          <Text variant="body-small" themeColor="textSecondary">
            One column, capped at 480 and centred on a wide screen. Tap the last field: it scrolls above the keyboard and the pinned buttons stay reachable.
          </Text>
          {['Weight (kg)', 'Waist (cm)', 'Chest (cm)', 'Hips (cm)', 'Arms (cm)', 'Thighs (cm)'].map((label) => (
            <Input key={label} label={label} keyboardType="decimal-pad" />
          ))}
          <Input label="Note" multiline placeholder="How are you feeling?" />
        </FormFrame>
      </SafeAreaView>
    </View>
  );
}

const SEGMENT_SAMPLE = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Story 32.9 (AC 6): every button variant and state, the input states and the validation timing, switch rows, the segmented control and the form frame,
 * dark and light side by side, with the ten gym colours on the primary and tertiary buttons. */
function ActionsSection({ onOpenForm }: { onOpenForm: () => void }) {
  const { fontScale } = useWindowDimensions();
  const [on, setOn] = useState(true);
  const [off, setOff] = useState(false);
  const [segment, setSegment] = useState('system');
  const band = fontScaleBand(fontScale);
  return (
    <>
      <Text variant="heading" style={styles.section}>
        Actions and fields
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        Buttons are radius 12, never pills. Disabled is a raised fill with a strong outline and a tertiary label. Press one to see the 0.96 scale (an instant fade under Reduce Motion); tab to one with a hardware keyboard to see the 2-pt ring.
      </Text>
      <View style={styles.columns}>
        {SCHEMES.map((scheme) => (
          <SchemeColumn key={scheme} scheme={scheme}>
            <ButtonRows />
            <Input label="Name" placeholder="Placeholder" />
            <Input label="Name, filled" defaultValue="Alexandra" />
            <Input label="Name, error" defaultValue="Alexandra" error="Use 12 characters or fewer." />
            <Input label="Name, disabled" defaultValue="Alexandra" disabled />
            <SwitchRow label="Streak reminders" value={on} onValueChange={setOn} />
            <SwitchRow label="Class reminders" value={off} onValueChange={setOff} />
            <SwitchRow label="Push notifications" value={false} onValueChange={setOff} disabled disabledReason="Turn them on in your phone settings." />
            <SegmentedControl options={SEGMENT_SAMPLE} value={segment} onChange={setSegment} />
          </SchemeColumn>
        ))}
      </View>
      <Text variant="body-small" style={styles.row}>
        {`Font scale ${fontScale.toFixed(2)}: the segmented control is ${band.stack ? 'stacked into radio rows' : 'a row'} (it stacks above 1.3).`}
      </Text>
      <Text variant="subheading" style={styles.row}>
        Validation timing
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        Type a short phone number without leaving the field: no error. Leave it: the error shows. Keep typing: the same error stays. Make it nine digits: it clears. Save is disabled while a field is empty; with two bad fields, Save focuses the first and announces its error.
      </Text>
      <ValidationDemo />
      <Text variant="subheading" style={styles.row}>
        Gym colours on buttons
      </Text>
      <View style={styles.columns}>
        {SCHEMES.map((scheme) => (
          <SchemeColumn key={scheme} scheme={scheme}>
            {ACCENT_FIXTURES.map((f) => (
              <View key={f.name} style={styles.accentRow}>
                <Text variant="caption">{`${f.name} ${fixtureHex(f.rgb)}`}</Text>
                <Button label="Primary" accentColor={fixtureHex(f.rgb)} onPress={() => undefined} />
                <Button label="Tertiary" variant="tertiary" accentColor={fixtureHex(f.rgb)} onPress={() => undefined} />
              </View>
            ))}
          </SchemeColumn>
        ))}
      </View>
      <Button label="Open the form frame sample" variant="secondary" onPress={onOpenForm} />
    </>
  );
}

/** Story 32.10 (AC 6): each banner tone, the status chips, an error face, an empty state, a permission notice, a notice card, a skeleton group and a refresh
 * row, dark and light side by side, then the toast (one host, one toast at a time). Nothing here is red: a load error is the warning tone. */
function FeedbackRows() {
  const [dismissed, setDismissed] = useState(false);
  const [skeletonRun, setSkeletonRun] = useState(0);
  const [updatedAt] = useState(() => Date.now());
  return (
    <>
      <Banner tone="warning" message="You're offline. Check-in still works." />
      <Banner tone="info" message="Your check-in was saved while you were offline. It was not accepted when your gym checked it." onDismiss={dismissed ? undefined : () => setDismissed(true)} />
      <Banner tone="neutral" message="Your gym is temporarily unavailable." />
      <View style={styles.compactRow}>
        <StatusChip role="success" label="Booked" />
        <StatusChip role="warning" label="Expiring soon" />
        <StatusChip role="danger" label="Expired" />
        <StatusChip role="info" label="Saved offline" />
        <StatusChip role="action" label="Approve on phone" />
        <StatusChip role="neutral" label="Full" />
      </View>
      <ErrorFace title="Couldn't load your classes" body="Check that you're online, then try again." onRetry={() => undefined} />
      <EmptyState icon="calendar-blank" title="No classes yet" body="Classes your gym schedules will appear here." action={{ label: 'Refresh', onPress: () => undefined }} />
      <PermissionNotice message="GymOS needs camera access to scan QR codes." onOpenSettings={() => undefined} />
      <NoticeCard title="Check-in not accepted" body="Your gym could not accept your check-in from earlier. See the front desk if you need help." action={{ label: 'Got it', onPress: () => undefined }} />
      <SkeletonGroup key={skeletonRun} label="Loading">
        <Skeleton shape="line" width="60%" />
        <View style={styles.gap} />
        <Skeleton shape="block" height={72} />
        <View style={styles.gap} />
        <Skeleton shape="line" width="80%" />
      </SkeletonGroup>
      <Button label="Replay the skeleton pulse" variant="tertiary" size="compact" onPress={() => setSkeletonRun((n) => n + 1)} />
      <RefreshRow updatedAt={updatedAt} onRefresh={() => undefined} />
    </>
  );
}

function FeedbackSection() {
  const toast = useToast();
  return (
    <>
      <Text variant="heading" style={styles.section}>
        Feedback
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        Banners are inline and never red; the info and neutral ones are the notice and suspended tones. An error face is the warning tone. The skeleton pulses three times (about 3.6 s), then holds still, and never starts under Reduce Motion.
      </Text>
      <View style={styles.columns}>
        {SCHEMES.map((scheme) => (
          <SchemeColumn key={scheme} scheme={scheme}>
            <FeedbackRows />
          </SchemeColumn>
        ))}
      </View>
      <Text variant="subheading" style={styles.row}>
        Toast
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        Sits above the tab bar, stays at least 5 s (0.4 s per word beyond 12 words), pauses while you hold it, and only one shows at a time: the second waits for the first.
      </Text>
      <View style={styles.compactRow}>
        <Button label="Show a toast" variant="secondary" size="compact" onPress={() => toast.show('Goal saved')} />
        <Button label="Show an error toast" variant="secondary" size="compact" onPress={() => toast.show("Couldn't save your photo. Try again.", { kind: 'error' })} />
        <Button label="Show two toasts" variant="secondary" size="compact" onPress={() => { toast.show('First message'); toast.show('Second message waits'); }} />
      </View>
    </>
  );
}

// A real image already in the app (the app icon), so the photo and logo samples need no network. Resolved once.
const SAMPLE_IMAGE_URI = NativeImage.resolveAssetSource(require('../../assets/images/icon.png'))?.uri ?? null;

/** Story 32.11 (AC 6): list rows with and without meta and with long titles, section headers, stat numerals (one with a missing value), avatars in three
 * sizes (photo, letter, silhouette), a gym logo and none, the back and close controls, and a sheet that traps focus and closes four ways. Dark and light side
 * by side. */
function StructureRows() {
  const [on, setOn] = useState(false);
  return (
    <>
      <SectionHeader title="Account" onSeeAll={() => setOn(!on)} seeAllLabel="See all account rows" />
      <ListRow title="Phone number" meta="+237 6 55 00 00 00" icon="user" onPress={() => undefined} />
      <ListRow title="Language" value="English" onPress={() => undefined} caret />
      <ListRow title="A long title that wraps onto a second and a third line at large text sizes without being cut off" meta="And a meta line that is long enough to wrap too, because it is an essential fact" />
      <ListRow title="Plan" value="Premium" icon="medal" divider={false} />
      <SectionHeader title="Your numbers" />
      <View style={styles.statRow}>
        <View style={styles.statCell}>
          <StatNumeral value="Premium Monthly Plan" kind="name" caption="Plan" />
        </View>
        <View style={styles.statCell}>
          <StatNumeral value={3} caption="Weekly goal" />
        </View>
        <View style={styles.statCell}>
          <StatNumeral value={null} caption="Badges (hidden: no value)" />
        </View>
        <View style={styles.statCell}>
          <StatNumeral value={0} caption="Zero is a value" />
        </View>
      </View>
      <View style={styles.avatarRow}>
        {([36, 72, 96] as const).map((size) => (
          <View key={size} style={styles.avatarCell}>
            <Avatar size={size} name="Chantal N." photoUri={SAMPLE_IMAGE_URI} />
            <Avatar size={size} name="Chantal N." />
            <Avatar size={size} name="" />
            <Avatar size={size} name="  émile" />
            <Avatar size={size} name="😀 Bob" />
          </View>
        ))}
      </View>
      <View style={styles.avatarRow}>
        <GymLogo uri={SAMPLE_IMAGE_URI} size={48} />
        <GymLogo uri={SAMPLE_IMAGE_URI} size={120} />
        <Text variant="caption">{'Logos: 48 and 120 (next: no logo and a broken one draw nothing)'}</Text>
        <GymLogo uri={null} size={48} />
        <GymLogo uri="https://invalid.invalid/logo.png" size={48} />
      </View>
      <View style={styles.avatarRow}>
        <BackControl kind="back" onPress={() => undefined} />
        <BackControl kind="close" onPress={() => undefined} />
      </View>
    </>
  );
}

function StructureSection() {
  const [sheet, setSheet] = useState(false);
  const [second, setSecond] = useState(false);
  const [saving, setSaving] = useState(false);
  const opener = useRef<HostInstance>(null);
  return (
    <>
      <Text variant="heading" style={styles.section}>
        Structure
      </Text>
      <Text variant="body-small" themeColor="textSecondary">
        Rows are 56 high with a hairline that starts at the text edge, no box and no icon chip. Section headers are capitals in English and as written in French. A stat numeral with no value draws nothing (the badges stat below). The sheet slides up over 280 ms, fades under Reduce Motion, and closes four ways: swipe the header down, tap the dimmed area, Android back, or Close. With a screen reader the sheet title is read first and the page behind is silent.
      </Text>
      <View style={styles.columns}>
        {SCHEMES.map((scheme) => (
          <SchemeColumn key={scheme} scheme={scheme}>
            <StructureRows />
          </SchemeColumn>
        ))}
      </View>
      <View ref={opener} collapsable={false} style={styles.row}>
        <Button label="Open the sheet" variant="secondary" onPress={() => setSheet(true)} />
      </View>
      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Log progress" returnFocusRef={opener} closeDisabled={saving}>
        <Text variant="body">A sheet is one level only. Close it with the control, a swipe on the header, a tap outside or Android back.</Text>
        <Button label="Try to open a second sheet" variant="secondary" onPress={() => setSecond(true)} />
        <Button label={saving ? 'Saving (Close is inert for 3 s)' : 'Pretend to save'} variant="secondary" onPress={() => { setSaving(true); setTimeout(() => setSaving(false), 3000); }} />
        <Button label="Done" onPress={() => setSheet(false)} />
      </BottomSheet>
      <BottomSheet visible={second} onClose={() => setSecond(false)} title="Second sheet">
        <Text variant="body">This should never be seen: a sheet does not open over a sheet.</Text>
      </BottomSheet>
    </>
  );
}

function Page({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  const theme = useTheme();
  const bold = useBoldText();
  const { fontScale } = useWindowDimensions();
  const [formOpen, setFormOpen] = useState(false);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ToastHost>
        <ScrollView contentContainerStyle={styles.content}>
          <Text variant="title">Design check</Text>
          <Text variant="body-small" themeColor="textSecondary">
            {RELEASE_SENTINEL}
          </Text>

          <Text variant="body-small" themeColor="textSecondary" style={styles.section}>
            Theme for this page. Device follows the phone; Dark and Light force one for this page only and never change a saved setting.
          </Text>
          <View style={styles.toggle}>
            {MODES.map((m) => {
              const selected = m === mode;
              return (
                <Pressable
                  key={m}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => onMode(m)}
                  style={[
                    styles.toggleButton,
                    { borderColor: selected ? theme.colors.accentFill : theme.colors.borderStrong, backgroundColor: theme.colors.surfaceRaised },
                  ]}>
                  <Text variant="body-small">{m}</Text>
                </Pressable>
              );
            })}
          </View>

          <AppearanceSection />

          <Text variant="heading" style={styles.section}>
            Colour
          </Text>
          <Text variant="body-small" themeColor="textSecondary">
            Every role, dark and light side by side, with its contrast ratio against the page background (UI floor 3, text floor 4.5; the border hairline is deliberately lower).
          </Text>
          <ColourSection />

          <Text variant="heading" style={styles.section}>
            Status
          </Text>
          <Text variant="body-small" themeColor="textSecondary">
            The six roles: chip, text, fill and on-fill, in both themes.
          </Text>
          <StatusSection />

          <Text variant="heading" style={styles.section}>
            Elevation
          </Text>
          <Text variant="body-small" themeColor="textSecondary">
            Flat, raised and sheet. Dark is flat with hairlines; light is white with a soft shadow.
          </Text>
          <ElevationSection />

          <AccentSection />

          <IconsSection />

          <MotionSection />

          <ActionsSection onOpenForm={() => setFormOpen(true)} />

          <FeedbackSection />

          <StructureSection />

          <Text variant="heading" style={styles.section}>
            Type
          </Text>
          <Text variant="body-small" themeColor="textSecondary">
            {`Font scale ${fontScale.toFixed(2)}, Bold Text ${bold ? 'on' : 'off'}`}
          </Text>

          <Text variant="subheading" style={styles.section}>
            Amounts
          </Text>
          <AmountText value="120,000" digits={6} separators={1} unit="FCFA" />
          <View style={styles.gap} />
          <AmountText value="25,000" digits={5} separators={1} unit="FCFA" />

          <Text variant="subheading" style={styles.section}>
            Every style
          </Text>
          {TYPOGRAPHY_NAMES.map((name) => {
            const token = typographyTokens[name];
            const isNumeral = token.numeral;
            return (
              <View key={name} style={styles.row}>
                <Text variant="caption" themeColor="textTertiary">
                  {`${name}  ${token.fontSize}/${token.lineHeight}  w${token.fontWeight}`}
                </Text>
                <Text variant={name} uppercaseFor={name === 'label' ? 'section-header' : undefined}>
                  {isNumeral ? '120,000' : SAMPLE}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </ToastHost>
      {formOpen ? <FormSample onClose={() => setFormOpen(false)} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three, paddingBottom: Spacing.six },
  section: { marginTop: Spacing.five },
  gap: { height: Spacing.three },
  row: { marginTop: Spacing.three },
  toggle: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.two },
  toggleButton: { borderWidth: 2, borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, minHeight: 48, justifyContent: 'center' },
  probe: { borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, minHeight: 48, marginTop: Spacing.three },
  columns: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.three },
  column: { flex: 1, borderWidth: 1, borderRadius: 12, padding: Spacing.two, gap: Spacing.two },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  swatch: { width: 28, height: 28, borderRadius: 6, borderWidth: 1 },
  swatchText: { flex: 1 },
  statusRow: { gap: Spacing.one },
  chip: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  fill: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  elevated: { marginVertical: Spacing.one },
  accentRow: { gap: Spacing.one, marginBottom: Spacing.three },
  sampleButton: { borderRadius: 12, minHeight: 44, paddingHorizontal: Spacing.two, justifyContent: 'center' },
  sampleChip: { alignSelf: 'flex-start', borderRadius: 12, borderWidth: 2, minHeight: 44, paddingHorizontal: Spacing.two, justifyContent: 'center' },
  sampleLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sampleTrack: { width: 44, height: 26, borderRadius: 13, padding: 3, alignItems: 'flex-end', justifyContent: 'center' },
  sampleThumb: { width: 20, height: 20, borderRadius: 10 },
  sampleBar: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  sampleBarFill: { width: '60%', height: 8 },
  sampleTabBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.one, borderRadius: 12 },
  sampleIndicator: { width: 48, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sampleGlyph: { width: 14, height: 14, borderRadius: 3 },
  pulseBox: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, marginTop: Spacing.one },
  compactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  iconRow: { gap: Spacing.one, marginBottom: Spacing.two },
  iconLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: Spacing.two },
  statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, paddingHorizontal: Spacing.three },
  statCell: { minWidth: 96, flexShrink: 1 },
  avatarRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two, padding: Spacing.three },
  avatarCell: { gap: Spacing.two, alignItems: 'center' },
  sheet: { marginTop: Spacing.three, padding: Spacing.three, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
});
