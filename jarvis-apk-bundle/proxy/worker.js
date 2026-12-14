const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_TRANSCRIPTION_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const APP_CLIENT = "com.aether.jarvis";
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_BODY_BYTES = 512 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;
const rateBuckets = new Map();
const defaultOrigins = new Set([
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
  "http://127.0.0.1"
]);

function responseHeaders(origin, allowedOrigins) {
  const headers = new Headers({
    "cache-control": "no-store",
    "content-type": "application/json; charset=utf-8",
    "vary": "Origin"
  });
  if (origin && allowedOrigins.has(origin)) {
    headers.set("access-control-allow-origin", origin);
    headers.set("access-control-allow-methods", "POST, OPTIONS");
    headers.set("access-control-allow-headers", "Content-Type, X-App-Client");
    headers.set("access-control-max-age", "600");
  }
  return headers;
}

function jsonResponse(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers });
}

function originAllowlist(env) {
  const configured = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);
  return new Set([...defaultOrigins, ...configured]);
}

function isRateLimited(ip) {
  const now = Date.now();
  const previous = rateBuckets.get(ip);
  if (!previous || now - previous.startedAt >= RATE_WINDOW_MS) {
    rateBuckets.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  previous.count += 1;
  return previous.count > RATE_LIMIT;
}

function validMessageList(messages) {
  return Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= 30 &&
    messages.every(message =>
      message &&
      (message.role === "user" || message.role === "assistant") &&
      typeof message.content === "string" &&
      message.content.length > 0 &&
      message.content.length <= 12_000
    );
}

function validateAction(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { type: "none" };
  switch (value.type) {
    case "open_app": {
      const apps = new Set(["youtube", "whatsapp", "instagram", "chrome", "spotify", "maps", "camera", "calculator", "settings", "phone", "gallery"]);
      if (!apps.has(value.app)) return { type: "none" };
      return { type: "open_app", app: value.app, query: typeof value.query === "string" ? value.query.slice(0, 200) : "" };
    }
    case "wake_screen":
      return { type: "wake_screen" };
    case "toggle_flashlight":
      return typeof value.enabled === "boolean" ? { type: "toggle_flashlight", enabled: value.enabled } : { type: "none" };
    case "set_alarm":
      return Number.isInteger(value.hour) && value.hour >= 0 && value.hour <= 23 &&
        Number.isInteger(value.minute) && value.minute >= 0 && value.minute <= 59
        ? { type: "set_alarm", hour: value.hour, minute: value.minute, label: typeof value.label === "string" ? value.label.slice(0, 80) : "JARVIS alarm" }
        : { type: "none" };
    case "open_system_setting": {
      const allowed = new Set(["wifi", "bluetooth", "display", "app", "accessibility"]);
      return allowed.has(value.setting) ? { type: "open_system_setting", setting: value.setting } : { type: "none" };
    }
    case "navigation":
      return value.action === "home" || value.action === "back"
        ? { type: "navigation", action: value.action }
        : { type: "none" };
    default:
      return { type: "none" };
  }
}

function systemPrompt(language) {
  return [
    "You are JARVIS, an assistant speaking to a user.",
    "Reply in the same language and script the user used. Understand English, Hindi, Hinglish (Hindi written in Latin script), and other languages.",
    "Detect a device command only when the user explicitly asks for one. Never claim an action succeeded unless the app confirms it.",
    "Return one JSON object only: {\"reply\":\"spoken response\",\"language\":\"BCP-47 locale\",\"action\":{\"type\":\"none\"}}.",
    "Use only these action objects:",
    "{\"type\":\"none\"}; {\"type\":\"open_app\",\"app\":\"youtube|whatsapp|instagram|chrome|spotify|maps|camera|calculator|settings|phone|gallery\",\"query\":\"\"}; {\"type\":\"wake_screen\"}; {\"type\":\"toggle_flashlight\",\"enabled\":true}; {\"type\":\"set_alarm\",\"hour\":7,\"minute\":30,\"label\":\"Alarm\"}; {\"type\":\"open_system_setting\",\"setting\":\"wifi|bluetooth|display|app|accessibility\"}; {\"type\":\"navigation\",\"action\":\"home|back\"}.",
    "Set action.type to none for all ordinary questions. Never suggest or claim that you bypassed a screen lock or authentication.",
    "The requested speech preference is " + (language || "auto-detect from the conversation") + ". For Hinglish, preserve the user's Hindi-English mix and choose hi-IN when it is mostly Hindi, otherwise en-IN."
  ].join(" ");
}

async function handleChat(request, env, headers) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) return jsonResponse({ error: "Request body is too large." }, 413, headers);
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return jsonResponse({ error: "Request body is too large." }, 413, headers);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: "Expected a JSON request body." }, 400, headers);
  }
  if (!validMessageList(input.messages)) {
    return jsonResponse({ error: "messages must contain 1–30 user or assistant messages." }, 400, headers);
  }
  const language = typeof input.language === "string" ? input.language.slice(0, 32) : "auto";
  const mode = new Set(["AMBIENT", "FOCUS", "DEEP"]).has(input.mode) ? input.mode : "AMBIENT";
  const upstream = await fetch(GROQ_CHAT_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.GROQ_API_KEY}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt(language) + " Reply style: " + mode + "." },
        ...input.messages
      ],
      temperature: 0.4,
      max_tokens: 900,
      response_format: { type: "json_object" }
    })
  });
  if (!upstream.ok) {
    console.error("Groq chat request failed with status", upstream.status);
    return jsonResponse({ error: "The AI service could not complete the request. Please try again." }, 502, headers);
  }
  const data = await upstream.json();
  let result;
  try {
    result = JSON.parse(data.choices?.[0]?.message?.content || "");
  } catch {
    return jsonResponse({ error: "The AI service returned an invalid response. Please try again." }, 502, headers);
  }
  if (typeof result.reply !== "string" || !result.reply.trim()) {
    return jsonResponse({ error: "The AI service returned no reply." }, 502, headers);
  }
  return jsonResponse({
    reply: result.reply.slice(0, 6000),
    language: typeof result.language === "string" ? result.language.slice(0, 32) : "",
    action: validateAction(result.action)
  }, 200, headers);
}

async function handleTranscription(request, env, headers) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_AUDIO_BYTES + 1024 * 1024) {
    return jsonResponse({ error: "Audio file is too large. Maximum size is 20 MB." }, 413, headers);
  }
  let incoming;
  try {
    incoming = await request.formData();
  } catch {
    return jsonResponse({ error: "Expected multipart form data containing an audio file." }, 400, headers);
  }
  const audio = incoming.get("file");
  if (!(audio instanceof File) || audio.size === 0 || audio.size > MAX_AUDIO_BYTES) {
    return jsonResponse({ error: "A non-empty audio file up to 20 MB is required." }, 400, headers);
  }
  const form = new FormData();
  form.set("file", audio, audio.name || "recording.webm");
  form.set("model", "whisper-large-v3-turbo");
  form.set("response_format", "verbose_json");
  form.set("temperature", "0");
  const language = incoming.get("language");
  if (typeof language === "string" && language !== "auto" && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(language)) {
    form.set("language", language.slice(0, 3).toLowerCase());
  }
  const upstream = await fetch(GROQ_TRANSCRIPTION_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${env.GROQ_API_KEY}` },
    body: form
  });
  if (!upstream.ok) {
    console.error("Groq transcription request failed with status", upstream.status);
    return jsonResponse({ error: "Speech transcription failed. Please try again." }, 502, headers);
  }
  const result = await upstream.json();
  if (typeof result.text !== "string" || !result.text.trim()) {
    return jsonResponse({ error: "No speech was detected. Try speaking again." }, 422, headers);
  }
  return jsonResponse({
    text: result.text.slice(0, 12_000),
    language: typeof result.language === "string" ? result.language.slice(0, 20) : ""
  }, 200, headers);
}

export async function handleRequest(request, env) {
  const origin = request.headers.get("origin");
  const allowlist = originAllowlist(env);
  const headers = responseHeaders(origin, allowlist);
  if (origin && !allowlist.has(origin)) return jsonResponse({ error: "Origin is not allowed." }, 403, headers);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405, headers);
  if (request.headers.get("x-app-client") !== APP_CLIENT) {
    return jsonResponse({ error: "Invalid app client." }, 403, headers);
  }
  if (!env.GROQ_API_KEY) return jsonResponse({ error: "AI proxy is not configured. The app owner must deploy the proxy and set its GROQ_API_KEY secret." }, 503, headers);

  const forwardedAddresses = request.headers.get("x-forwarded-for")?.split(",");
  const ip = request.headers.get("cf-connecting-ip") || forwardedAddresses?.at(-1)?.trim() || "unknown";
  if (isRateLimited(ip)) return jsonResponse({ error: "Rate limit reached. Please wait a minute and try again." }, 429, headers);
  try {
    const url = new URL(request.url);
    if (url.pathname === "/chat") return await handleChat(request, env, headers);
    if (url.pathname === "/transcribe") return await handleTranscription(request, env, headers);
    return jsonResponse({ error: "Not found." }, 404, headers);
  } catch (error) {
    console.error("JARVIS proxy request failed.", error);
    return jsonResponse({ error: "The AI proxy could not complete the request." }, 502, headers);
  }
}

export default { fetch: handleRequest };
