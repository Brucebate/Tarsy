---
name: manage-assets
description: >-
  Use this skill when adding, removing, or updating custom fonts in src/assets/fonts
  or regenerating the native splash screen with react-native-bootsplash.
---

# Manage Fonts and Splash Assets

Follow these steps when updating Tarsy's bundled fonts or native BootSplash assets.

## Custom Fonts

1. Place only static `.ttf` files directly inside `src/assets/fonts/` (avoid variable fonts or nested folders).
2. Ensure each `.ttf` filename without `.ttf` matches its PostScript `name` record so `fontFamily` works identically on Android and iOS.
3. Link assets into Android (`android/app/src/main/assets/fonts/`) and iOS (`ios/Tarsy/Info.plist` + `project.pbxproj`):
   ```powershell
   npx --yes react-native-asset
   ```
4. Verify no stale font entries remain in `ios/Tarsy/Info.plist` (`UIAppFonts`) or `android/app/src/main/assets/fonts/`, then run `npx tsc --noEmit; npm run lint; npm test`.

## BootSplash Screen

1. Ensure the source logo is a `.png` or `.svg` (for example `src/assets/tarsy-logo.png`, background `#00040F`). `react-native-bootsplash` does not accept `.jpg`.
2. Regenerate native assets:
   ```powershell
   npx react-native-bootsplash generate src/assets/tarsy-logo.png --platforms=android,ios --background=#00040F --logo-width=160 --assets-output=src/assets/bootsplash
   ```
3. Check that `android/app/src/main/res/values/styles.xml` preserves `<item name="darkContentBarsStyle">false</item>` inside `BootTheme` if using a dark splash background.
