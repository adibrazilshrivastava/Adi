# JARVIS AETHER APK bundle

This folder contains the web assistant and a Capacitor Android wrapper. It builds a **debug APK**; it is not a Play Store-signed release.

## Build on GitHub

Copy this folder's contents into the root of a GitHub repository, then run **Actions → Build Android APK → Run workflow**. The workflow uploads `app-debug.apk` as the `jarvis-aether-debug-apk` artifact.

## Build locally

Install Node.js 24, Java 21, and the Android SDK, then run:

```sh
npm ci
npx cap sync android
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Configure the assistant

Launch the app and enter a Gemini API key in **API settings**. ElevenLabs is optional; without it, the app uses device speech synthesis when available. API keys are stored in the app's local browser storage on that device. The app sends requests directly to Google and, when configured, ElevenLabs.

Voice recognition depends on Web Speech API support in the installed Android WebView/browser and may not be available on every device. Text input remains available.
