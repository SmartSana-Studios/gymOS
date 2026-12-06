import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.11 AC 1 to 6: source-reading pins (the mobile suite has no component renderer) for the seven structure components and the sheet header, the cheap
// list row, the sheet's native-driver motion and focus rules, the design check section and the strings.

const SRC = fileURLToPath(new URL('../..', import.meta.url));
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

/** Screens that have adopted `BackControl`, relative to `src`. */
// Story 35.7: the leaderboard is the second; Story 36.5: Progress is the fourth; Story 36.6: its entries list and photo viewer are the fifth and sixth.
// Story 36.8: the plan (a close control at the end of its title row) and the receipt (Back) are the eighth and ninth.
// Story 36.11: Renew and Pay for session (a close control at the end of their title rows) are the tenth and eleventh.
const BACK_CONTROL_ADOPTERS = ['app/badges.tsx', 'app/calendar.tsx', 'app/leaderboard.tsx', 'app/progress/index.tsx', 'app/progress/entries.tsx', 'app/progress/photo/[id].tsx', 'app/workout-plan.tsx', 'app/plan.tsx', 'app/history/payment/[id].tsx', 'app/renew.tsx', 'app/pay-session.tsx', 'app/onboarding/phone.tsx', 'app/onboarding/otp.tsx', 'app/onboarding/profile.tsx', 'app/onboarding/goal.tsx', 'app/onboarding/experience.tsx', 'app/onboarding/plan.tsx', 'app/onboarding/body-profile.tsx'];
// Story 35.6: the Streak tab is the first screen file to use the shared ListRow itself (its badges row); each later screen story adds its file here.
const LIST_ROW_ADOPTERS = ['app/(tabs)/streak/index.tsx'];
// Ladder look (2026-12-06): the entries list draws its month headers itself, as the History list does through its component.
const SECTION_HEADER_ADOPTERS = ['app/progress/entries.tsx'];
// Story 35.8: the goal sheet is the first screen to use the shared SheetHeader itself (inside its expo-router form sheet, not BottomSheet).
const SHEET_HEADER_ADOPTERS = ['app/goal.tsx'];
// Story 35.10: the milestone celebration is the first screen file to draw the shared GymLogo itself (up to 120, unclipped on surface-raised); each later screen story adds its file here.
const GYM_LOGO_ADOPTERS = ['app/celebration/[milestoneId].tsx'];
// Story 37.5: the profile step (MA-05) is the first screen file to draw the shared Avatar itself (size 96); each later screen story adds its file here.
const AVATAR_ADOPTERS = ['app/onboarding/profile.tsx'];
const COMPONENTS = ['ListRow', 'SectionHeader', 'StatNumeral', 'Avatar', 'GymLogo', 'BackControl', 'BottomSheet', 'SheetHeader'] as const;
const source = (name: (typeof COMPONENTS)[number]) => read(`components/ui/${name}.tsx`);

/** Source with comments removed, so a pin on code is not fooled by prose about it. */
function code(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name)) out.push(path);
  }
  return out;
}

describe('the files the story names exist', () => {
  it('has every component and pure file', () => {
    for (const name of COMPONENTS) expect(existsSync(join(SRC, `components/ui/${name}.tsx`)), name).toBe(true);
    for (const file of ['lib/ui/avatarContent.ts', 'lib/ui/sheetSpec.ts', 'lib/ui/structureSpec.ts']) expect(existsSync(join(SRC, file)), file).toBe(true);
  });
});

describe('every component (DoD-S1, S4, S5)', () => {
  it.each(COMPONENTS)('%s: no colour literal, no left or right, no hard-coded font', (name) => {
    const text = code(source(name));
    expect(text).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(text).not.toMatch(/rgba?\(/);
    expect(text).not.toMatch(/\b(margin|padding|border)(Left|Right)\b|border(Top|Bottom)(Left|Right)Radius|\b(left|right):|textAlign:\s*['"](left|right)['"]/);
    expect(text).not.toMatch(/fontFamily|fontSize/);
  });

  it.each(COMPONENTS)('%s builds its styles at module level', (name) => {
    expect(code(source(name))).toContain('StyleSheet.create(');
  });

  it.each(['ListRow', 'SectionHeader', 'StatNumeral', 'Avatar', 'GymLogo', 'BackControl', 'SheetHeader'] as const)('%s is memoised', (name) => {
    expect(code(source(name))).toMatch(/export const \w+ = memo\(/);
  });

  it('only the sheet draws a shadow, and it takes it from the spec', () => {
    for (const name of COMPONENTS.filter((n) => n !== 'BottomSheet')) expect(code(source(name)), name).not.toMatch(/shadow|elevation/i);
    expect(code(source('BottomSheet'))).toContain('look.boxShadow');
  });

  it('colours come from the theme, never the gym accent', () => {
    for (const name of COMPONENTS) {
      expect(code(source(name)), name).not.toMatch(/useAccent|useGymAccentColor|accentFill|accentText/);
    }
  });
});

describe('ListRow (AC 1)', () => {
  const row = code(source('ListRow'));

  it('is cheap: shared style objects, no animated value, no per-row array, state only for a pressable row', () => {
    expect(row).toContain('rowStyleCache');
    expect(row).toContain('WeakMap');
    expect(row).not.toMatch(/Animated|useNativeDriver|useRef|useEffect|useMemo|useCallback/);
    expect(row).not.toMatch(/style=\{\[/);
    // Story 35.2: two, the whole-row button and the text-column button (`bodyPress`); a plain row has no state at all.
    expect((row.match(/useState|useFocusRing\(/g) ?? []).length).toBe(2);
    // Story 36.2: the whole-row button's ring is told when the row is disabled (`useFocusRing({ disabled })`), so a disabled row is never focused.
    expect(row).toMatch(/function PressableRow[\s\S]*useFocusRing\((\{ disabled: body\.disabled \})?\)/);
    expect(row).toMatch(/function BodyPressable[\s\S]*useFocusRing\(\)/);
    expect(row).not.toMatch(/function (StaticRow|RowBody)[\s\S]{0,400}useFocusRing/);
  });

  it('Story 35.2: four optional props, drawn only when passed, with no change to a row that passes none', () => {
    expect(row).toContain('leading?: string;');
    expect(row).toContain('detail?: string;');
    expect(row).toContain('minHeight?: number;');
    expect(row).toContain('bodyPress?: BodyPress;');
    expect(row).toContain('{leading ? (');
    expect(row).toContain('{detail ? (');
    expect(row).toContain('<Text variant="heading" style={styles.leading}>');
    expect(row).toContain('truncate="two-lines"');
    // The default minimum is still the spec's 56, and a taller one comes from a cached set, never a per-row object.
    expect(row).toContain('buildRowStyles(spec, spec.minHeight, inCard)');
    expect(row).toContain('if (minHeight === undefined || !(minHeight > spec.minHeight)) return cached.standard;');
    expect(row).toContain('cached.taller.set(minHeight, taller)');
  });

  it('Story 35.6: leadingNumeral is one more optional prop, a stat-numeral before the text column, and a row that omits it is unchanged', () => {
    expect(row).toContain('leadingNumeral?: string;');
    expect(row).toContain('{leadingNumeral ? (');
    expect(row).toContain('<Text variant="stat-numeral" style={styles.leading}>');
    expect(row).toContain('leading: { flexShrink: 0 }');
    expect(row.indexOf('{leadingNumeral ? (')).toBeLessThan(row.indexOf('{leading ? ('));
    expect(row.indexOf('{leading ? (')).toBeLessThan(row.indexOf('{bodyPress ? ('));
  });

  it('an expandable body carries one turning caret cue after the text column: caret-right turned 90deg when folded and -90deg when open, never a second icon', () => {
    expect(row).toContain("cueClosed: { flexShrink: 0, marginStart: spacingTokens['2'], marginTop: spacingTokens['1'], transform: [{ rotate: '90deg' }] },");
    expect(row).toContain("cueOpen: { flexShrink: 0, marginStart: spacingTokens['2'], marginTop: spacingTokens['1'], transform: [{ rotate: '-90deg' }] },");
    expect(row).toContain('<View style={press.expanded ? styles.cueOpen : styles.cueClosed}>');
    const body = row.slice(row.indexOf('function BodyPressable'), row.indexOf('<FocusRing visible={focus.focused} radius={0} />'));
    expect(body.match(/<Icon name="caret-right"/g)).toHaveLength(1);
    expect(body.indexOf('<View style={styles.text}>{children}</View>')).toBeGreaterThan(-1);
    expect(body.indexOf('<View style={styles.text}>{children}</View>')).toBeLessThan(body.indexOf('styles.cueOpen'));
  });

  it('Story 36.8: variant="detail" is one more optional prop, a static label-and-value row that wraps, and a row that omits it is unchanged', () => {
    expect(row).toContain("export type ListRowVariant = 'default' | 'detail';");
    expect(row).toContain('variant?: ListRowVariant;');
    expect(row).toContain("variant = 'default',");
    expect(row).toContain("const detailRow = variant === 'detail';");
    // The label is body-small text-secondary at the start, the value body-strong; neither is truncated.
    const detail = row.slice(row.indexOf('if (detailRow) {'), row.indexOf('const hasTrailing = trailing !== undefined && trailing !== null;\n  const lines'));
    expect(detail).toContain('<Text variant={spec.detailLabelType} themeColor="textSecondary" style={styles.detailLabel}>');
    expect(detail).toContain('<Text variant={spec.detailValueType} style={styles.detailValue}>');
    expect(detail).not.toMatch(/truncate|numberOfLines|ellipsizeMode/);
    // A value too long for the line wraps to a second line at the start edge, with every style a shared constant (no per-row array).
    expect(row).toContain("detailWrap: { flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', rowGap: spacingTokens['1'] }");
    expect(row).toContain('detail: [styles.content, content, styles.detailWrap] as const,');
    // It is never pressable and never draws a caret.
    expect(row).toContain('const onPress = detailRow ? undefined : onPressProp;');
    expect(row).toContain('showCaret: !detailRow && (caret ??');
  });

  it('Story 35.2: bodyPress makes the text column its own button with an expanded state and leaves trailing a separate control', () => {
    expect(row).toContain('accessibilityState={press.expanded ? EXPANDED : COLLAPSED}');
    expect(row).toContain('accessibilityLabel={press.label}');
    expect(row).toMatch(/<BodyPressable press=\{bodyPress\} shared=\{shared\}>/);
    expect(row).toContain('onPress && !bodyPress ? (');
    expect(row).toContain('&& !body.bodyPress');
    expect(row).toMatch(/const EXPANDED = Object\.freeze\(\{ expanded: true \}\)/);
    expect(row).toMatch(/const COLLAPSED = Object\.freeze\(\{ expanded: false \}\)/);
  });

  it('draws the story anatomy: a divider that starts at the content edge, an icon only when passed, a caret, a pressed surface', () => {
    expect(row).toContain('borderBottomWidth: StyleSheet.hairlineWidth');
    expect(row).toContain('paddingStart');
    expect(row).toContain('{icon ? (');
    expect(row).toContain('caret-right');
    expect(row).toContain('pressedBackground');
    expect(row).toMatch(/accessibilityRole=\{accessibilityRole \?\? 'button'\}/);
  });

  it('draws no box and no icon chip, and the old ListItem is gone (Story 38.3 removed it once nothing imported it)', () => {
    expect(row).not.toMatch(/IconChip|borderRadius|borderWidth: 1\b/);
    expect(existsSync(join(SRC, 'components/ui/ListItem.tsx'))).toBe(false);
  });
});

describe('SectionHeader (AC 1)', () => {
  const header = code(source('SectionHeader'));

  it('is role header, label, text-secondary, capitals in English only', () => {
    expect(header).toContain('accessibilityRole="header"');
    expect(header).toContain('variant="label"');
    expect(header).toContain('themeColor="textSecondary"');
    expect(header).toContain("uppercaseLabels(i18n.language) ? 'section-header' : undefined");
  });

  it('See all is an end-edge button with a 44 (48 on Android) hit area, drawn only when a handler is passed', () => {
    expect(header).toContain('{onSeeAll ? <SeeAll');
    expect(header).toContain('hitSlopFor(TOUCH_MIN.android, TOUCH_MIN.ios, Platform.OS)');
    expect(header).toContain("t('common.seeAll')");
  });
});

describe('StatNumeral (AC 2)', () => {
  const stat = code(source('StatNumeral'));

  it('is one accessibility element, renders nothing without a value, and uses the numeral or the name style', () => {
    expect(stat).toContain('<View style={styles.container} accessible accessibilityLabel={content.label}');
    expect(stat).toContain('if (!content) return null;');
    expect(stat).toContain('STAT_NUMERAL.nameType');
    expect(stat).toContain('STAT_NUMERAL.numeralType');
    expect(stat).not.toMatch(/Card|backgroundColor|borderWidth/);
  });

  it('never ellipsises a name', () => {
    expect(stat).not.toMatch(/numberOfLines|truncate/);
  });
});

/** The `<StatNumeral ...>` opening tags in `text` that carry no `spoken=` prop. Scans each tag to its closing `>` outside braces and quotes, so an arrow function or a
 * comparison inside an attribute does not end it early. */
export function statNumeralTagsWithoutSpoken(text: string): string[] {
  const missing: string[] = [];
  let from = 0;
  for (;;) {
    const start = text.indexOf('<StatNumeral', from);
    if (start === -1) return missing;
    let depth = 0;
    let quote: string | null = null;
    let end = text.length;
    for (let i = start + '<StatNumeral'.length; i < text.length; i++) {
      const ch = text[i];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || (depth > 0 && ch === '`')) quote = ch;
      else if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (ch === '>' && depth === 0) {
        end = i + 1;
        break;
      }
    }
    const tag = text.slice(start, end);
    if (!/\sspoken=/.test(tag)) missing.push(tag);
    from = end;
  }
}

describe('every StatNumeral caller passes a spoken form (closes the Epic 32 closure-review deferral, Story 35.4)', () => {
  // The component itself is unchanged: `spoken` stays optional for the design check page, which shows the bare digits on purpose. No screen uses it today (the Streak
  // tab's numeral is the count-up of Story 34.4), so the list below is empty; the first screen to use one must pass `spoken` or this fails.
  it('every <StatNumeral outside components/ui and dev/DesignCheck.tsx has a spoken= prop', () => {
    const offenders = sourceFiles(SRC)
      .filter((file) => !file.includes(`${join(SRC, 'components/ui')}/`) && !file.endsWith('dev/DesignCheck.tsx'))
      .flatMap((file) => statNumeralTagsWithoutSpoken(readFileSync(file, 'utf8')).map((tag) => `${file.slice(SRC.length)}: ${tag}`));
    expect(offenders).toEqual([]);
  });

  it('the scanner can see a call without spoken, and one with it (positive control)', () => {
    expect(statNumeralTagsWithoutSpoken('<StatNumeral value={weeks} caption={c} />')).toHaveLength(1);
    expect(statNumeralTagsWithoutSpoken('<StatNumeral\n  value={rows.filter((r) => r.n > 1).length}\n  caption="x"\n/>')).toHaveLength(1);
    expect(statNumeralTagsWithoutSpoken('<StatNumeral value={weeks} caption={c} spoken={t("a.b", { count: weeks })} />')).toEqual([]);
    expect(statNumeralTagsWithoutSpoken('<StatNumeral\n  value={3}\n  spoken="3 weeks in a row"\n/>')).toEqual([]);
    expect(statNumeralTagsWithoutSpoken('<Other value={3} />')).toEqual([]);
  });
});

describe('Avatar and GymLogo (AC 2, AC 3)', () => {
  const avatar = code(source('Avatar'));
  const logo = code(source('GymLogo'));

  it('use the image library the app already uses and add no dependency', () => {
    expect(avatar).toContain("from 'expo-image'");
    expect(logo).toContain("from 'expo-image'");
    const pkg = JSON.parse(readFileSync(join(SRC, '../package.json'), 'utf8')) as { dependencies: Record<string, string> };
    expect(pkg.dependencies['expo-image']).toBeDefined();
  });

  it('the avatar takes its content from avatarContent, covers the circle and falls back when the photo fails', () => {
    expect(avatar).toContain('avatarContent(name');
    expect(avatar).toContain('contentFit="cover"');
    expect(avatar).toContain('onError={() => setFailedUri(content.uri)}');
    expect(avatar).toContain('<Icon name="user"');
    expect(avatar).toContain('maxFontSizeMultiplier={spec.letterMaxScale}');
  });

  it('the avatar and the logo are hidden from assistive technology unless a label is passed', () => {
    for (const text of [avatar, logo]) {
      expect(text).toContain("accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants'");
      expect(text).toContain('accessibilityLabel ?');
    }
  });

  it('the logo is contained, never recoloured, and renders nothing when there is none or it failed', () => {
    expect(logo).toContain('contentFit={spec.contentFit}');
    expect(logo).toContain('if (source === null) return null;');
    expect(logo).not.toMatch(/tintColor|tint=|cover|placeholder/);
  });

  it('the logo holds no gym data: its only state is the address that failed', () => {
    expect((logo.match(/useState/g) ?? []).length).toBe(2); // the import and the one call
    expect(logo).toContain('useState<string | null>(null)');
    expect(logo).not.toMatch(/useGym|useSession|supabase|AsyncStorage|useEffect/);
  });
});

describe('BackControl (AC 4)', () => {
  const back = code(source('BackControl'));

  it('is labelled from the common catalogue through the spec, with the hit area from the platform', () => {
    expect(back).toContain('t(spec.labelKey)');
    expect(back).toContain('backControlSpec(kind, Platform.OS)');
    expect(back).toContain('width: spec.hit, height: spec.hit');
    // Story 36.3: a disabled control also looks it (the glyph drops to text-tertiary); retargeted, not weakened: the enabled glyph is still text-primary.
    expect(back).toContain("<Icon name={spec.icon} size={spec.iconSize} color={disabled ? 'text-tertiary' : 'text-primary'} />");
    expect(back).toContain('accessibilityState={disabled ? { disabled: true } : undefined}');
  });

  it('replaces nothing yet: no screen imports it', () => {
    for (const path of sourceFiles(join(SRC, 'app'))) {
      if (path.includes('/dev/')) continue;
      const text = readFileSync(path, 'utf8');
      for (const name of COMPONENTS) {
        // Story 35.3: Calendar is the first screen to adopt the back control (UX-DR81); each later screen story adds its file here.
        if (name === 'BackControl' && BACK_CONTROL_ADOPTERS.some((adopter) => path.endsWith(adopter))) continue;
        if (name === 'SheetHeader' && SHEET_HEADER_ADOPTERS.some((adopter) => path.endsWith(adopter))) continue;
        if (name === 'SectionHeader' && SECTION_HEADER_ADOPTERS.some((adopter) => path.endsWith(adopter))) continue;
        if (name === 'ListRow' && LIST_ROW_ADOPTERS.some((adopter) => path.endsWith(adopter))) continue;
        if (name === 'Avatar' && AVATAR_ADOPTERS.some((adopter) => path.endsWith(adopter))) continue;
        if (name === 'GymLogo' && GYM_LOGO_ADOPTERS.some((adopter) => path.endsWith(adopter))) continue;
        expect(text, `${path} imports ${name}`).not.toMatch(new RegExp(`components/ui/${name}['"]`));
      }
    }
  });
});

describe('BottomSheet and SheetHeader (AC 5)', () => {
  const sheet = code(source('BottomSheet'));
  const header = code(source('SheetHeader'));

  it('is a modal over the existing Modal precedent, with no new dependency', () => {
    expect(sheet).toContain('<Modal');
    expect(sheet).toContain('onRequestClose={onClose}');
    const imports = [...sheet.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    for (const spec of imports) expect(spec.startsWith('@/') || ['react', 'react-native', 'react-native-safe-area-context'].includes(spec), spec).toBe(true);
  });

  it('animates on the native driver from one value and honours Reduce Motion', () => {
    expect(sheet).toContain('useNativeDriver: true');
    expect(sheet).not.toContain('useNativeDriver: false');
    expect((sheet.match(/new Animated\.Value/g) ?? []).length).toBe(2); // progress and the drag offset
    expect(sheet).toContain('useReduceMotion()');
    expect(sheet).toContain('sheetMotion(phase, reduceMotion)');
    expect(sheet).toContain('reduceMotion ? 0 :');
  });

  it('closes four ways: swipe, scrim, Android back and the visible control', () => {
    expect(sheet).toContain('PanResponder.create');
    expect(sheet).toContain('dismissOnRelease(latest.current.closeDisabled, g.dy, g.vy, latest.current.sheetHeight)');
    expect(sheet).toContain('canDismiss(latest.current.closeDisabled)');
    expect(sheet).toContain('shouldUnmountAfterExit(finished, visible, latest.current.alive)');
    expect(sheet).toContain('onPress={requestClose}');
    expect(sheet).toContain('onRequestClose={onClose}');
    expect(sheet).toMatch(/<SheetHeader[^>]*onClose=\{requestClose\}/);
    expect(header).toContain('<BackControl kind="close" onPress={onClose}');
  });

  it('is modal for assistive technology, focuses the title on open and returns focus to the opener', () => {
    expect(sheet).toContain('accessibilityViewIsModal');
    expect(sheet).toContain('onAccessibilityEscape={requestClose}');
    expect(sheet).toContain('focusElement(titleRef)');
    expect(sheet).toContain('returnFocusRef');
    expect(sheet).toContain('focusElement(target)');
  });

  it('is one level only', () => {
    expect(sheet).toContain('createSheetRegistry()');
    expect(sheet).toContain('registry.tryOpen(id)');
    expect(sheet).toContain('registry.close(id)');
  });

  it('the grabber carries the label and a dismiss action; the title is a header element; Close is the close control', () => {
    expect(header).toContain("t('sheet.dragHandle')");
    expect(header).toContain("accessibilityActions={[{ name: 'dismiss', label: closeLabel }]}");
    expect(header).toContain('onAccessibilityAction');
    expect(header).toContain('accessibilityRole="header"');
    expect(header).toContain('<Text variant="heading">');
  });

  it('the Log entry sheet (Story 36.3) is a BottomSheet, no longer a hand-rolled Modal', () => {
    const text = read('components/LogEntrySheet.tsx');
    expect(text).toContain('<BottomSheet');
    expect(text).not.toMatch(/<Modal|SafeAreaView/);
  });

  it('a sheet that holds a field is lifted above the keyboard, can be full height and can pin its primary action (Story 36.3, additive props)', () => {
    expect(sheet).toContain('<KeyboardAvoidingView style={styles.root} testID={testID} enabled={avoidKeyboard} behavior={sheetKeyboardBehavior(Platform.OS)}>');
    expect(sheet).toContain('...sheetSize(windowHeight, fullHeight),');
    expect(sheet).toContain('{hasFooter ? <View style={footerStyle}>{footer}</View> : null}');
    // The bottom inset is added once: by the footer when there is one, by the body otherwise.
    expect(sheet).toContain("paddingBottom: hasFooter ? spacingTokens['3'] : insets.bottom + spacingTokens['4']");
    // None of the three changes a sheet that does not pass it.
    expect(sheet).toContain('fullHeight = false, avoidKeyboard = false, footer,');
    // The keyboard-avoiding wrapper is the one `react-native` already ships: still no new dependency.
    expect(sheet).toContain('KeyboardAvoidingView');
  });

  it('the badge detail sheet (Story 35.9) is a BottomSheet, no longer a hand-rolled Modal', () => {
    const text = read('components/BadgeDetailSheet.tsx');
    expect(text).toContain('<BottomSheet');
    expect(text).toContain('title={view.name}');
    expect(text).not.toMatch(/<Modal|SafeAreaView|rgba/);
  });

  it('the Shield explainer (Story 35.5) is a BottomSheet, no longer a hand-rolled Modal', () => {
    const text = read('components/ShieldExplainerSheet.tsx');
    expect(text).toContain('<BottomSheet');
    expect(text).toContain('title={view.title}');
    expect(text).not.toMatch(/<Modal|SafeAreaView|rgba/);
  });
});

describe('design check Structure section (AC 6)', () => {
  const page = read('dev/DesignCheck.tsx');

  it('shows every component, the missing stat value, the three avatar sizes, the logo with and without, and a sheet', () => {
    expect(page).toContain('function StructureSection()');
    expect(page).toContain('<StructureSection />');
    for (const name of ['ListRow', 'SectionHeader', 'StatNumeral', 'Avatar', 'GymLogo', 'BackControl', 'BottomSheet']) expect(page, name).toContain(`<${name}`);
    expect(page).toContain('value={null}');
    expect(page).toContain('([36, 72, 96] as const)');
    expect(page).toContain('uri={null}');
    expect(page).toContain('kind="back"');
    expect(page).toContain('kind="close"');
    expect(page).toContain('returnFocusRef={opener}');
  });
});

describe('strings', () => {
  const en = JSON.parse(read('locales/en.json')) as { common: Record<string, string>; sheet: Record<string, string> };
  const fr = JSON.parse(read('locales/fr.json')) as { common: Record<string, string>; sheet: Record<string, string> };

  it('the new keys exist in English and French', () => {
    expect(en.common.seeAll).toBe('See all');
    expect(fr.common.seeAll).toBeTruthy();
    expect(en.sheet.dragHandle).toBe('Drag handle');
    expect(fr.sheet.dragHandle).toBeTruthy();
  });

  it('the back and close labels the controls use are in both catalogues', () => {
    expect(en.common.back).toBe('Back');
    expect(en.common.close).toBe('Close');
    expect(fr.common.back).toBeTruthy();
    expect(fr.common.close).toBeTruthy();
  });
});
