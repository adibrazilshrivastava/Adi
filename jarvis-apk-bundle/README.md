# JARVIS APK bundle

This folder contains the orb-first **JARVIS** app and its Capacitor Android wrapper. The intro reads “MADE IN INDIA / BY / ADITYA SHRIVASTAVA.” The app name shown on the phone is JARVIS.

The app uses Groq Llama chat and Whisper multilingual transcription through a serverless proxy. Users do not enter or ship any API key. The first-time owner must deploy the proxy, save its URL as GitHub Actions secret `JARVIS_PROXY_URL`, and set the Groq key as a hosting-provider secret; see [`proxy/README.md`](proxy/README.md). Until that setup is complete, the app cannot connect to AI. Proxy headers and CORS are not authentication; read the proxy security notes before sharing a public build.

Voice input supports automatic language detection, English, and Hindi/Hinglish. Android uses native microphone capture and TTS. Device actions include opening supported apps, YouTube search, alarms, flashlight, Android settings, wake-screen/keyguard prompt, and optional explicitly enabled Accessibility-service Home/Back. JARVIS never bypasses device authentication. The app builds a **debug APK**; it is not a Play Store-signed release.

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

On Android, the orb records audio and sends it to the private proxy for Whisper transcription. The first voice interaction asks for microphone permission; a device text-to-speech engine is used for replies. Type requests use the same Groq proxy. Device controls that need Accessibility require the user to enable the optional JARVIS service in Android settings; other controls use normal Android permission prompts and system confirmation.
