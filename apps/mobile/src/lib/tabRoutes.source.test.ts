import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The native tab bar sends a focused route that has no trigger back to the first tab, so a screen placed under `app/(tabs)/` without its own tab cannot be opened on a
// phone (History and the payment receipt, found 2026-12-04). The web build uses another tab component and does not show it.

const TABS_DIR = fileURLToPath(new URL('../app/(tabs)/', import.meta.url));
const NATIVE_TABS = readFileSync(fileURLToPath(new URL('../components/app-tabs.tsx', import.meta.url)), 'utf8');

describe('the routes under app/(tabs)', () => {
  it('each have a native tab trigger, and each trigger has a route', () => {
    const routes = readdirSync(TABS_DIR)
      .filter((name) => !name.startsWith('_'))
      .map((name) => name.replace(/\.tsx$/, ''))
      .sort();
    const triggers = [...NATIVE_TABS.matchAll(/<NativeTabs\.Trigger name="([^"]+)"/g)].map((match) => match[1]).sort();

    expect(routes).toEqual(triggers);
  });
});
