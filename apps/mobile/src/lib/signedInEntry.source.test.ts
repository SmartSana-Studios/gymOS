import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Fix pass 2026-12-15: the onboarding layout applies the pure helpers of lib/signedInEntry.ts; these pin the wiring a pure test cannot see (the repo has no component-render
// harness). Whitespace-insensitive, so a formatter run does not break them.
const source = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');
const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const squash = (text: string) => text.replace(/\s+/g, ' ');
const layout = squash(stripComments(source('app/onboarding/_layout.tsx')));
const helper = squash(stripComments(source('lib/signedInEntry.ts')));
const otp = squash(stripComments(source('app/onboarding/otp.tsx')));

describe('onboarding layout, signed-in entry', () => {
  it('asks the helpers with the shared session state, for this member only, and reads once', () => {
    expect(layout).toContain("import { factsForUser, needsEntryRead, signedInEntryStep, type EntryFacts } from '@/lib/signedInEntry';");
    expect(layout).toContain('const { session, isLoading, isOnboarded, isSuspended, isAwaitingRegistration } = useSession();');
    expect(layout).toContain('const account = { signedIn: userId !== null, isLoading, isOnboarded, isSuspended, isAwaitingRegistration, pathname };');
    expect(layout).toContain('const needsRead = needsEntryRead(account);');
    expect(layout).toContain('const facts = factsForUser(nameRead, userId);');
    expect(layout).toContain('signedInEntryStep({ ...account, displayName: facts ? facts.name : undefined, readFailed: facts?.failed ?? false })');
    expect(layout.match(/\.from\('users'\)/g)).toHaveLength(1);
    expect(layout.match(/\.from\('members'\)/g)).toHaveLength(1);
    expect(layout).toContain(".select('display_name')");
    expect(layout).toContain(".select('onboarding_completed_at')");
  });

  it('the read is bounded, never throws out, and a failed, timed-out or already-finished read is a failure that does not guess', () => {
    expect(layout).toContain('withTimeout( Promise.all([');
    expect(layout).toContain('ENTRY_READ_TIMEOUT_MS');
    expect(layout).toContain('let read: EntryFacts = { userId, name: null, failed: true };');
    expect(layout).toMatch(/failed: user\.error !== null \|\| member\.error !== null \|\| member\.data\?\.onboarding_completed_at != null/);
    expect(layout).toMatch(/} catch \{ \}/);
    expect(layout).toContain('if (!cancelled) setNameRead(read);');
  });

  it('the session is the proof of the code, both ways: the guard reads it at once and the progress flag follows it', () => {
    expect(layout).toContain('const verified = otpVerified || userId !== null;');
    expect(layout).toMatch(/useEffect\(\(\) => \{ setOtpVerified\(userId !== null\); \}, \[userId, setOtpVerified\]\);/);
    expect(layout.match(/setOtpVerified\(/g)).toHaveLength(1);
    expect(layout).not.toContain('!otpVerified');
  });

  it('moves her once per step, and holds a spinner over the step (hidden from assistive tech) only while it is deciding', () => {
    expect(layout).toMatch(/const openStep = entry\.kind === 'open' \? entry\.step : null; useEffect\(\(\) => \{ if \(openStep !== null\) router\.replace\(openStep\); \}, \[openStep, router\]\);/);
    expect(layout).toContain("const holding = entry.kind !== 'none';");
    expect(layout).toContain("importantForAccessibility={holding ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={holding}");
    expect(layout).toContain("accessibilityLabel={t('common.loading')}");
    expect(layout).toContain('accessibilityViewIsModal');
  });

  it('the logged-out redirects are the same text as before', () => {
    expect(layout).toContain("if (pathname.startsWith('/onboarding/phone') && language === null) {");
    expect(layout).toContain("if ((pathname.startsWith('/onboarding/otp') || pathname.startsWith('/onboarding/lockout')) && phone === null) {");
    expect(layout).toContain("pathname.startsWith('/onboarding/experience') && goal === null");
    expect(layout).toContain("pathname.startsWith('/onboarding/plan') && experienceLevel === null");
  });

  it('the helper and the code step choose the profile or the goal step by the same rule', () => {
    expect(helper).toContain("displayName ? '/onboarding/goal' : '/onboarding/profile'");
    expect(otp).toContain("userRow?.display_name ? '/onboarding/goal' : '/onboarding/profile'");
  });
});
