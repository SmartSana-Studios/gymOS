import { useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppearanceControl } from '@/components/AppearanceControl';
import { AmountText } from '@/components/ui/AmountText';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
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
import { fontScaleBand, hitSlopFor } from '@/lib/a11y';
import { spokenAmountFcfa, spokenCountdown, spokenKilograms, spokenRank, spokenWeeksInARow } from '@/lib/spoken';
import { i18n } from '@/lib/i18n';
import { ThemeScope, useScheme, useThemePreference } from '@/lib/theme-context';
import { resolveScheme } from '@/lib/themePreference';
import { STATUS_ROLES, type ResolvedColors, type Scheme, type StatusRole } from '@/lib/themeResolve';

// Story 32.3: the dev-only design check page (not one of the 31 production
// routes). `gymos://dev/design-check` on a development build. It is registered
// in the root Stack only when `__DEV__` is true (app/_layout.tsx) and this
// screen renders nothing otherwise. Each later Epic 32 story adds its section.
// Story 32.4 adds the theme toggle and the Colour, Status and Elevation
// sections. The toggle forces a scheme for the page through `ThemeScope`; it
// never touches a stored preference. The copy here is English on purpose: the
// page is for the owner's device checks and never ships to a member.

const SAMPLE = 'Hello, GymOS';
const SCHEMES: readonly Scheme[] = ['dark', 'light'];

type Mode = 'device' | Scheme;
const MODES: readonly Mode[] = ['device', 'dark', 'light'];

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
        {`fill ${accent.fill} ${lowestContrast(accent.fill, scheme).toFixed(2)}, text ${accent.text} ${lowestContrast(accent.text, scheme).toFixed(2)}, ${accent.onAccent === colors.scannerGround ? 'black' : 'white'} on fill ${ratio(accent.onAccent, accent.fill)}`}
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

function Page({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  const theme = useTheme();
  const bold = useBoldText();
  const { fontScale } = useWindowDimensions();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title">Design check</Text>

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
  iconRow: { gap: Spacing.one, marginBottom: Spacing.two },
  iconLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: Spacing.two },
  sheet: { marginTop: Spacing.three, padding: Spacing.three, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
});
