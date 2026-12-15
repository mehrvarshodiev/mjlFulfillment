# MJL Fulfillment mobile app

Native Android and iOS client built with React Native and Expo SDK 58.

## Current MVP

- Native home screen and bottom navigation.
- Native fulfillment calculator connected to the website's shared quote API.
- Existing secure contact form and sign-in pages embedded from the production website.
- Russian and English interface selection.
- Shared visual identity and app icon.

The calculator is indicative only because `src/data/pricing.ts` currently contains demo rates. Do not accept payments or publish these values as final commercial tariffs until the business owner approves the price list.

## Run locally

```bash
cd apps/mobile
npm install
npx expo install --check
npx expo start
```

Scan the QR code with Expo Go for development, or use a development build for features that require a native binary.

## Build Android and iOS

The repository includes EAS profiles in `eas.json`.

```bash
cd apps/mobile
npx eas-cli login
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile preview
```

EAS will ask to create/link an Expo project and configure signing credentials. Android preview builds produce an installable APK. iOS distribution requires Apple signing and is delivered through TestFlight or an eligible ad-hoc/internal distribution flow; iOS apps cannot be installed by downloading an APK-like file from a website.

Before store release, configure the Expo project ID, Apple Developer account, Google Play Console, privacy policy, support contact, screenshots, and store metadata.
