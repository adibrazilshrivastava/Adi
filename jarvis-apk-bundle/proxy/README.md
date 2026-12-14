# JARVIS Groq proxy deployment

The APK contains no Groq credential. The proxy uses `GROQ_API_KEY` from the hosting provider's secret store and forwards chat to Groq's `llama-3.3-70b-versatile` and speech transcription to `whisper-large-v3-turbo`.

## Cloudflare Workers (recommended)

1. Create a Groq API key in your Groq account. Do not paste it into source code, GitHub, or the APK.
2. Install Wrangler and sign in: `npm install --global wrangler`, then `wrangler login`.
3. From this `proxy/` directory, set the encrypted Worker secret: `wrangler secret put GROQ_API_KEY`.
4. Deploy the Worker: `wrangler deploy`. Copy the resulting `https://jarvis-groq-proxy.<your-subdomain>.workers.dev` URL.
5. In GitHub repository **Settings → Secrets and variables → Actions**, add the secret `JARVIS_PROXY_URL` with that Worker URL. Build the APK with **Actions → Build JARVIS APK → Run workflow**. End users install the APK and can chat without entering an API key.

The Worker accepts only `POST /chat` and `POST /transcribe`, expects `X-App-Client: com.aether.jarvis`, and allows the Capacitor app origins by default. Change `ALLOWED_ORIGINS` in `wrangler.toml` only if you host an additional web client.

## Vercel alternative

1. Deploy the `jarvis-apk-bundle/` directory as a Vercel project.
2. Add `GROQ_API_KEY` as an encrypted Vercel **Environment Variable** for the deployment. Never use a `VITE_`/public-prefixed variable for this secret.
3. Optionally add `ALLOWED_ORIGINS`, then deploy or redeploy.
4. Copy the Vercel project base URL. Its rewrites expose `/chat` and `/transcribe`.
5. Save that URL as GitHub Actions secret `JARVIS_PROXY_URL`, then run **Build JARVIS APK**.

## Security and cost notes

`X-App-Client` and CORS are client-identification/browser controls, **not authentication**; a determined caller can spoof them. The included per-instance in-memory limit (20 requests per minute per observed client IP) is best-effort and resets when an instance restarts. For a public APK, add a shared provider-enforced quota/WAF or authenticated per-install/user tokens and billing limits before distributing widely. Never treat a secret proxy URL as a password. Monitor Groq usage and configure spending limits.

The proxy never logs request content or credentials. It rejects oversized input and does not forward upstream error bodies that might contain sensitive diagnostics.
