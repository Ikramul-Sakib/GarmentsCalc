# GarmentsCalc

An offline Android calculator for garments and textile work. Search 50 formulas across eight categories in English or Bangla. Version 1 enables 24 formulas; the others are marked **Pending review**. Calculations, favorites, settings and saved history stay on the device. No account is required.

## Run locally

Use Node.js 24 LTS and npm (the integration tests use Node's built-in SQLite). From the project root:

```sh
npm ci
npx expo start
```

Open the project on an Android device with an SDK 58-compatible Expo Go or development build. Development requires access to Metro; a standalone APK does not. The app uses Expo Router, React Native Paper, TypeScript and expo-sqlite.

## Using the app

- Open Home or Calculators, choose an enabled formula, enter values and units, then tap **Calculate**. Editing an input invalidates the old result.
- Tap **Save** to keep a snapshot, or enable auto-save in Settings. History displays the originally saved result; **Reuse inputs** does not recalculate until you tap Calculate.
- Settings controls language, theme, display precision and auto-save. Display rounding does not change stored values.
- Settings → Backup exports unencrypted JSON through the system share sheet. Backups may contain sensitive business data. Import previews record counts and requires confirmation before replacing history, favorites and settings. The file size limit is 5 MiB.

## Check and build

```sh
npx tsc --noEmit
npx jest
npx expo-doctor
```

Android identity: **GarmentsCalc**, package **com.garmentscalc.app**, version **1.0.0**, version code **1**. Confirm package availability before first store publication. Launcher and splash assets are local.

From an authenticated Expo account, link the project to EAS on first use, then choose the intended build:

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform android --profile production
```

Preview builds an internally distributed APK for direct installation. Production builds an AAB for store distribution. EAS cloud builds require network access; app runtime does not. Keep signing credentials private. Before distribution, install the signed APK on a physical phone and complete the outstanding checks in the [acceptance report](docs/test-report.md). The [project specifications](docs/) define the release gate.
