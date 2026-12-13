# JARVIS APK bundle

This folder contains the orb-first **JARVIS** app and its Capacitor Android wrapper. The intro reads “MADE IN INDIA / BY / ADITYA SHRIVASTAVA.” The app name shown on the phone is JARVIS.

Settings include masked Google Gemini and optional ElevenLabs API keys, response style, speech language, device voice rate and pitch, auto-speech, reduced motion, and clearing chat memory. Each person must enter their own API keys on their device. API keys are not bundled in the shared APK. The app builds a **debug APK**; it is not a Play Store-signed release.

## Build on GitHub

Run **Actions → Build JARVIS APK → Run workflow**. The workflow uploads `app-debug.apk` as the `jarvis-debug-apk` artifact.

## Build locally

Install Node.js 24, Java 21, and the Android SDK, then run:

```sh
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Configure the assistant

Launch the app and enter your Google Gemini API key in **Settings**. Both API key fields are password-masked and saved in the app's local storage on that device. Gemini requests send the key in an HTTP header, not the URL. The app sends requests directly to Google and, when configured, ElevenLabs.

On Android, the orb uses native speech recognition and native text-to-speech. The first voice interaction asks for microphone permission; an Android speech-recognition service and a device text-to-speech engine must be available. If no Gemini key is configured, answers cannot be generated; if voice input is unavailable, typed input remains available.
