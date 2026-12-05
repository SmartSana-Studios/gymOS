# Mobile revamp: current-state audit (partial)

Status: groundwork only, written 2026-11-28 while the Mobbin MCP was unauthenticated. Nothing in the app or in the existing specs was changed.
Coverage: read `constants/theme.ts`, `components/app-tabs.tsx`, `components/ui/Card.tsx`, `IconChip.tsx`, `themed-text.tsx`, and the Home screen (`app/(tabs)/index.tsx`, structure and styles). The other screens are not yet read; anything about them below is an inventory, not a finding.

## Screen inventory (about 30 routes, `apps/mobile/src/app`)

- Tabs (5): Home (981 lines), Check In (738), Classes, Streak, Profile (1073).
- Onboarding (8): language, phone, otp, profile, body-profile, experience, goal, plan; plus lockout.
- Stack: goal, badges, leaderboard, calendar, progress (index, entries, photo/[id]), workout-plan, plan, renew, pay-session, notifications, history (payment/[id]), celebration/[milestoneId].
- Gate states: suspended, awaiting-registration.

## Findings that bear on the "looks AI-made" complaint (Home and shared primitives only)

1. **One container pattern everywhere.** `Card` (radius 16, padding 16, flat border or raised shadow) plus `ListItem` with a 36 pt `IconChip` (radius 8) is the unit for status, workout plan, classes and recent activity. Home is a vertical stack of such cards with little size or weight contrast between them.
2. **Generic icon set.** All icons come from Material Icons, including on iOS. The chip colours are hard-coded hex values inside `IconChip.tsx`, `subscription-status.ts` and the Home `OCCUPANCY_COLORS`, not tokens.
3. **Starter-template leftovers.** The Profile tab uses `tabIcons/explore.png` (the Expo starter's "explore" icon). `theme.ts` still carries the starter's header comment about Nativewind, Tamagui and unistyles. `animated-icon` and `web-badge` components are starter files.
4. **Tab labels are mostly hard-coded English** ("Home", "Check In", "Classes", "Profile"); only Streak goes through i18n. This matters for the French locale and for any right-to-left work.
5. **Dark only today.** `theme.ts` states `light` "is not actually served today". The request is for dark and light, so light is a new build, not a restyle.
6. **No Arabic locale.** `locales/` contains `en.json` and `fr.json` only. Right-to-left support is a new capability, so the proposal must cost it separately.
7. **Native tab bar.** `expo-router/unstable-native-tabs` (the OS tab bar), chosen earlier on purpose to keep the native mechanism. It limits custom tab shapes; the proposal must respect or explicitly revisit that.
8. **Typography.** Barlow (500 to 800), heavy uppercase titles, `statNumeral` 32/36. Consistent, but every screen uses the same few text styles.
9. **Very large screen files** (Home 981, Profile 1073, Check In 738 lines) mean a restyle touches business logic. Plan the migration around extracting presentational components first.
10. **Expo version note.** `package.json` pins Expo `~58.0.26`, while `apps/mobile/AGENTS.md` tells agents to read the v57 docs. Check which is right before any build-cost estimate.

## Open items for the research and design phases

- Read every screen and record, per screen: purpose, data shown, actions, states (loading, empty, error, offline, suspended).
- Establish which hard-coded colours must stay platform-fixed (status semantics) and which become per-gym.
- Confirm per-gym accent behaviour on pale and very dark gym colours (`lib/color-contrast.ts` exists).
