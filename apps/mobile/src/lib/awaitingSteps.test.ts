import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { AWAITING_STEP_IDS, AWAITING_STEP_STATES, awaitingSteps, spokenStep, type AwaitingStepsT } from './awaitingSteps';

// Story 37.10 (MA-31): the three steps of the awaiting-registration diagram, through the real English and French catalogues.

function makeT(lng: 'en' | 'fr'): AwaitingStepsT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options as never) as unknown as string;
}

describe('awaitingSteps (Story 37.10)', () => {
  it('has the three steps in order: phone verified, registration with your gym, your membership', () => {
    expect(awaitingSteps(makeT('en')).map((step) => [step.id, step.title])).toEqual([
      ['phoneVerified', 'Phone verified'],
      ['registration', 'Registration with your gym'],
      ['membership', 'Your membership'],
    ]);
    expect(awaitingSteps(makeT('en')).map((step) => step.id)).toEqual([...AWAITING_STEP_IDS]);
  });

  it('draws reached and current in the neutral node and next as the outline node, never a status or active node', () => {
    expect(awaitingSteps(makeT('en')).map((step) => step.state)).toEqual(['neutral', 'neutral', 'pending']);
    for (const state of Object.values(AWAITING_STEP_STATES)) expect(['neutral', 'pending']).toContain(state);
  });

  it('only the current step has a visible line, the words "You are here"', () => {
    expect(awaitingSteps(makeT('en')).map((step) => step.line)).toEqual([null, 'You are here', null]);
    expect(awaitingSteps(makeT('fr')).map((step) => step.line)).toEqual([null, 'Vous êtes ici', null]);
  });

  it('a screen reader says title plus a state word for each step, and the current step\'s state word once', () => {
    expect(awaitingSteps(makeT('en')).map(spokenStep)).toEqual(['Phone verified, done', 'Registration with your gym. You are here', 'Your membership, next']);
    expect(awaitingSteps(makeT('fr')).map(spokenStep)).toEqual(['Téléphone vérifié, fait', 'Inscription auprès de votre salle. Vous êtes ici', 'Votre abonnement, à venir']);
  });

  it('has no number, no "step" word and no onboarding question in any language', () => {
    for (const lng of ['en', 'fr'] as const) {
      for (const step of awaitingSteps(makeT(lng))) {
        const text = `${step.title} ${step.line ?? ''} ${step.label}`;
        expect(text).not.toMatch(/\d/);
        expect(text).not.toMatch(/\b(step|étape)\b/i);
        expect(text).not.toMatch(/\?/);
      }
    }
  });

  it('every key resolves in both languages (nothing falls back to the key)', () => {
    for (const lng of ['en', 'fr'] as const) {
      for (const step of awaitingSteps(makeT(lng))) {
        expect(step.title).not.toMatch(/^awaitingRegistration\./);
        expect(step.label).not.toMatch(/awaitingRegistration\./);
      }
    }
  });
});
