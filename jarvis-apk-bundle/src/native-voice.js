import { SpeechRecognition } from "@capacitor-community/speech-recognition";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { Capacitor, registerPlugin } from "@capacitor/core";

const proxyUrl = __JARVIS_PROXY_URL__;
const JarvisDevice = registerPlugin("JarvisDevice");
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
let activeRecorder;
let activeStream;
let recordedChunks;

async function proxyFetch(path, options) {
  if (!proxyUrl) {
    throw new Error("JARVIS AI is not connected yet. The app owner must deploy the Groq proxy and rebuild the APK.");
  }
  const response = await fetch(proxyUrl + path, {
    ...options,
    headers: {
      "X-App-Client": "com.aether.jarvis",
      ...options.headers
    }
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The AI proxy returned an invalid response.");
  }
  if (!response.ok) throw new Error(result.error || `The AI proxy returned HTTP ${response.status}.`);
  return result;
}

const nativeVoice = {
  isNative: Capacitor.isNativePlatform(),
  proxyUrlConfigured: Boolean(proxyUrl),

  chat(messages, language, mode) {
    return proxyFetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, language, mode })
    });
  },

  async startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      throw new Error("Audio recording is unavailable on this device.");
    }
    if (this.isNative) {
      const permission = await SpeechRecognition.requestPermissions();
      if (permission.speechRecognition !== "granted") {
        throw new Error("Microphone permission was not granted.");
      }
    }
    activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
      .find(type => MediaRecorder.isTypeSupported(type));
    activeRecorder = mimeType ? new MediaRecorder(activeStream, { mimeType }) : new MediaRecorder(activeStream);
    recordedChunks = [];
    activeRecorder.addEventListener("dataavailable", event => {
      if (event.data.size) recordedChunks.push(event.data);
    });
    activeRecorder.start(250);
  },

  async stopRecording(language) {
    if (!activeRecorder || activeRecorder.state === "inactive") {
      throw new Error("No voice recording is active.");
    }
    const recorder = activeRecorder;
    const chunks = recordedChunks;
    const stream = activeStream;
    activeRecorder = undefined;
    recordedChunks = undefined;
    activeStream = undefined;
    let audio;
    try {
      audio = await new Promise((resolve, reject) => {
        recorder.addEventListener("stop", () => resolve(new Blob(chunks, { type: recorder.mimeType || "audio/webm" })), { once: true });
        recorder.addEventListener("error", event => reject(event.error || new Error("Audio recording failed.")), { once: true });
        recorder.stop();
      });
    } finally {
      stream.getTracks().forEach(track => track.stop());
    }
    if (!audio.size) throw new Error("No audio was captured. Please try again.");
    if (audio.size > MAX_AUDIO_BYTES) throw new Error("That recording is larger than 20 MB. Please try a shorter voice message.");
    const extension = audio.type.includes("mp4") ? "m4a" : "webm";
    const form = new FormData();
    form.set("file", audio, `jarvis-recording.${extension}`);
    form.set("language", language || "auto");
    const result = await proxyFetch("/transcribe", { method: "POST", body: form });
    return result;
  },

  async cancelRecording() {
    const recorder = activeRecorder;
    const stream = activeStream;
    activeRecorder = undefined;
    activeStream = undefined;
    recordedChunks = undefined;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    stream?.getTracks().forEach(track => track.stop());
  },

  async listenWithDevice(language) {
    const permission = await SpeechRecognition.requestPermissions();
    if (permission.speechRecognition !== "granted") throw new Error("Microphone permission was not granted.");
    const availability = await SpeechRecognition.available();
    if (!availability.available) throw new Error("No Android speech-recognition service is available.");
    const result = await SpeechRecognition.start({
      language: language === "hi" ? "hi-IN" : "en-IN",
      maxResults: 1,
      partialResults: false,
      popup: false
    });
    return { text: result.matches?.[0]?.trim() || "", language: "" };
  },

  async stopListening() {
    const { listening } = await SpeechRecognition.isListening();
    if (listening) await SpeechRecognition.stop();
  },

  async speak({ text, language, rate, pitch }) {
    await TextToSpeech.speak({
      text,
      lang: language || "en-IN",
      rate,
      pitch,
      volume: 1,
      queueStrategy: 0
    });
  },

  stopSpeaking() {
    return TextToSpeech.stop();
  }
};

window.JarvisNativeVoice = nativeVoice;
window.JarvisDevice = JarvisDevice;
