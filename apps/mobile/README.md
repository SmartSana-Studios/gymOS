# GymOS member app

The member app of GymOS (Expo SDK 58, React Native 0.88, Expo Router, TypeScript). Members sign in with their phone number, check in at their gym, book classes, follow their streak, see their plan, payments and progress, in English or French. The app lives in the `gym_os` monorepo (`apps/mobile`); the gym owner dashboard and the Supabase backend are other packages.

The Expo docs for this version are at <https://docs.expo.dev/versions/v58.0.0/>; read them before writing code (`AGENTS.md`).

## Run it

From the repository root:

```bash
pnpm install
pnpm --filter @gymos/mobile start        # Metro; open it in a development build or Expo Go
```

- A development build (`development` profile in `eas.json`, `expo-dev-client`) is the real app and what the owner review uses. Expo Go works for quick looks but cannot load `expo-notifications` on Android.
- The local-stack kits that put a phone member in a given state are in `scripts/` at the repository root: `scripts/epic19-qa` (start the stack and Metro), `scripts/epic30-31-qa` (two gyms and their members) and `scripts/epic38-qa` (the hard states of the owner review). Each has its own README.
- Web (`pnpm --filter @gymos/mobile web`) is a developer-only target: nothing builds or ships it. The `.web` files keep it running.
- After any dependency change, the first EAS build uses `--clear-cache` (`docs/deploy-runbook.md`, section 5).

## The gates

```bash
pnpm --filter @gymos/mobile test         # vitest, node environment, no component renderer
pnpm --filter @gymos/mobile typecheck
pnpm --filter @gymos/mobile lint         # errors fail CI; warnings do not (73 at the last count, not enforced)
pnpm run check:i18n                      # en.json and fr.json have the same keys
bash scripts/ci-local.sh                 # everything CI runs, from the repository root
```

Most tests read source files (`*.source.test.ts`): a screen is checked by what its file contains, not by rendering it. Pure rules live in `src/lib` with their own tests.

## Rules that are checked

- **Colour.** Every colour comes from `src/constants/tokens.ts` through `useTheme()`. A hex string, `rgb()` or `hsl()`, a named colour, a `0x` colour number or `PlatformColor` anywhere else under `src` fails the lint (`eslint/hex-rule.js`) and `src/lib/hexAndDeadCode.source.test.ts`. The allowlist (`eslint/hex-allowlist.json`) is empty and stays empty.
- **Words.** Every string is a key in `src/locales/en.json` and `fr.json`.
- **Layout.** Start and end, never left and right; rows stack above 130% font scale; touch targets are at least 44 points.
- **No dead code.** A file nothing imports and a dependency nothing uses are removed (`hexAndDeadCode.source.test.ts` checks the starter leftovers and that every image under `assets/images` is used).

## Folders

- `src/app` Expo Router routes (`(tabs)` holds the five tabs, `onboarding` the sign-in flow).
- `src/components`, `src/components/ui` screen parts and the shared component library.
- `src/lib` pure view logic and rules; `src/hooks`; `src/services` Supabase calls; `src/constants` tokens, icons, motion.
- `src/locales` the English and French catalogues.
- `scripts/icons/generate-icons.mjs` regenerates `src/constants/iconPaths.ts` from `@phosphor-icons/core`; `scripts/perf` and `perf/README.md` measure the bundle against the recorded baseline.
