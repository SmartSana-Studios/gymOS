import { FONT_SCALE_STACK } from '@/lib/a11y';

/**
 * Story 37.9 (FR-261, UX-DR184, UX-DR207, MA-31 and MA-32): what the identity block of a gate screen shows. A gate loads nothing of its own (UX-DR140), so this is a plain
 * decision over whatever the one gym read returned: the gym's name and logo each only when it was read, a missing, blank or non-text value being none, so a gate with
 * nothing read shows an empty block (no skeleton, no spinner, no error). Pure: no React, no theme, no service, no network.
 */

/** The logo's side in points: the Home header's 40 `[ASSUMPTION: the spine fixes no gate logo size; the owner confirms on a device]`. */
export const GATE_LOGO_SIZE = 40;

export interface GateIdentityView {
  /** The gym's name, trimmed, or null when it was not read. */
  readonly name: string | null;
  /** The logo's address, trimmed, or null when it was not read. */
  readonly logoUri: string | null;
}

/** What is known about the gym so far, in the shape `getGymBranding` returns. Anything may be missing. */
export interface GateBrandingInput {
  readonly name?: unknown;
  readonly logoUrl?: unknown;
}

const NOTHING: GateIdentityView = Object.freeze({ name: null, logoUri: null });

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** The name and the logo to show, each only when it was read; nothing at all for a branding that is missing. */
export function gateIdentity(branding: GateBrandingInput | null | undefined): GateIdentityView {
  if (!branding) return NOTHING;
  const name = text(branding.name);
  const logoUri = text(branding.logoUrl);
  if (name === null && logoUri === null) return NOTHING;
  return Object.freeze({ name, logoUri });
}

/** Whether anything is shown. When false the block draws nothing but its reserved height. */
export function gateIdentityShown(identity: GateIdentityView): boolean {
  return identity.name !== null || identity.logoUri !== null;
}

/** Above 130% font scale the name drops under the logo (at the start edge), so a long name keeps the full width instead of what is left beside a 40-pt logo. */
export function gateIdentityStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}
