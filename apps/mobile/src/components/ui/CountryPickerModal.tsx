import { useCallback, useMemo, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, useWindowDimensions, type HostInstance } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { CountryRow } from '@/components/ui/CountryRow';
import { Input } from '@/components/ui/Input';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { countryRowStacks } from '@/lib/largeFontLayout';
import { filterCountries } from '@/lib/countrySearch';

export interface PickerCountry {
  code: string;
  name: string;
  callingCode: string;
}

export interface CountryPickerModalProps {
  visible: boolean;
  onClose: () => void;
  countries: PickerCountry[];
  selectedCode?: string;
  onSelect: (code: string) => void;
  /** Story 37.2: the opener's ref (the country-code button); the screen reader's focus returns to it after the sheet closes. */
  returnFocusRef?: RefObject<HostInstance | null>;
}

/**
 * Story 37.2 (FR-256, UX-DR33, UX-DR40, UX-DR87, UX-DR163; EXPERIENCE MA-02 "Country picker"; DESIGN.md `sheet-country-picker`): the sheet `PhoneInput` opens. The shared
 * `BottomSheet` at full height (the grabber, the title "Select country" that takes focus on open, the visible Close, swipe-down, scrim tap and Android back, all shared), over
 * the shared `Input` for the search and a `FlatList` of `CountryRow`s (`listBody`: the list is the sheet's own scrolling body, so it stays virtualised and does not sit in a
 * scroll view). The search and the flag are `lib/countrySearch.ts`, moved out unchanged; the list stays in the caller's (alphabetical) order. Selecting a row selects, closes
 * and clears the query; any other way out clears it too. An empty result is one announced line, "No country matches". The countries are local data, so the sheet has no
 * loading or error state of its own. Used by the Phone step, Renew and Pay for session through `PhoneInput`, none of whose call sites changed.
 *
 * The search field takes no `autoFocus`: focus belongs on the title when the sheet opens (UX-DR87), and a keyboard raised over a full-height list would hide it.
 */
const styles = StyleSheet.create({
  list: { flex: 1 },
  empty: { paddingTop: spacingTokens['4'] },
});

const keyExtractor = (item: PickerCountry) => item.code;

export function CountryPickerModal({ visible, onClose, countries, selectedCode, onSelect, returnFocusRef }: CountryPickerModalProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const stacked = countryRowStacks(fontScale);

  const filtered = useMemo(() => filterCountries(countries, query), [countries, query]);

  const handleClose = useCallback(() => {
    setQuery('');
    onClose();
  }, [onClose]);

  const handleSelect = useCallback(
    (code: string) => {
      setQuery('');
      onSelect(code);
    },
    [onSelect],
  );

  const renderItem = useCallback(
    ({ item }: { item: PickerCountry }) => (
      <CountryRow code={item.code} name={item.name} callingCode={item.callingCode} selected={item.code === selectedCode} stacked={stacked} onSelect={handleSelect} />
    ),
    [selectedCode, stacked, handleSelect],
  );

  return (
    <BottomSheet visible={visible} onClose={handleClose} title={t('phoneInput.selectCountry')} returnFocusRef={returnFocusRef} fullHeight avoidKeyboard listBody>
      <Input
        label={t('phoneInput.searchCountry')}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />
      <FlatList
        style={styles.list}
        data={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        ListEmptyComponent={
          <LiveAlert message={t('phoneInput.noCountryMatches')} style={styles.empty}>
            <Text variant="body" themeColor="textSecondary">
              {t('phoneInput.noCountryMatches')}
            </Text>
          </LiveAlert>
        }
      />
    </BottomSheet>
  );
}
