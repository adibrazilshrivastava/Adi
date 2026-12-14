# JARVIS

JARVIS is a Capacitor Android voice assistant. Its web app and Android project live in [`jarvis-apk-bundle/`](jarvis-apk-bundle/).

## AI proxy setup

The APK contains no provider API key. To enable chat and multilingual voice transcription:

1. Deploy the Cloudflare Worker in [`jarvis-apk-bundle/proxy/`](jarvis-apk-bundle/proxy/) or the Vercel alternative in [`jarvis-apk-bundle/api/`](jarvis-apk-bundle/api/).
2. Set `GROQ_API_KEY` as an encrypted secret in the hosting provider.
3. Add the deployed proxy base URL as the GitHub Actions secret `JARVIS_PROXY_URL`.
4. Run the **Build JARVIS APK** workflow and install its APK artifact.

See [`proxy/README.md`](jarvis-apk-bundle/proxy/README.md) for deployment steps and proxy security limitations. Without an owner-deployed proxy, AI chat and Whisper transcription are unavailable.

## Local Android build

From `jarvis-apk-bundle/`:

```sh
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

Set `VITE_JARVIS_PROXY_URL` while building to connect a locally built APK to an already deployed proxy. The optional accessibility service only performs explicit Home/Back navigation; it does not read screen content or bypass Android lock-screen authentication.
