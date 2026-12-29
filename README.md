# LII — Love in Immigration

Telegram Mini App starter and interactive product prototype.

## Stack
- Vite (static frontend)
- Telegram Web Apps SDK
- Vanilla JavaScript and CSS

## Local development
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

## Current prototype scope
- Discovery screen with sample profiles
- Dynamic intent selection
- Demo chat with LII AI LOVER-style prompts
- Night Mode concept screen
- Profile draft form with an 18+ age guard

## Not connected yet
Authentication, real user profiles, database, photo storage, real likes/matches, messaging, translation, AI inference, payments, moderation and age verification must be implemented before public launch.

Never put Telegram bot tokens or other secrets in frontend code. Configure secrets as server-side environment variables.


## Native mobile preparation (Android and iOS)

The project is configured for Capacitor with app ID `com.lii.loveinimmigration`.

After cloning the repository:

```bash
npm install
npx cap add android
npx cap add ios
npm run mobile:sync
```

Open the native projects:

```bash
npm run android
npm run ios
```

Requirements:
- Android APK/AAB builds require Android Studio and the Android SDK.
- iOS device builds and App Store distribution require macOS with Xcode. Installing on a physical iPhone also requires Apple signing/provisioning.
- The current LII frontend is still a prototype. Telegram Mini App authentication and the `/api/profile` endpoint need a native-app authentication/API configuration before standalone native builds can be considered production-ready.
