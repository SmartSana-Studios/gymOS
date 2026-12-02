import * as Crypto from 'expo-crypto';
import { useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View, type HostInstance, type TextInputInstance } from 'react-native';

import { LogEntryPhotoField } from '@/components/LogEntryPhotoField';
import { Banner } from '@/components/ui/Banner';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { announce } from '@/lib/a11y';
import { decimalForSchema } from '@/lib/decimalInput';
import {
  invalidEntryFields,
  LOG_ENTRY_COLUMN_GAP,
  LOG_ENTRY_MEASUREMENT_FIELDS,
  measurementColumns,
  photoActionsStack,
  photoErrorOf,
  type LogEntryField,
  type LogEntryNumericField,
  type LogEntryPhotoError,
} from '@/lib/logEntryForm';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { openPhotoPicker, pickPhoto } from '@/lib/photo-upload';
import { logProgressEntry, type ProgressEntryFields } from '@/services/progress';

// Story 10.1 Scope Boundary: route-agnostic (props in, callback out) so
// Story 10.3 can mount this same component onto its new Progress screen
// without rework. No existing mobile screen in this codebase uses
// react-hook-form (every onboarding screen uses local useState + a Zod
// schema for validation only) -- this sheet follows that same established
// pattern rather than introducing a new form-library dependency this
// codebase has no other precedent for; flagged here as a deliberate choice,
// not an oversight of the story's own suggested alternative.
//
// Story 36.3 (MA-15 "Log", MA-12 "Log a progress entry", MA-27 in Epic 37; DESIGN `sheet-log-entry`): the same component and the same props, now drawn on the shared
// `BottomSheet` (full height, scrolling, the title as its `header`, Close at the end edge, above the keyboard) with the shared `Input`, `Button`, `Banner`, `SectionHeader`
// and `PermissionNotice`. Only how the form looks and how it reports changed; what it does is as it was: the stable `clientEntryId` (regenerated only after a successful
// save), `logProgressEntry` online, `queueOfflineProgressEntry` offline, the "at least one value, note or photo" rule, `openPhotoPicker`, and a Close that is ignored
// while saving and discards what was typed. `returnFocusRef` is the one additive optional prop (focus goes back to the control that opened the sheet).

export interface LogEntrySheetProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Story 36.3: the opener's ref; the screen reader's focus goes back to it when the sheet closes. */
  returnFocusRef?: RefObject<HostInstance | null>;
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap: LOG_ENTRY_COLUMN_GAP },
  cell: { flex: 1 },
  cancel: { alignSelf: 'flex-start' },
});

type FieldRefs = Partial<Record<LogEntryField, TextInputInstance | null>>;

export function LogEntrySheet({ visible, onClose, onSaved, returnFocusRef }: LogEntrySheetProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const { width, fontScale } = useWindowDimensions();
  const { isConnected, queueOfflineProgressEntry } = useOfflineSync();

  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  // Story 36.3: the one `error` string of Story 10.1 is three things now, each shown where it belongs: the photo field's own line, the danger error under each field the
  // entry schema refuses, and the warning banner for a save that failed (typed values kept).
  const [photoError, setPhotoError] = useState<LogEntryPhotoError | null>(null);
  const [fieldErrors, setFieldErrors] = useState<readonly LogEntryField[]>([]);
  const [submitError, setSubmitError] = useState<'save_failed' | 'invalid' | null>(null);
  const [saving, setSaving] = useState(false);
  const fieldRefs = useRef<FieldRefs>({});
  // Stable across retries of the same submission (Review finding) -- only
  // regenerated after a successful save (reset()), so a retry after a
  // failed/timed-out attempt reuses the same id and collides with its own
  // earlier attempt server-side instead of inserting a duplicate row.
  const [clientEntryId, setClientEntryId] = useState(() => Crypto.randomUUID());

  function reset() {
    setWeightKg('');
    setWaistCm('');
    setChestCm('');
    setHipsCm('');
    setArmsCm('');
    setThighsCm('');
    setNote('');
    setPhotoUri(null);
    setPhotoError(null);
    setFieldErrors([]);
    setSubmitError(null);
    setClientEntryId(Crypto.randomUUID());
  }

  function handleClose() {
    if (saving) return;
    reset();
    onClose();
  }

  async function handlePickPhoto(source: 'camera' | 'library') {
    const result = await pickPhoto(source);
    if ('error' in result) {
      setPhotoError(photoErrorOf(result.error));
      return;
    }
    if ('canceled' in result) return;
    setPhotoError(null);
    setPhotoUri(result.uri);
  }

  const trimmedNote = note.trim();
  // Mirrors logProgressEntrySchema's own "at least one field" refine
  // (AC #3's "any subset" describes which fields, not zero fields).
  const hasAnyField =
    weightKg.trim() !== '' ||
    waistCm.trim() !== '' ||
    chestCm.trim() !== '' ||
    hipsCm.trim() !== '' ||
    armsCm.trim() !== '' ||
    thighsCm.trim() !== '' ||
    trimmedNote !== '' ||
    photoUri !== null;

  async function handleSave() {
    if (!hasAnyField || saving) return;
    // Story 36.3: a value the entry schema would refuse is shown under its field and focus goes to the first, before anything is sent. The services still validate.
    const invalid = invalidEntryFields({ weightKg, waistCm, chestCm, hipsCm, armsCm, thighsCm, note });
    if (invalid.length > 0) {
      setFieldErrors(invalid);
      setSubmitError(null);
      announce(t('progress.logEntry.errorInvalidInput'));
      fieldRefs.current[invalid[0]]?.focus();
      return;
    }
    setFieldErrors([]);
    setSaving(true);
    setSubmitError(null);
    setPhotoError(null);
    try {
      const fields: ProgressEntryFields = {
        weightKg: decimalForSchema(weightKg),
        waistCm: decimalForSchema(waistCm),
        chestCm: decimalForSchema(chestCm),
        hipsCm: decimalForSchema(hipsCm),
        armsCm: decimalForSchema(armsCm),
        thighsCm: decimalForSchema(thighsCm),
        note: trimmedNote === '' ? null : trimmedNote,
        photoUri,
      };

      if (isConnected) {
        const result = await logProgressEntry(fields, clientEntryId);
        if (!result.success) {
          setSubmitError('save_failed');
          return;
        }
      } else {
        const result = await queueOfflineProgressEntry(fields, clientEntryId);
        if (!result.success) {
          setSubmitError('invalid');
          return;
        }
      }

      reset();
      onSaved();
      // Story 36.3: online, the entry is saved and the sheet is closing, so the toast is raised in this same tick, after `onSaved` (a toast raised while a sheet stays open
      // is drawn under its window; see SHEET_EXIT_MS). Offline the host's pending-sync banner is the confirmation, so no toast says "saved" for what is only queued.
      if (isConnected) toast.show(t('progress.logEntry.saved'));
    } catch {
      setSubmitError('save_failed');
    } finally {
      setSaving(false);
    }
  }

  const numeric: Readonly<Record<LogEntryNumericField, { value: string; set: (value: string) => void; label: string }>> = {
    weightKg: { value: weightKg, set: setWeightKg, label: t('progress.logEntry.weightLabel') },
    waistCm: { value: waistCm, set: setWaistCm, label: t('progress.logEntry.waistLabel') },
    chestCm: { value: chestCm, set: setChestCm, label: t('progress.logEntry.chestLabel') },
    hipsCm: { value: hipsCm, set: setHipsCm, label: t('progress.logEntry.hipsLabel') },
    armsCm: { value: armsCm, set: setArmsCm, label: t('progress.logEntry.armsLabel') },
    thighsCm: { value: thighsCm, set: setThighsCm, label: t('progress.logEntry.thighsLabel') },
  };

  // An edit clears the error under that field only: the others still stand until Save is pressed again.
  function clearFieldError(field: LogEntryField) {
    setFieldErrors((current) => (current.includes(field) ? current.filter((f) => f !== field) : current));
  }

  const invalidMessage = t('progress.logEntry.errorInvalidInput');
  function numberField(field: LogEntryNumericField) {
    const { value, set, label } = numeric[field];
    return (
      <Input
        label={label}
        value={value}
        onChangeText={(text) => {
          set(text);
          clearFieldError(field);
        }}
        keyboardType="decimal-pad"
        error={fieldErrors.includes(field) ? invalidMessage : null}
        announceError={false}
        ref={(instance) => {
          fieldRefs.current[field] = instance;
        }}
      />
    );
  }

  const columns = measurementColumns(width, fontScale);
  const pairs: LogEntryNumericField[][] = [];
  if (columns === 2) {
    for (let i = 0; i < LOG_ENTRY_MEASUREMENT_FIELDS.length; i += 2) pairs.push(LOG_ENTRY_MEASUREMENT_FIELDS.slice(i, i + 2));
  }

  const helper = t('progress.logEntry.saveHelper');
  const footer = (
    <>
      {submitError ? <Banner tone="warning" message={submitError === 'save_failed' ? t('progress.logEntry.errorSaveFailed') : invalidMessage} /> : null}
      <Button label={t('progress.logEntry.save')} disabled={!hasAnyField} loading={saving} onPress={handleSave} accessibilityHint={hasAnyField ? undefined : helper} />
      {hasAnyField ? null : (
        <Text variant="body-small" themeColor="textSecondary">
          {helper}
        </Text>
      )}
    </>
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={handleClose}
      title={t('progress.logEntry.title')}
      returnFocusRef={returnFocusRef}
      closeDisabled={saving}
      fullHeight
      avoidKeyboard
      footer={footer}>
      {numberField('weightKg')}
      <SectionHeader title={t('progress.screen.measurementsTitle')} flush />
      {columns === 2
        ? pairs.map((pair) => (
            <View key={pair[0]} style={styles.columns}>
              {pair.map((field) => (
                <View key={field} style={styles.cell}>
                  {numberField(field)}
                </View>
              ))}
              {pair.length === 1 ? <View style={styles.cell} /> : null}
            </View>
          ))
        : LOG_ENTRY_MEASUREMENT_FIELDS.map((field) => <View key={field}>{numberField(field)}</View>)}
      <Input
        label={t('progress.logEntry.noteLabel')}
        value={note}
        onChangeText={(text) => {
          setNote(text);
          clearFieldError('note');
        }}
        placeholder={t('progress.logEntry.notePlaceholder')}
        multiline
        error={fieldErrors.includes('note') ? invalidMessage : null}
        announceError={false}
        ref={(instance) => {
          fieldRefs.current.note = instance;
        }}
      />
      <LogEntryPhotoField
        photoUri={photoUri}
        error={photoError}
        stacked={photoActionsStack(fontScale)}
        onPick={() => openPhotoPicker(handlePickPhoto, t)}
        onRemove={() => setPhotoUri(null)}
      />
      <View style={styles.cancel}>
        <Button label={t('common.cancel')} variant="tertiary" disabled={saving} onPress={handleClose} />
      </View>
    </BottomSheet>
  );
}
