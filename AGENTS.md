# AGENTS.md — Tarsy

Instructions for AI coding agents working in `C:\Tarsy`.

## Project Overview

- **App:** Tarsy (`com.tarsy.app`)
- **Stack:** React Native `0.88.0`, React `19.3.0`, TypeScript `6.0.3`, New Architecture enabled (`RCTNewArchEnabled=true`)
- **Key Dependencies:** `react-native-bootsplash`, `react-native-safe-area-context`
- **OS / Shell Note:** Workspace runs on Windows (PowerShell 5.1 uses `;` instead of `&&`).

## Repository Map

- `App.tsx` — Root React Native component (hides BootSplash on mount via `BootSplash.hide({ fade: true })`).
- `index.js` — AppRegistry entry point (`app.json` name: `Tarsy`).
- `docs/prd.md` — Product Requirements Document (product scope, MVP/P1/P2 requirements, architecture, data models, tool allowlist, phased plan, and acceptance criteria).
- `src/tarsy_design_system.md` — Canonical TARSY design system specification (colors, typography, spacing, shapes, motion, voice & content).
- `src/theme/` — Typed React Native theme tokens implementing `src/tarsy_design_system.md`:
  - `src/theme/index.ts` — Barrel exports and unified `theme` object.
  - `src/theme/color.ts` — `colors` (light-mode palette + `accentTeal`) and `darkElevationColors`.
  - `src/theme/font.ts` — `fontFamilies`, `typography` scale, and `tabularNumsStyle`.
  - `src/theme/spacing.ts` — `spacing` gutters/margins and `layout` shell dimensions.
  - `src/theme/shape.ts` — `radius` tokens and `borders.hairlineWidth`.
  - `src/theme/motion.ts` — `motion` curves/durations and `aiCoreStates`.
- `src/shared/` — Shared utilities and barrel exports (`src/shared/index.ts`, `src/shared/utils/index.ts`):
  - `src/shared/utils/responsive.ts` — Responsive sizing & breakpoint utilities (`useResponsive`, `normalize`, `normalizeFont`, `normalizeVertical`, `ms`, `wp`, `hp`, `rf`, `isTablet`, `SCREEN_WIDTH`, `SCREEN_HEIGHT`, `dimensionSubscription`).
- `src/domain/` — Pure TypeScript domain models, Zod schemas, and helpers (`src/domain/types/user.ts`).
- `src/repositories/` — Storage-agnostic interfaces (`interfaces/`) and MMKV implementations (`mmkv/storage.ts`, `mmkv/mmkvSettingsRepository.ts`).
- `src/store/` — Redux Toolkit store (`index.ts`, `hooks.ts`, `slices/userSlice.ts`).
- `src/app/` — Navigation shell and custom chrome (`navigation/MainNavigator.tsx`, `components/FloatingTabBar.tsx`).
- `src/services/` — Device & platform integrations (`voice/speechToText.ts` wrapping Android `TarsySpeechModule`).
- `src/features/` — Feature-first UI modules (`onboarding/`, `home/`, `chat/`, `memories/`, `tasks/`, `settings/`).
- `src/assets/fonts/` — Linked static `.ttf` fonts.
- `src/assets/bootsplash/` — Generated BootSplash manifest and PNG assets (`tarsy-logo.png` source in `src/assets/`).
- `react-native.config.js` — Declares `./src/assets/fonts/` for asset linking.
- `android/` — Android Gradle project (`MainActivity.kt` is at `android/app/src/main/java/com/com.tarsy.app/MainActivity.kt`).
- `ios/` — iOS Xcode project (`SceneDelegate.swift` initializes `RNBootSplash` for RN >= 0.88).
- `jest/setup.js` & `__tests__/` — Jest setup (mocks native modules such as `react-native-bootsplash`) and tests.

## Commands

```powershell
npm start            # Start Metro bundler
npm run android      # Build and run on Android device/emulator
npm run ios          # Build and run on iOS simulator (macOS)
npx tsc --noEmit     # TypeScript typecheck
npm run lint         # ESLint check
npm test             # Jest unit tests
npx react-native-asset  # Re-link fonts after changing src/assets/fonts/
```

## Design System & Styling

- Follow `src/tarsy_design_system.md` and always import tokens from `src/theme` (`colors`, `darkElevationColors`, `typography`, `fontFamilies`, `tabularNumsStyle`, `spacing`, `layout`, `radius`, `borders`, `motion`, `aiCoreStates`) instead of hardcoding hex colors, font sizes, spacing, radii, or animation timings.
- Light-mode editorial aesthetic: paper-white (`colors.background`) and stepped off-white (`colors.surfaceContainer`, `colors.surfaceContainerHigh`) surfaces separated by `borders.hairlineWidth` (`1px`) `colors.outline` borders, with ink-black (`colors.primary`) controls and restrained teal (`colors.secondary`, `colors.accentTeal`) accents.
- Typography pairing: spread `typography.*` presets (`displayLg` / `headlineLg` / `headlineMd` with `InstrumentSerif`, `title*` / `body*` / `label*` with `PlusJakartaSans`, `mono*` for telemetry), and apply `tabularNumsStyle` to counts, percentages, and timestamps.
- Responsive sizing: use helpers from `src/shared/utils/responsive.ts` (`useResponsive()` inside components for orientation/resize-reactive layouts, or `normalize`, `normalizeFont`, `normalizeVertical`, `ms`, `wp`, `hp`, `rf`, `isTablet` in `StyleSheet.create`) so spacing, typography, and dimensions scale cleanly across mobile and tablet viewports (baseline `375x812`).
- Copy & voice: calm, concise, sentence case for messages/descriptions, title case for navigation/widget headers, uppercase `typography.monoSm` for system status tags, and direct verb phrases for actions.
- Keep `src/tarsy_design_system.md` and `src/theme/` in sync when adding or updating design tokens.

## Coding Conventions

- Follow `.prettierrc.js`: single quotes, trailing commas (`all`), `arrowParens: 'avoid'`.
- Follow `.eslintrc.js` (`@react-native`) and `tsconfig.json` (extends `@react-native/typescript-config`, `strict: true`, `jsx: "react-native"`, path alias `@/*` → `./src/*`).
- Use absolute imports via `@/*` (configured in `tsconfig.json`, `babel.config.js`, and `jest.config.js`, e.g., `import { colors } from '@/theme'` or `import { useResponsive } from '@/shared'`) instead of deep relative paths (`../../`).
- Prefer TypeScript functional components, React hooks, and `StyleSheet.create`.

## Fonts & Native Assets

Only static `.ttf` files are linked (no variable fonts, no `PlusJakartaSans` italics; `Spline Sans Mono` is not yet linked and currently falls back to system monospace in `src/theme/font.ts`). Use exact `fontFamily` names from `fontFamilies` without adding conflicting `fontWeight` on Android:
- **Serif:** `InstrumentSerif-Regular`, `InstrumentSerif-Italic`
- **Sans:** `PlusJakartaSans-ExtraLight`, `PlusJakartaSans-Light`, `PlusJakartaSans-Regular`, `PlusJakartaSans-Medium`, `PlusJakartaSans-SemiBold`, `PlusJakartaSans-Bold`, `PlusJakartaSans-ExtraBold`

## Guardrails & Verification

- Never commit secrets, keystores, or build artifacts (`android/app/build/`, `ios/Pods/`).
- When adding a native dependency that throws in Jest (e.g., TurboModules), add its mock to `jest/setup.js`.
- After editing `.ts` / `.tsx` files, run `npx tsc --noEmit`, `npm run lint`, and `npm test` before reporting completion.
