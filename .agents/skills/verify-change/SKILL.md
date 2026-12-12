---
name: verify-change
description: >-
  Use this skill before finishing any code or configuration change in Tarsy to run
  TypeScript, ESLint, and Jest verification checks and diagnose native mock issues.
---

# Verify Change

Run the project checks from `C:\Tarsy` after completing edits.

## Steps

1. Run TypeScript, ESLint, and Jest in PowerShell:
   ```powershell
   npx tsc --noEmit; npm run lint; npm test
   ```
2. If Jest fails with `TurboModuleRegistry.getEnforcing(...): '<Module>' could not be found`:
   - Add a module mock in `jest/setup.js` matching the library's public JS API.
   - Re-run `npm test` to verify all test suites pass.
3. If native files (`android/`, `ios/`, `src/assets/fonts/`, or `src/assets/bootsplash/`) changed:
   - Remind the user to rebuild the native app (`npm run android`, or `bundle exec pod install` in `ios/` followed by `npm run ios` on macOS).
