import { Capacitor } from "@capacitor/core";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

window.JarvisNativeVoice = {
  isNative: Capacitor.isNativePlatform(),

  async listen(language) {
    const permission = await SpeechRecognition.requestPermissions();
    if (permission.speechRecognition !== "granted") {
      throw new Error("Microphone permission was not granted.");
    }

    const availability = await SpeechRecognition.available();
    if (!availability.available) {
      throw new Error("No Android speech-recognition service is available on this device.");
    }

    const result = await SpeechRecognition.start({
      language,
      maxResults: 1,
      partialResults: false,
      popup: false
    });
    return result.matches?.[0]?.trim() || "";
  },

  async stopListening() {
    const { listening } = await SpeechRecognition.isListening();
    if (listening) await SpeechRecognition.stop();
  },

  async speak({ text, language, rate, pitch }) {
    await TextToSpeech.speak({
      text,
      lang: language,
      rate,
      pitch,
      volume: 1,
      queueStrategy: 0
    });
  },

  async stopSpeaking() {
    await TextToSpeech.stop();
  }
};
