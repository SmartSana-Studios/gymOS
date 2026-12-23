import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const captureEvent = vi.fn();
const getSession = vi.fn();

vi.mock('@/lib/analytics', () => ({ captureEvent: (...a: unknown[]) => captureEvent(...a) }));
vi.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: () => getSession() } } }));

const tokenFor = (claims: object) => ({ data: { session: { access_token: `h.${btoa(JSON.stringify(claims))}.s` } } });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const load = () => import('./journeyEvents');

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  captureEvent.mockReset();
  getSession.mockResolvedValue(tokenFor({ gym_id: 'gym-1' }));
});

describe('trackJourney', () => {
  it.each(['calendar_opened', 'leaderboard_opened', 'renewal_started', 'share_used'] as const)('%s carries the gym and nothing else', async (event) => {
    const { trackJourney } = await load();
    await trackJourney(event);
    expect(captureEvent.mock.calls).toEqual([[event, { gymId: 'gym-1' }]]);
  });

  it('sends nothing without a gym or a session', async () => {
    const { trackJourney } = await load();
    getSession.mockResolvedValue(tokenFor({}));
    await trackJourney('calendar_opened');
    getSession.mockResolvedValue({ data: { session: null } });
    await trackJourney('calendar_opened');
    expect(captureEvent).not.toHaveBeenCalled();
  });

  it('never rejects', async () => {
    const { trackJourney } = await load();
    getSession.mockRejectedValue(new Error('storage'));
    await expect(trackJourney('calendar_opened')).resolves.toBeUndefined();
    getSession.mockResolvedValue(tokenFor({ gym_id: 'gym-1' }));
    captureEvent.mockImplementation(() => {
      throw new Error('analytics');
    });
    await expect(trackJourney('calendar_opened')).resolves.toBeUndefined();
  });
});

describe('the last known gym', () => {
  const offline = { data: { session: null }, error: { message: 'Network request failed' } };

  it('is used when an expired token cannot be refreshed offline', async () => {
    const { trackJourney } = await load();
    await trackJourney('calendar_opened');
    getSession.mockResolvedValue(offline);
    await trackJourney('leaderboard_opened');
    expect(captureEvent.mock.calls[1]).toEqual(['leaderboard_opened', { gymId: 'gym-1' }]);
  });

  it('is forgotten on sign-out, and unknown after a cold start', async () => {
    const { trackJourney } = await load();
    getSession.mockResolvedValue(offline);
    await trackJourney('calendar_opened');
    getSession.mockResolvedValue(tokenFor({ gym_id: 'gym-1' }));
    await trackJourney('calendar_opened');
    getSession.mockResolvedValue({ data: { session: null }, error: null });
    await trackJourney('calendar_opened');
    getSession.mockResolvedValue(offline);
    await trackJourney('calendar_opened');
    expect(captureEvent).toHaveBeenCalledTimes(1);
  });
});

describe('trackRenewal', () => {
  it('sends one end per payment, without the payment id', async () => {
    const { trackRenewal } = await load();
    trackRenewal('pay-1', 'verified');
    trackRenewal('pay-1', 'verified');
    trackRenewal('pay-2', 'flagged');
    await settle();
    expect(captureEvent.mock.calls).toEqual([
      ['renewal_completed', { gymId: 'gym-1' }],
      ['renewal_failed', { gymId: 'gym-1', reason: 'not_approved' }],
    ]);
  });
});

// No renderer in this suite: the screens' call sites are pinned on the source.
describe('call sites', () => {
  const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');

  it.each([
    ['app/calendar.tsx', 'CALENDAR_OPENED'],
    ['app/leaderboard.tsx', 'LEADERBOARD_OPENED'],
  ])('%s: once per opening (on mount, not on focus)', (path, event) => {
    expect(read(path)).toMatch(new RegExp(`useEffect\\(\\(\\) => \\{\\s*void trackJourney\\(ANALYTICS_EVENT\\.${event}\\);\\s*\\}, \\[\\]\\);`));
  });

  it('renewal: started on send, failed on a refused start, settled by the watch and the cancel', () => {
    const code = read('app/renew.tsx');
    expect(code).toContain('void trackJourney(ANALYTICS_EVENT.RENEWAL_STARTED);');
    expect(code).toContain('const reason = initiateFailureReason(result);');
    expect(code).toContain("trackRenewal(paymentId, 'verified');");
    expect(code).toContain("trackRenewal(paymentId, 'flagged');");
    expect(code).toMatch(/trackRenewal\(initiatedPaymentId, 'cancel_asked'\);\s*const outcome = await cancelMemberPayment\(initiatedPaymentId\);/);
    expect(code).toContain('trackRenewal(initiatedPaymentId, `cancel_${outcome}`);');
  });

  it('check in: the scanner counts the online outcomes', () => {
    const code = read('hooks/use-checkin-scanner.ts');
    expect(code).toContain('trackScan(tokenScanOutcome(token));');
    expect(code).toContain('trackScan(recordScanOutcome(checkInResult));');
  });

  it('share: only a run that ends with the sheet closed counts', () => {
    expect(read('hooks/use-share-image.ts')).toContain("if (outcome.kind === 'done') onShared?.();");
    for (const path of ['app/badges.tsx', 'app/celebration/[milestoneId].tsx']) expect(read(path), path).toContain('useShareImage(shareInput, trackShareUsed)');
  });
});
