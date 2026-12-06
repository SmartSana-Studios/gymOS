import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { GymLogo } from '@/components/ui/GymLogo';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { GATE_LOGO_SIZE, gateIdentityStacks, type GateIdentityView } from '@/lib/gateIdentity';

/**
 * Story 37.9 (FR-261, UX-DR184, UX-DR207, MA-31 and MA-32): the identity block at the top of a gate screen, drawn from props. `hero-top` of space above, then the
 * gym's `GymLogo` (40, unclipped on `surface-raised`, never recoloured, hidden from assistive technology, nothing at all when there is no logo or it fails to load)
 * and the gym's name at `body-strong`, start-aligned, wrapping and never ellipsised, each only when it was read. Above 130% font scale the name drops under the logo
 * so it keeps the full width. The slot keeps the logo's height from the first frame, so what is under it does not move when the read finishes; with nothing read it is
 * empty (no skeleton, no spinner, no error, no placeholder box). The screen reader reads the name once, as text. Platform colours only: a gym's accent never shows on a
 * gate. Props only, memoised.
 *
 * Ladder look (2026-12-06): `onPhoto` is the identity inside the gate's photo card (the card brings its own padding and the photo its own top), so the slot keeps only the
 * logo's height (no `hero-top` above it); it still reserves that height whether or not anything was read.
 */
function GateIdentityBase({ name, logoUri, onPhoto = false }: GateIdentityView & { onPhoto?: boolean }) {
  const { fontScale } = useWindowDimensions();
  const stacked = gateIdentityStacks(fontScale);
  return (
    <View style={[styles.slot, onPhoto && styles.slotOnPhoto]}>
      {name !== null || logoUri !== null ? (
        <View style={stacked ? styles.stacked : styles.row}>
          <GymLogo uri={logoUri} size={GATE_LOGO_SIZE} />
          {name !== null ? (
            <Text variant="body-strong" style={stacked ? styles.nameStacked : styles.name}>
              {name}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export const GateIdentity = memo(GateIdentityBase);

const styles = StyleSheet.create({
  slot: {
    alignSelf: 'stretch',
    minHeight: spacingTokens['hero-top'] + GATE_LOGO_SIZE,
    paddingTop: spacingTokens['hero-top'],
  },
  slotOnPhoto: {
    minHeight: GATE_LOGO_SIZE,
    paddingTop: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['3'],
  },
  stacked: {
    alignItems: 'flex-start',
    gap: spacingTokens['2'],
  },
  name: {
    flex: 1,
    flexShrink: 1,
  },
  nameStacked: {
    alignSelf: 'stretch',
  },
});
