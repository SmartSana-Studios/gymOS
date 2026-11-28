import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppearanceControl } from '@/components/AppearanceControl';
import { AmountText } from '@/components/ui/AmountText';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Spacing } from '@/constants/theme';
import { elevationTokens } from '@/constants/tokens';
import { TYPOGRAPHY_NAMES, typographyTokens } from '@/constants/typography';
import { useBoldText } from '@/hooks/use-bold-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { boxShadowOf } from '@/lib/cardLook';
import { contrastRatio } from '@/lib/color-contrast';
import { ThemeScope, useThemePreference } from '@/lib/theme-context';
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
  sheet: { marginTop: Spacing.three, padding: Spacing.three, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
});
