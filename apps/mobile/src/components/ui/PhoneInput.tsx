import { useEffect, useMemo, useRef, useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, TextInput, useWindowDimensions, View, type HostInstance, type TextInputInstance } from 'react-native';
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import { isTargetCountry, TARAMONEY_SUPPORTED_COUNTRIES } from '@gymos/types';

import { CountryPickerModal, type PickerCountry } from '@/components/ui/CountryPickerModal';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { COUNTRY_NAMES } from '@/constants/countryNames';
import { spacingTokens } from '@/constants/tokens';
import { useBoldText } from '@/hooks/use-bold-text';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { useTextSize } from '@/lib/textSizeStore';
import { i18n as mobileI18n } from '@/lib/i18n';
import { phoneRowStacks } from '@/lib/largeFontLayout';
import { phoneExample } from '@/lib/phoneExample';
import { useScheme } from '@/lib/theme-context';
import { resolveTypography } from '@/lib/typography';
import { inputSpec } from '@/lib/ui/inputSpec';

// Story 16.2 (mirrors Story 16.1's web PhoneInput AC #8): every phone field
// defaults to Cameroon -- matches every existing call site's own
// `+237`-prefix default (`onboarding/phone.tsx`'s `COUNTRY_PREFIX`,
// `renew.tsx`'s `DEFAULT_PHONE_PREFIX`), so switching to `PhoneInput`
// doesn't change default behavior.
const DEFAULT_COUNTRY: CountryCode = 'CM';

interface CountryOption extends PickerCountry {
  code: CountryCode;
}

function buildGlobalCountries(locale: 'en' | 'fr'): CountryOption[] {
  // Owner decision 2026-11-25: the picker offers Sub-Saharan Africa only (packages/types subSaharanAfrica). A saved number from another country is kept as an
  // extra option below, so it still displays and can be edited.
  return getCountries()
    .filter((code) => isTargetCountry(code) && Boolean(COUNTRY_NAMES[code]))
    .map((code) => ({
      code,
      name: COUNTRY_NAMES[code][locale],
      callingCode: getCountryCallingCode(code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

function optionForCountry(code: CountryCode, locale: 'en' | 'fr'): CountryOption {
  return { code, name: COUNTRY_NAMES[code]?.[locale] ?? code, callingCode: getCountryCallingCode(code) };
}

function buildTaraMoneyCountries(): CountryOption[] {
  return TARAMONEY_SUPPORTED_COUNTRIES.map((country) => ({
    code: country.code as CountryCode,
    name: country.name,
    callingCode: country.callingCode,
  }));
}

export interface PhoneInputProps {
  value: string | null;
  onChange: (value: string | null) => void;
  /** @default "global" */
  countries?: 'global' | 'tara-money';
  disabled?: boolean;
  autoFocus?: boolean;
  /** Epic 36 review: the accessible name of the number field (the visible label of the screen), so a screen reader does not read an unnamed text box. */
  accessibilityLabel?: string;
  /** Epic 36 review: read after the name: the helper line and, while one shows, the field error (React Native has no error-message link, so the hint carries it). The example
   * line, while it shows, is read after it. */
  accessibilityHint?: string;
  /** Story 37.1: draw the helper example under the row, "Example: +237 6 XX XX XX XX" derived from the selected country (`lib/phoneExample.ts`). Off by default. */
  showExample?: boolean;
  /** Story 37.1: the line a country with no example shows in its place (the screen's generic helper). Used only with `showExample`. */
  exampleFallback?: string;
  /** Story 37.1: told whether the number field is empty, on every edit and on an external reset (the screen disables Continue only while it is empty). Off by default. */
  onEmptyChange?: (empty: boolean) => void;
  /** Story 37.1: the number field lost focus (the screen validates on blur after an edit). Off by default. */
  onNumberBlur?: () => void;
  /** Story 37.1: the number field shows its danger border (the screen's own error line is under it). Off by default. */
  invalid?: boolean;
  /** Story 37.1 [ASSUMPTION]: `textContentType="telephoneNumber"` and `autoComplete="tel"` on the number field. Off by default; the owner checks an autofilled international number does not double the country code. */
  telephoneAutofill?: boolean;
  /** Story 37.1: the number field, so a screen can move focus to it on a failed submit. */
  ref?: Ref<TextInputInstance>;
}

/**
 * Story 16.2: mobile country-picker phone field, mirroring the web
 * `PhoneInput` Story 16.1 built (`apps/dashboard`/`apps/super-admin`'s
 * `components/ui/phone-input.tsx`) -- same controlled `value`/`onChange`
 * contract, same default-country-fallback and external-reset handling, but
 * built on React Native's `Modal`+`FlatList` instead of shadcn
 * `Popover`+`Command`, and a static `COUNTRY_NAMES` table instead of runtime
 * `Intl.DisplayNames` (see that file's own header comment for why). `onChange`
 * always emits a valid E.164 string or `null` -- never a partial/invalid one.
 */
export function PhoneInput({
  value,
  onChange,
  countries = 'global',
  disabled,
  autoFocus,
  accessibilityLabel,
  accessibilityHint,
  showExample = false,
  exampleFallback,
  onEmptyChange,
  onNumberBlur,
  invalid = false,
  telephoneAutofill = false,
  ref,
}: PhoneInputProps) {
  const theme = useTheme();
  const accent = useAccent();
  const bold = useBoldText();
  const size = useTextSize();
  const scheme = useScheme();
  const { fontScale } = useWindowDimensions();
  const { t } = useTranslation();
  const [pickerVisible, setPickerVisible] = useState(false);
  // Story 37.2: the country-code button, so the screen reader's focus returns to it when the picker closes.
  const countryButtonRef = useRef<HostInstance>(null);

  const baseOptions = useMemo(
    () => (countries === 'tara-money' ? buildTaraMoneyCountries() : buildGlobalCountries(mobileI18n.language === 'fr' ? 'fr' : 'en')),
    // mobileI18n.language changes trigger a re-render app-wide on language
    // switch (every useTranslation() consumer), but isn't itself a React
    // dependency this hook can list -- re-reading it in the memo body on
    // every render this component takes is intentional here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [countries, mobileI18n.language],
  );
  // A value already held from outside the offered list keeps its own country as an extra option: without it the field would fall back to Cameroon with an
  // empty number and blank the saved phone on the next edit.
  const heldCountry = useMemo(() => (value ? ((parsePhoneNumberFromString(value)?.country as CountryCode | undefined) ?? null) : null), [value]);
  const options = useMemo(() => {
    if (!heldCountry || baseOptions.some((option) => option.code === heldCountry)) return baseOptions;
    const locale = mobileI18n.language === 'fr' ? 'fr' : 'en';
    return [...baseOptions, optionForCountry(heldCountry, locale)].sort((a, b) => a.name.localeCompare(b.name, locale));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseOptions, heldCountry, mobileI18n.language]);

  function deriveFromValue(nextValue: string | null): { country: CountryCode; nationalNumber: string } {
    const parsed = nextValue ? parsePhoneNumberFromString(nextValue) : undefined;
    if (parsed?.country && options.some((option) => option.code === parsed.country)) {
      return { country: parsed.country as CountryCode, nationalNumber: parsed.nationalNumber };
    }
    // A value that doesn't parse as valid E.164 (a legacy pre-convention
    // record, or no value at all) falls back to the default Cameroon
    // selection with an empty national number, rather than rendering
    // broken/unparseable state -- same fallback Story 16.1 built for the
    // identical scenario on web.
    return { country: DEFAULT_COUNTRY, nationalNumber: '' };
  }

  const [{ country, nationalNumber }, setFieldState] = useState(() => deriveFromValue(value));

  // Every call site coerces the `null` this component emits for an
  // invalid/empty number into `""` before storing it in its own form state
  // and passing it back down (`onChange={(v) => setPhone(v ?? '')}` /
  // `onChange={(v) => setPayerPhone(v ?? DEFAULT_PHONE_PREFIX)}`) -- `null`
  // and `""` must be treated as the same "empty" value on both sides of this
  // comparison, or an external round-trip reads as a real reset and snaps a
  // just-picked country back to the default before the user ever sees it
  // stick. This is the exact bug Story 16.1 found and fixed in manual QA for
  // the identical web component -- replicated here up front rather than
  // reintroducing it.
  function normalizeEmpty(v: string | null): string | null {
    return v === '' ? null : v;
  }

  const lastEmitted = useRef<string | null>(normalizeEmpty(value));
  useEffect(() => {
    const normalizedValue = normalizeEmpty(value);
    if (normalizedValue === lastEmitted.current) return;
    lastEmitted.current = normalizedValue;
    const next = deriveFromValue(value);
    setFieldState(next);
    onEmptyChange?.(next.nationalNumber === '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Story 37.1: both boxes take the shared field look through `inputSpec` (the `Input` component's own table), so they cannot drift from it: `surface` fill, `border-strong`
  // border, radius 12, 52 high, a 2-point `accent-fill` border and the focus ring on focus, the danger border when flagged, and (Epic 36 review: never opacity alone)
  // the raised fill and the tertiary text while disabled.
  const numberFocus = useFocusRing({ disabled, onBlur: onNumberBlur });
  const buttonFocus = useFocusRing({ disabled });
  const numberSpec = useMemo(
    () => inputSpec({ focused: numberFocus.focused, filled: nationalNumber !== '', error: invalid, disabled: Boolean(disabled) }, theme.colors, accent),
    [numberFocus.focused, nationalNumber, invalid, disabled, theme.colors, accent],
  );
  const buttonSpec = useMemo(() => inputSpec({ focused: buttonFocus.focused, filled: true, error: false, disabled: Boolean(disabled) }, theme.colors, accent), [buttonFocus.focused, disabled, theme.colors, accent]);
  const type = resolveTypography('body', bold, size);
  const stacked = phoneRowStacks(fontScale);

  const selectedOption = options.find((option) => option.code === country);

  function emit(nextCountry: CountryCode, nextNationalNumber: string) {
    const parsed = nextNationalNumber ? parsePhoneNumberFromString(nextNationalNumber, nextCountry) : undefined;
    const next = parsed?.isValid() ? parsed.number : null;
    lastEmitted.current = normalizeEmpty(next);
    onChange(next);
  }

  // Story 37.2: a full-height sheet never opens under the number field's keyboard.
  function handleOpenPicker() {
    Keyboard.dismiss();
    setPickerVisible(true);
  }

  function handleSelectCountry(code: string) {
    const nextCountry = code as CountryCode;
    setFieldState({ country: nextCountry, nationalNumber });
    setPickerVisible(false);
    emit(nextCountry, nationalNumber);
  }

  function handleNationalNumberChange(text: string) {
    const digits = text.replace(/[^0-9]/g, '');
    setFieldState({ country, nationalNumber: digits });
    onEmptyChange?.(digits === '');
    emit(country, digits);
  }

  const exampleLine = !showExample ? null : (() => {
    const example = phoneExample(country);
    return example ? t('phoneInput.example', { example }) : (exampleFallback ?? null);
  })();
  const fieldHint = [accessibilityHint, exampleLine].filter(Boolean).join(' ') || undefined;
  const callingCode = selectedOption?.callingCode ?? getCountryCallingCode(DEFAULT_COUNTRY);

  return (
    <>
      <View style={[styles.row, stacked ? styles.rowStacked : null]}>
        <Pressable
          ref={countryButtonRef}
          accessibilityRole="button"
          accessibilityLabel={t('phoneInput.selectCountry')}
          accessibilityValue={{ text: `+${callingCode}` }}
          disabled={disabled}
          onPress={handleOpenPicker}
          onFocus={buttonFocus.onFocus}
          onBlur={buttonFocus.onBlur}
          style={[
            styles.box,
            stacked ? styles.buttonStacked : null,
            { backgroundColor: buttonSpec.background, borderColor: buttonSpec.border, borderWidth: buttonSpec.borderWidth, borderRadius: buttonSpec.radius, minHeight: buttonSpec.minHeight, paddingHorizontal: buttonSpec.paddingHorizontal },
          ]}
          accessibilityState={{ disabled: Boolean(disabled) }}>
          <Text variant="body" style={{ color: buttonSpec.textColor }}>
            +{callingCode}
          </Text>
          <FocusRing visible={buttonSpec.ring} radius={buttonSpec.radius} />
        </Pressable>
        <View
          style={[
            styles.box,
            stacked ? null : styles.numberBox,
            { backgroundColor: numberSpec.background, borderColor: numberSpec.border, borderWidth: numberSpec.borderWidth, borderRadius: numberSpec.radius, minHeight: numberSpec.minHeight, paddingHorizontal: numberSpec.paddingHorizontal },
          ]}>
          <TextInput
            ref={ref}
            value={nationalNumber}
            onChangeText={handleNationalNumberChange}
            onFocus={numberFocus.onFocus}
            onBlur={numberFocus.onBlur}
            keyboardAppearance={scheme}
            keyboardType="number-pad"
            textContentType={telephoneAutofill ? 'telephoneNumber' : undefined}
            autoComplete={telephoneAutofill ? 'tel' : undefined}
            editable={!disabled}
            autoFocus={autoFocus}
            placeholderTextColor={numberSpec.placeholderColor}
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={fieldHint}
            accessibilityState={{ disabled: Boolean(disabled) }}
            style={[styles.input, { color: numberSpec.textColor, fontFamily: type.fontFamily, fontSize: type.fontSize }]}
          />
          <FocusRing visible={numberSpec.ring} radius={numberSpec.radius} />
        </View>
      </View>
      {exampleLine ? (
        <Text variant="body-small" themeColor="textSecondary">
          {exampleLine}
        </Text>
      ) : null}
      <CountryPickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        countries={options}
        selectedCode={country}
        onSelect={handleSelectCountry}
        returnFocusRef={countryButtonRef}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['2'] },
  rowStacked: { flexDirection: 'column', alignItems: 'stretch' },
  box: { justifyContent: 'center' },
  buttonStacked: { alignSelf: 'flex-start' },
  numberBox: { flex: 1 },
  input: { paddingVertical: spacingTokens['3'], flexShrink: 1 },
});
