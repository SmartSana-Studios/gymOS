import { profileSetupSchema } from '@gymos/types';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';

import { PHOTOS } from '@/components/ladder/photos';
import { PillButton } from '@/components/ladder/PillButton';
import { StepScreen, useSignUpTheme } from '@/components/ladder/StepScreen';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { PermissionNotice } from '@/components/ui/PermissionNotice';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { announce } from '@/lib/a11y';
import { blurField, changeField, initialField, submitForm, type FieldState } from '@/lib/fieldValidation';
import {
  NAME_MAX_LENGTH,
  PROFILE_AVATAR_SIZE,
  PROFILE_ERROR_KEYS,
  PROFILE_NAME_FIELD,
  photoActions,
  profileErrorTone,
  profileNameRule,
  profileNameRules,
  type ProfileErrorKind,
} from '@/lib/onboardingProfile';
import { openPhotoPicker, pickPhoto, uploadPhoto } from '@/lib/photo-upload';
import { supabase } from '@/lib/supabase';

const TOTAL_STEPS = 4;
const CURRENT_STEP = 1;

const styles = StyleSheet.create({
  body: { gap: spacingTokens['4'] },
  photoBlock: { alignItems: 'center', gap: spacingTokens['2'] },
  photoActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: spacingTokens['6'] },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
});

/** MA-05. Writes users.display_name / users.photo_url -- never
 * members.name / members.photo_url (Story 2.6 Scope Note #2: those stay
 * admin-controlled gym-roster fields). Photo pick uses a native Alert as
 * the "action sheet" (Take Photo | Choose from Library | Cancel) -- a
 * simplification versus a true bottom-sheet component, no extra dependency
 * needed for it.
 *
 * Story 37.5: presentation only. The Single-question step (the Ladder sign-up frame, with
 * Continue pinned); the validation timing and the lines it can show are the pure
 * lib/onboardingProfile.ts over the shared lib/fieldValidation.ts. The picker, the write
 * and their order below are the same text as before. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useSignUpTheme();
  const [nameField, setNameField] = useState<FieldState>(() => initialField(''));
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [error, setError] = useState<ProfileErrorKind | null>(null);
  // Bumped on every failure, so the same words are announced again on a second one.
  const [errorAttempt, setErrorAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const nameRef = useRef<TextInputInstance>(null);

  const name = nameField.value;
  const tooLongMessage = t('onboarding.profile.errorNameTooLong');
  const nameRule = useMemo(() => profileNameRule(tooLongMessage), [tooLongMessage]);
  const nameRules = useMemo(() => profileNameRules(tooLongMessage), [tooLongMessage]);

  function fail(kind: ProfileErrorKind) {
    setError(kind);
    setErrorAttempt((attempt) => attempt + 1);
  }

  function handleOpenPhotoPicker() {
    openPhotoPicker(handlePickPhoto, t);
  }

  async function handlePickPhoto(source: 'camera' | 'library') {
    const result = await pickPhoto(source);
    if ('error' in result) {
      if (result.error === 'permission_denied') {
        fail('photoPermissionDenied');
      } else if (result.error === 'too_large') {
        fail('photoTooLarge');
      } else {
        fail('photoUploadFailed');
      }
      return;
    }
    if ('canceled' in result) return;
    setError(null);
    setPhotoUri(result.uri);
  }

  async function handleContinue() {
    const trimmedName = name.trim();
    if (trimmedName.length > NAME_MAX_LENGTH) {
      // Not submitted: the field shows its error, focus goes to it, and the words are said again when they were already showing (a newly shown error is spoken by the field).
      const result = submitForm({ [PROFILE_NAME_FIELD]: nameField }, nameRules, [PROFILE_NAME_FIELD]);
      setNameField(result.form[PROFILE_NAME_FIELD]);
      if (result.announce !== null && nameField.error === result.announce) announce(result.announce);
      nameRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        fail('saveFailed');
        return;
      }

      let photoUrl: string | null = null;
      if (photoUri) {
        photoUrl = await uploadPhoto(userId, photoUri);
        if (!photoUrl) {
          fail('photoUploadFailed');
          return;
        }
      }

      // Validates the real payload about to be written -- previously ran
      // against a hardcoded `photoUrl: null`, so the schema's photoUrl
      // checks never validated anything real (Review finding, 2026-07-17).
      const parsed = profileSetupSchema.safeParse({ displayName: trimmedName, photoUrl });
      if (!parsed.success) {
        fail('saveFailed');
        return;
      }

      const { error: updateError } = await supabase
        .from('users')
        .update({ display_name: parsed.data.displayName, photo_url: parsed.data.photoUrl ?? null })
        .eq('id', userId);

      if (updateError) {
        fail('saveFailed');
        return;
      }

      router.replace('/onboarding/goal');
    } catch {
      fail('saveFailed');
    } finally {
      setSubmitting(false);
    }
  }

  const canContinue = name.trim().length > 0 && !submitting;
  const actions = photoActions(photoUri !== null);
  const errorMessage = error ? t(PROFILE_ERROR_KEYS[error]) : null;
  const errorKey = `${error}-${errorAttempt}`;
  const notice = error !== null && profileErrorTone(error) === 'neutral' ? errorMessage : null;
  const warning = error !== null && profileErrorTone(error) === 'warning' ? errorMessage : null;

  return (
    <StepScreen
      photo={PHOTOS.press}
      // A member who entered here from the gate has nothing behind this step (fix pass 2026-12-15), so the arrow is drawn only where it can go back.
      onBack={router.canGoBack() ? () => router.back() : undefined}
      progress={<ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />}
      title={t('onboarding.profile.title')}
      action={<PillButton flush label={t('common.continue')} disabled={!canContinue} loading={submitting} onPress={handleContinue} />}>
      <View style={styles.body}>
        <View style={styles.photoBlock}>
          {/* The circle opens the picker for a sighted member; the button beside it is the named control, so the circle is hidden from assistive technology. */}
          <Pressable accessible={false} importantForAccessibility="no" onPress={handleOpenPhotoPicker}>
            <Avatar name={name} photoUri={photoUri} size={PROFILE_AVATAR_SIZE} />
          </Pressable>
          <View style={styles.photoActions}>
            <Button label={t(actions.pickKey)} variant="tertiary" onPress={handleOpenPhotoPicker} />
            {actions.showRemove ? <Button label={t('onboarding.profile.removePhoto')} variant="tertiary" onPress={() => setPhotoUri(null)} /> : null}
          </View>
        </View>

        {notice ? (
          <LiveAlert key={errorKey} message={notice}>
            <PermissionNotice message={notice} />
          </LiveAlert>
        ) : null}

        <Input
          ref={nameRef}
          label={t('onboarding.profile.nameLabel')}
          value={name}
          onChangeText={(text) => setNameField((field) => changeField(field, text, nameRule))}
          onBlur={() => setNameField((field) => blurField(field, nameRule))}
          error={nameField.error}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="done"
        />

        {warning ? (
          <LiveAlert key={errorKey} message={warning} style={styles.errorLine}>
            <View style={styles.errorIcon}>
              <Icon name="warning-circle" size="sm" color="status-warning-text" />
            </View>
            <Text variant="body-small" style={[styles.errorText, { color: colors.status.warning.text }]}>
              {warning}
            </Text>
          </LiveAlert>
        ) : null}
      </View>
    </StepScreen>
  );
}
