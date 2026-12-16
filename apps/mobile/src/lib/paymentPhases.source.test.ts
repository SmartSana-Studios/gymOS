import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 36.10 (NFR-030, UX-DR129, UX-DR150): Renew (MA-30) and Pay for session (MA-17) each hold a copy of the same six-phase payment machine. The mobile Vitest has no
// renderer, so the frozen logic is pinned on the source: both screen files keep everything that decides a phase as the same text, the presentation lives in prop-only
// files under `components/payment`, Pay for session reads its own `paySession.*` keys, and the payment services and the realtime module are byte-identical to HEAD.

function path(rel: string): string {
  return fileURLToPath(new URL(`../${rel}`, import.meta.url));
}

function source(rel: string): string {
  return readFileSync(path(rel), 'utf8');
}

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

/** The reasons a presentation file is not prop-only: supabase, a service, the realtime module, the router, a data hook, a fetch, an Alert or a focus effect. */
export function paymentViolations(code: string): string[] {
  const body = stripComments(code);
  const found: string[] = [];
  if (/from\s+['"]@\/lib\/supabase['"]|\bsupabase\b/.test(body)) found.push('supabase');
  if (/from\s+['"]@\/services\//.test(body)) found.push('service');
  if (/from\s+['"]@\/lib\/realtime\//.test(body)) found.push('realtime');
  if (/from\s+['"]expo-router[^'"]*['"]|\buseRouter\b/.test(body)) found.push('router');
  if (/from\s+['"]@\/hooks\/use-(?!theme['"])[^'"]*['"]|\buseFocusEffect\b/.test(body)) found.push('data hook');
  if (/\bfetch\s*\(|\bAlert\b/.test(body)) found.push('fetch or Alert');
  return found;
}

function literalSentences(code: string): string[] {
  const body = stripComments(code);
  const quoted = [...body.matchAll(/(['"`])((?:(?!\1)[^\n\\])*)\1/g)].map((m) => m[2]).filter((text) => /[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}/.test(text) && !text.includes('${'));
  const jsxText = [...body.matchAll(/>\s*([^<>{}\n]*[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}[^<>{}\n]*)\s*</g)].map((m) => m[1]);
  return [...quoted, ...jsxText];
}

function physicalSides(code: string): string[] {
  const body = stripComments(code);
  return [
    ...body.matchAll(/\b(?:margin|padding|border)(?:Left|Right)\w*\b/g),
    ...body.matchAll(/\b(?:left|right)\s*:/g),
    ...body.matchAll(/['"`](?:left|right)['"`]/g),
  ].map((m) => m[0]);
}

function hexLiterals(code: string): string[] {
  return [...stripComments(code).matchAll(/#[0-9A-Fa-f]{3,8}\b|\brgba?\(/g)].map((m) => m[0]);
}

const PAYMENT_PIECES = [
  'components/payment/PaymentAmountBlock.tsx',
  'components/payment/PaymentErrorFace.tsx',
  'components/payment/PaymentFailure.tsx',
  'components/payment/PaymentInitiateError.tsx',
  'components/payment/PaymentPayerPhone.tsx',
  'components/payment/PaymentPhaseMessage.tsx',
  'components/payment/PaymentSkeleton.tsx',
  'components/payment/PaymentSuccess.tsx',
  'components/payment/paymentStyles.ts',
] as const;

const SCREENS = [
  { file: 'app/renew.tsx', phaseType: 'RenewPhase' },
  { file: 'app/pay-session.tsx', phaseType: 'SessionPhase' },
] as const;

describe('the scanners can see what they look for (positive controls)', () => {
  it('supabase, a service, the realtime module, the router, a data hook, fetch and a focus effect', () => {
    expect(paymentViolations(`import { supabase } from '@/lib/supabase';`)).toEqual(['supabase']);
    expect(paymentViolations(`import { getPendingMemberPayment } from '@/services/payments';`)).toEqual(['service']);
    expect(paymentViolations(`import { fetchPaymentStatus } from '@/lib/realtime/paymentStatus';`)).toEqual(['realtime']);
    expect(paymentViolations(`import { useRouter } from 'expo-router';`)).toEqual(['router']);
    expect(paymentViolations(`import { useSession } from '@/hooks/use-session';`)).toEqual(['data hook']);
    expect(paymentViolations(`useFocusEffect(() => {});`)).toEqual(['data hook']);
    expect(paymentViolations(`const r = await fetch(url); Alert.alert('x');`)).toEqual(['fetch or Alert']);
    expect(paymentViolations(`import { useTheme } from '@/hooks/use-theme'; // see @/services/payments`)).toEqual([]);
  });

  it('a sentence, a physical side and a hex literal', () => {
    expect(literalSentences(`const a = 'Payment request sent';`)).toHaveLength(1);
    expect(physicalSides(`const s = { paddingLeft: 8 };`)).toHaveLength(1);
    expect(hexLiterals(`const c = '#F87171';`)).toHaveLength(1);
  });
});

describe.each(SCREENS)('the phase machine stays in $file as the same text (Story 36.10)', ({ file, phaseType }) => {
  const code = stripComments(source(file));

  it('the phase union lists exactly the six phases and the state starts idle', () => {
    expect(code).toContain(`type ${phaseType} = 'idle' | 'sending' | 'pending' | 'stillWaiting' | 'verified' | 'flagged';`);
    expect(code).toContain(`useState<${phaseType}>('idle')`);
  });

  it('keeps the 45 s still-waiting timer and the 5 s poll interval', () => {
    expect(code).toContain('const STILL_WAITING_MS = 45_000;');
    expect(code).toMatch(/const POLL_INTERVAL_MS = 5(_)?000;/);
    expect(code).toContain('}, POLL_INTERVAL_MS);');
    expect(code).toContain('}, STILL_WAITING_MS);');
    expect(code).toContain("setPhase((current) => (current === 'pending' ? 'stillWaiting' : current));");
  });

  it('subscribes to the payment, polls its status, always polls while watching and tears both down', () => {
    expect(code).toContain("import { subscribeToPaymentStatus, fetchPaymentStatus, type WatchedPaymentStatus } from '@/lib/realtime/paymentStatus';");
    expect(code).toContain('const channel = subscribeToPaymentStatus(paymentId, handleUpdate, handleStatusChange);');
    expect(code).toContain('void fetchPaymentStatus(paymentId).then((row) => {');
    expect(code).toMatch(/subscribeToPaymentStatus\(paymentId, handleUpdate, handleStatusChange\);\s*startPolling\(\);/);
    expect(code).toContain('pollTimer = setInterval(() => {');
    expect(code).toMatch(/active = false;\s*stopPolling\(\);\s*clearTimeout\(stillWaitingTimer\);\s*void supabase\.removeChannel\(channel\);/);
    expect(code).toMatch(/if \(row\.status === 'verified'\) \{\s*stopPolling\(\);\s*setPhase\('verified'\);/);
    expect(code).toMatch(/else if \(row\.status === 'flagged'\) \{\s*stopPolling\(\);\s*setPhase\('flagged'\);/);
    // A SUBSCRIBED channel keeps the safety-net poll running; any other status starts it.
    expect(code).toMatch(/if \(status === 'SUBSCRIBED'\) \{[\s\S]*?return;\s*\}\s*startPolling\(\);/);
  });

  it('validates the phone, sends once and maps a refusal back to idle', () => {
    expect(code).toContain('initiatePaymentSchema.shape.phoneNumber.safeParse(payerPhone.trim())');
    expect(code).toMatch(/if \(!phoneCheck\.success\) \{[\s\S]*?return;\s*\}\s*setPhase\('sending'\);/);
    expect(code).toMatch(/if \(result\.code !== 'success' \|\| !result\.paymentId\) \{\s*setPhase\('idle'\);/);
    expect(code).toMatch(/setInitiatedPaymentId\(result\.paymentId\);\s*setPhase\('pending'\);/);
    expect(code).toContain("setInitiateError(t('common.gymSuspended'));");
    expect(code).toMatch(/function handleTryAgain\(\) \{\s*setInitiatedPaymentId\(null\);\s*setInitiateError\(null\);\s*setPhase\('idle'\);\s*\}/);
  });

  it('blocks a double submit: the button loads and the phone input is disabled while sending', () => {
    expect(code).toContain("loading={phase === 'sending'}");
    expect(code).toContain("disabled={phase === 'sending'}");
    expect(code).toContain('onPress={() => void handleConfirm()}');
  });

  it('resumes a pending payment instead of offering a second confirm', () => {
    expect(code).toMatch(/if \(pending\) \{\s*setInitiatedPaymentId\(pending\.paymentId\);\s*setPhase\('pending'\);\s*\}/);
  });

  it('holds no presentation of its own: no card, phone input or error style, no hex literal', () => {
    expect(code).not.toMatch(/<Card\b|<PhoneInput\b|styles\.error|styles\.card|styles\.row|StyleSheet\.create\(\{[\s\S]*?error:/);
    expect(hexLiterals(source(file))).toEqual([]);
    expect(code).toContain("from '@/components/payment/PaymentAmountBlock'");
    expect(code).toContain("from '@/components/payment/PaymentSuccess'");
  });
});

describe('Renew (MA-30) keeps its own pending lookup and refusals', () => {
  const code = stripComments(source('app/renew.tsx'));

  it('looks the pending payment up with the default (subscription) purpose', () => {
    expect(code).toContain('const pending = await getPendingMemberPayment(memberRow.id);');
    expect(code).not.toContain("'session'");
  });

  it('starts the subscription payment and keeps the refusal ladder with the payment_already_pending guard', () => {
    expect(code).toContain('const result = await initiateMemberPayment(phoneCheck.data);');
    expect(code).toContain("result.code === 'payment_already_pending'");
    expect(code).toContain("t('renew.errors.paymentAlreadyPending')");
    expect(code).toContain("result.code === 'not_eligible_for_renewal'");
    expect(code).toContain("result.code === 'permission_denied'");
  });

  it('done goes back, and the screen reads no paySession key', () => {
    expect(code).toMatch(/function handleDone\(\) \{[\s\S]*?router\.back\(\);\s*\}/);
    expect(code).not.toContain("'paySession.");
  });
});

describe('Pay for session (MA-17) keeps its own pending lookup, eligibility and Haptics', () => {
  const code = stripComments(source('app/pay-session.tsx'));

  it('looks the pending payment up with purpose session, so the two screens never resume each other', () => {
    expect(code).toContain("const pending = await getPendingMemberPayment(memberRow.id, 'session');");
  });

  it('starts the session payment and keeps the refusal table', () => {
    expect(code).toContain('const result = await initiateSessionPayment(phoneCheck.data);');
    expect(code).toContain("session_payment_already_in_progress: 'paySession.errors.alreadyInProgress',");
    expect(code).toContain("permission_denied: 'common.permissionDenied',");
    expect(code).toContain("setInitiateError(t(SESSION_ERROR_KEY[result.code] ?? 'paySession.errors.initiateFailed'));");
  });

  it('is offered only to a per-session plan: resolveRefusal says session_required and the tara connection is on', () => {
    expect(code).toContain("import { resolveRefusal, SESSION_LAPSE_DAYS } from '@/lib/sessionState';");
    expect(code).toMatch(/taraConnected &&\s*resolveRefusal\(\{[\s\S]*?\}\) === 'session_required'/);
    expect(code).toContain("home.sessions.lapseCaption', { days: SESSION_LAPSE_DAYS }");
  });

  it('buzzes on success and on failure, and ignores a status after teardown', () => {
    expect(code).toContain('Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)');
    expect(code).toContain('Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)');
    expect(code).toMatch(/function handleStatusChange\(status: string\) \{[\s\S]*?if \(!active\) return;/);
  });

  it('scanning goes to the scanner with a replace', () => {
    expect(code).toContain("router.replace('/checkin');");
  });

  // Story 36.11 retarget: the polite live region around the phase cards is replaced by the announcement of each phase change (one way to say it, never both), which is a
  // stricter pin than the live region was: the hook, the four moments and the screen's own texts.
  it('says each phase change through announce, not through a live region around the phase cards', () => {
    expect(code).not.toContain('accessibilityLiveRegion="polite" style={styles.liveRegion}');
    expect(code).not.toMatch(/liveRegion/);
    expect(code).toContain('useAnnounceOnChange(phase, announcementKey ? t(announcementKey) : \'\');');
    for (const key of ['paymentTimeline.announce.sent', 'paySession.pending.stillWaiting', 'paySession.success.title', 'paySession.pending.failed']) expect(code, key).toContain(`'${key}'`);
  });

  it('no longer borrows a Renew key', () => {
    expect(code).not.toMatch(/['"`]renew\./);
  });
});

describe('the payment views are prop-only (Story 36.10)', () => {
  it('components/payment holds exactly the listed files, so a new piece cannot skip the scans', () => {
    const listed = readdirSync(path('components/payment')).map((name) => `components/payment/${name}`).sort();
    expect(listed).toEqual([...PAYMENT_PIECES].sort());
  });

  it.each(PAYMENT_PIECES)('%s exists and imports no supabase, service, realtime module, router or data hook', (piece) => {
    expect(existsSync(path(piece))).toBe(true);
    expect(paymentViolations(source(piece))).toEqual([]);
  });

  it.each(PAYMENT_PIECES)('%s has no literal sentence, MaterialIcons or physical side', (piece) => {
    expect(literalSentences(source(piece))).toEqual([]);
    expect(stripComments(source(piece))).not.toContain('MaterialIcons');
    expect(physicalSides(source(piece))).toEqual([]);
  });

  // Story 36.11 retarget: the one old hex literal (#F87171) is gone with the old styling, so the pin goes from "only in paymentStyles.ts" to "nowhere", and the allowlist
  // holds none of the payment files (it only shrinks).
  it('no payment piece or screen holds a hex literal, and none is on the hex allowlist', () => {
    for (const file of [...PAYMENT_PIECES, 'app/renew.tsx', 'app/pay-session.tsx']) expect(hexLiterals(source(file)), file).toEqual([]);
    const allowlist = JSON.parse(source('../eslint/hex-allowlist.json')) as { files: string[] };
    expect(allowlist.files.filter((file) => /payment|renew|pay-session/.test(file))).toEqual([]);
  });

  it('the pieces take their text as props: every string reaches them translated', () => {
    for (const piece of PAYMENT_PIECES) {
      expect(stripComments(source(piece)), piece).not.toMatch(/\bt\(|useTranslation/);
    }
  });
});

describe('Pay for session has its own copy keys (UX-DR129)', () => {
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { paySession: Node };
  const fr = JSON.parse(source('locales/fr.json')) as { paySession: Node };
  // Story 36.11 retarget: the plan, price and pending title and description keys went with the old cards (nothing reads them); the two faces gained their titles.
  const OWN_KEYS = [
    'payerPhone',
    'payerPhoneHint',
    'sendingPaymentRequest',
    'pending.stillWaiting',
    'pending.failed',
    'errors.payerPhoneInvalid',
    'errors.loadTitle',
    'errors.notAvailableTitle',
  ] as const;
  const read = (tree: Node, key: string): unknown => key.split('.').reduce<unknown>((node, part) => (node as Node | undefined)?.[part], tree);
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it.each(OWN_KEYS)('paySession.%s exists in English and French, with the same placeholders', (key) => {
    const english = read(en.paySession, key);
    const french = read(fr.paySession, key);
    expect(typeof english).toBe('string');
    expect(typeof french).toBe('string');
    expect(english).not.toBe('');
    expect(french).not.toBe('');
    expect(holes(french as string)).toEqual(holes(english as string));
  });

  it('the screen reads each of them', () => {
    const code = stripComments(source('app/pay-session.tsx'));
    for (const key of OWN_KEYS) expect(code, key).toContain(`paySession.${key}`);
  });
});

describe('the payment logic is untouched (Story 36.10)', () => {
  it('the payment services, the realtime module and the session rules are byte-identical to HEAD', () => {
    const files = [
      'src/services/payments.ts',
      'src/services/subscriptions.ts',
      'src/lib/realtime/paymentStatus.ts',
      'src/lib/sessionState.ts',
      'src/constants/subscription-status.ts',
      'src/constants/payment-status.ts',
    ];
    const result = spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd: fileURLToPath(new URL('../..', import.meta.url)) });
    expect(result.status).toBe(0);
  });
});

// 0196: a request nobody approves no longer traps the member on the waiting screen. Both screens offer "Cancel and use another number" from the fifth minute; the pins above
// are untouched because the change only adds to the phase machine (the resume block, handleTryAgain and the six phases keep their exact text).
describe.each([
  { file: 'app/renew.tsx', ns: 'renew' },
  { file: 'app/pay-session.tsx', ns: 'paySession' },
] as const)('$file lets the member cancel a request nobody approved (0196)', ({ file, ns }) => {
  const code = stripComments(source(file));

  it('knows when the watched request was created, and when it is five minutes old', () => {
    expect(code).toContain('const [pendingSince, setPendingSince] = useState<number | null>(null);');
    expect(code).toContain('const cancelReady = usePaymentCancelReady(initiatedPaymentId ? pendingSince : null);');
    expect(code).toMatch(/setPendingSince\(pending \? Date\.parse\(pending\.createdAt\) : null\);\s*if \(pending\) \{/);
    expect(code).toMatch(/setPendingSince\(Date\.now\(\)\);\s*setInitiatedPaymentId\(result\.paymentId\);\s*setPhase\('pending'\);/);
  });

  it('cancels through the service, returns to the form on success and leaves a not-pending request to the watch', () => {
    expect(code).toContain('const outcome = await cancelMemberPayment(initiatedPaymentId);');
    expect(code).toMatch(/if \(outcome === 'success'\) \{\s*handleTryAgain\(\);\s*return;\s*\}/);
    expect(code).toContain("if (outcome === 'not_pending') return;");
  });

  it('offers the cancel button only while watching and once the request is old enough', () => {
    expect(code).toMatch(/isWatching \? \(\s*cancelReady \? \(/);
    expect(code).toContain(`t('${ns}.pending.cancelButton')`);
    expect(code).toContain('{isWatching && cancelReady ?');
    expect(code).toContain(`t('${ns}.pending.cancelHint')`);
  });

  it.each(['pending.cancelHint', 'pending.cancelButton', 'errors.cancelFailed', 'errors.cancelTooRecent'])(`${'$'}{'%s'} exists in English and French`, (key) => {
    type Node = { [key: string]: string | Node };
    const read = (tree: Node, path: string): unknown => path.split('.').reduce<unknown>((node, part) => (node as Node | undefined)?.[part], tree);
    const en = JSON.parse(source('locales/en.json')) as Record<string, Node>;
    const fr = JSON.parse(source('locales/fr.json')) as Record<string, Node>;
    expect(typeof read(en[ns], key)).toBe('string');
    expect(typeof read(fr[ns], key)).toBe('string');
    expect(read(fr[ns], key)).not.toBe(read(en[ns], key));
  });
});
