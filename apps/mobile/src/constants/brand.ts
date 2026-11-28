import { colorTokens } from '@/constants/tokens';

/** Platform brand tokens (DESIGN.md, UX-DR1). The onboarding flow is part
 * of the platform shell (not an authenticated, gym-branded surface), so it
 * always uses the platform `accent`, never a per-gym `primary_color`
 * override -- that override only applies to authenticated member-facing
 * surfaces once a gym context exists (post-onboarding), which this story
 * doesn't reach. Story 32.2: values come from the token file
 * (`brand-navy`, `platform-accent`). */
export const Brand = {
  primary: colorTokens['brand-navy'],
  accent: colorTokens['platform-accent'],
} as const;
