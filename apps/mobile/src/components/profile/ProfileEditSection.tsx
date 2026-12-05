import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { PermissionNotice } from '@/components/ui/PermissionNotice';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  displayName: string | null;
  /** The photo being shown: the picked one, otherwise the stored one. */
  photoUri: string | null;
  editName: string;
  onChangeName: (name: string) => void;
  phone: string | null;
  /** The edit error, or null. The photo-permission sentence is shown as the permission notice, not on the field. */
  editError: string | null;
  photoPermissionDenied: boolean;
  onPickSource: (source: 'camera' | 'library') => void;
  canSave: boolean;
  submitting: boolean;
  onSave: () => void | Promise<void>;
  onCancel: () => void;
};

/** Owner's phone pass, 2026-12-04: editing the profile in a bottom drawer, after the WhatsApp edit-profile screens on Mobbin: a large photo with a camera badge,
 * the two photo sources as rows (no system alert), the name field, the read-only phone, and Save pinned above the keyboard. Close, the scrim and a swipe down cancel.
 * Props only; the dirty check that enables Save is `lib/profileEdit.ts` and the save itself is in `hooks/use-profile.ts`. */
export function ProfileEditSection({ visible, displayName, photoUri, editName, onChangeName, phone, editError, photoPermissionDenied, onPickSource, canSave, submitting, onSave, onCancel }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const accent = useAccent();
  const photoFocus = useFocusRing();

  return (
    <BottomSheet
      visible={visible}
      onClose={onCancel}
      title={t('profile.editProfile')}
      closeDisabled={submitting}
      fullHeight
      avoidKeyboard
      footer={<Button label={t('common.save')} disabled={!canSave} loading={submitting} onPress={onSave} />}>
      <View style={styles.photo}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('profile.changePhoto')} onPress={() => onPickSource('library')} onFocus={photoFocus.onFocus} onBlur={photoFocus.onBlur}>
          <Avatar name={displayName} photoUri={photoUri} size={96} />
          <View style={[styles.badge, { backgroundColor: accent.fill, borderColor: colors.surfaceRaised }]}>
            <Icon name="camera" size="xs" tint={accent.onAccent} />
          </View>
          <FocusRing visible={photoFocus.focused} radius={radiusTokens.full} />
        </Pressable>
      </View>

      <View style={[styles.group, { backgroundColor: colors.surface }]}>
        <SourceRow icon="camera" label={t('onboarding.profile.photoSourceTakePhoto')} onPress={() => onPickSource('camera')} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SourceRow icon="plus-circle" label={t('onboarding.profile.photoSourceChooseFromLibrary')} onPress={() => onPickSource('library')} />
      </View>

      {photoPermissionDenied && editError ? <PermissionNotice message={editError} /> : null}

      <View style={styles.field}>
        <Input label={t('onboarding.profile.nameLabel')} value={editName} onChangeText={onChangeName} autoCapitalize="words" error={photoPermissionDenied ? null : editError} />
      </View>

      <View accessible accessibilityLabel={`${phone}. ${t('profile.phoneNotEditable')}`} style={[styles.group, styles.phone, { backgroundColor: colors.surface }]}>
        <Icon name="lock-simple" size="sm" color="text-secondary" />
        <View style={styles.words}>
          <Text variant="body-strong">{phone}</Text>
          <Text variant="body-small" themeColor="textSecondary">
            {t('profile.phoneNotEditable')}
          </Text>
        </View>
      </View>
    </BottomSheet>
  );
}

function SourceRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const accent = useAccent();
  const focus = useFocusRing();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} onFocus={focus.onFocus} onBlur={focus.onBlur} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Icon name={icon} size="sm" tint={accent.text} />
      <Text variant="body-strong" style={styles.words}>
        {label}
      </Text>
      <Icon name="caret-right" size="xs" color="text-secondary" />
      <FocusRing visible={focus.focused} radius={radiusTokens.sm} />
    </Pressable>
  );
}

const BADGE = 32;

const styles = StyleSheet.create({
  photo: { alignItems: 'center', paddingVertical: spacingTokens['2'] },
  badge: { position: 'absolute', end: -2, bottom: -2, width: BADGE, height: BADGE, borderRadius: BADGE / 2, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: radiusTokens.lg, paddingHorizontal: spacingTokens['4'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'], minHeight: spacingTokens['row-min-height'], paddingVertical: spacingTokens['2'] },
  pressed: { opacity: 0.6 },
  divider: { height: StyleSheet.hairlineWidth },
  field: { paddingVertical: spacingTokens['1'] },
  phone: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'], paddingVertical: spacingTokens['3'] },
  words: { flex: 1 },
});
