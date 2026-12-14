import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "./worker.js";

const appHeader = { "X-App-Client": "com.aether.jarvis" };

test("rejects requests without the JARVIS client header", async () => {
  const response = await handleRequest(new Request("https://proxy.example/chat", { method: "POST" }), {
    GROQ_API_KEY: "test-secret"
  });
  assert.equal(response.status, 403);
});

test("does not proxy chat until the owner configures the server-side Groq secret", async () => {
  const response = await handleRequest(new Request("https://proxy.example/chat", {
    method: "POST",
    headers: appHeader,
    body: JSON.stringify({ messages: [{ role: "user", content: "Hi" }] })
  }), {});
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /owner must deploy/i);
});

test("rejects browser requests from origins outside the configured allowlist", async () => {
  const response = await handleRequest(new Request("https://proxy.example/chat", {
    method: "POST",
    headers: { ...appHeader, origin: "https://untrusted.example" }
  }), { GROQ_API_KEY: "test-secret" });
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("forwards structured multilingual chat with the secret only in the upstream header", async () => {
  const originalFetch = globalThis.fetch;
  let upstreamRequest;
  globalThis.fetch = async (url, options) => {
    upstreamRequest = { url: String(url), options };
    return Response.json({
      choices: [{
        message: {
          content: JSON.stringify({
            reply: "YouTube khol raha hoon.",
            language: "hi-IN",
            action: { type: "open_app", app: "youtube", query: "Arijit Singh" }
          })
        }
      }]
    });
  };
  try {
    const response = await handleRequest(new Request("https://proxy.example/chat", {
      method: "POST",
      headers: { ...appHeader, "content-type": "application/json", "cf-connecting-ip": "chat-test" },
      body: JSON.stringify({
        language: "auto",
        mode: "AMBIENT",
        messages: [{ role: "user", content: "Arijit Singh ke gaane YouTube par chalao" }]
      })
    }), { GROQ_API_KEY: "server-only-secret" });
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(upstreamRequest.url, "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(upstreamRequest.options.headers.authorization, "Bearer server-only-secret");
    assert.equal(upstreamRequest.options.body.includes("server-only-secret"), false);
    assert.equal(data.language, "hi-IN");
    assert.deepEqual(data.action, { type: "open_app", app: "youtube", query: "Arijit Singh" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("discards unsupported device actions returned by the AI", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    choices: [{
      message: {
        content: JSON.stringify({
          reply: "Okay.",
          action: { type: "open_app", app: "arbitrary.package", query: "" }
        })
      }
    }]
  });
  try {
    const response = await handleRequest(new Request("https://proxy.example/chat", {
      method: "POST",
      headers: { ...appHeader, "content-type": "application/json", "cf-connecting-ip": "invalid-action-test" },
      body: JSON.stringify({ messages: [{ role: "user", content: "open that app" }] })
    }), { GROQ_API_KEY: "server-only-secret" });
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(data.action, { type: "none" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("transcribes uploaded audio with Whisper without forwarding a browser API key", async () => {
  const originalFetch = globalThis.fetch;
  let upstreamRequest;
  globalThis.fetch = async (url, options) => {
    upstreamRequest = { url: String(url), options };
    return Response.json({ text: "JARVIS YouTube kholo", language: "hi" });
  };
  try {
    const form = new FormData();
    form.set("file", new File([new Uint8Array([1, 2, 3])], "clip.webm", { type: "audio/webm" }));
    form.set("language", "auto");
    const response = await handleRequest(new Request("https://proxy.example/transcribe", {
      method: "POST",
      headers: { ...appHeader, "cf-connecting-ip": "transcribe-test" },
      body: form
    }), { GROQ_API_KEY: "server-only-secret" });
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(upstreamRequest.url, "https://api.groq.com/openai/v1/audio/transcriptions");
    assert.equal(upstreamRequest.options.headers.authorization, "Bearer server-only-secret");
    assert.equal(upstreamRequest.options.body.get("model"), "whisper-large-v3-turbo");
    assert.equal(upstreamRequest.options.body.has("language"), false);
    assert.equal(data.language, "hi");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
