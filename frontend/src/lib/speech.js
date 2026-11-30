export const SPEECH_LOCALES = { bn: 'bn-BD', en: 'en-US' };

const BANGLA = /[ঀ-৿]/;
const MAX_CHUNK = 180;

function synthesis() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : null;
}

export function textLanguage(text, fallback = 'en') {
  if (!text) return fallback;
  return BANGLA.test(text) ? 'bn' : 'en';
}

function voiceFor(lang) {
  const voices = synthesis()?.getVoices() ?? [];
  const locale = (voice) => voice.lang?.toLowerCase().replace('_', '-') ?? '';
  const preferred = SPEECH_LOCALES[lang]?.toLowerCase();
  return (
    voices.find((voice) => locale(voice) === preferred) ??
    voices.find((voice) => locale(voice).startsWith(lang))
  );
}

export function voicesReady() {
  return (synthesis()?.getVoices().length ?? 0) > 0;
}

export function onVoicesChanged(callback) {
  const engine = synthesis();
  if (!engine?.addEventListener) return () => {};
  engine.addEventListener('voiceschanged', callback);
  return () => engine.removeEventListener('voiceschanged', callback);
}

export function canSpeak(lang) {
  const engine = synthesis();
  if (!engine) return false;
  if (!lang) return true;
  return Boolean(voiceFor(lang));
}

export function splitForSpeech(text) {
  const sentences = text.match(/[^।.!?\n]+[।.!?]?/g) ?? [text];
  const chunks = [];
  for (const sentence of sentences.map((s) => s.trim()).filter(Boolean)) {
    const last = chunks.at(-1);
    if (last && last.length + sentence.length < MAX_CHUNK)
      chunks[chunks.length - 1] = `${last} ${sentence}`;
    else chunks.push(sentence);
  }
  return chunks;
}

export function speak(text, lang = 'bn', { onEnd } = {}) {
  const engine = synthesis();
  const voice = voiceFor(lang);
  if (!engine || !text || !voice) return false;
  try {
    engine.cancel();
    const chunks = splitForSpeech(text);
    chunks.forEach((chunk, index) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = voice.lang;
      utterance.voice = voice;
      utterance.rate = 0.9;
      if (index === chunks.length - 1 && onEnd) utterance.onend = onEnd;
      if (onEnd) utterance.onerror = onEnd;
      engine.speak(utterance);
    });
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  synthesis()?.cancel();
}

export function speechRecognition() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function recognitionErrorKey(code) {
  if (code === 'not-allowed' || code === 'service-not-allowed') return 'voice.errors.blocked';
  if (code === 'network') return 'voice.errors.network';
  if (code === 'no-speech') return 'voice.errors.noSpeech';
  if (code === 'language-not-supported') return 'voice.errors.language';
  if (code === 'aborted') return null;
  return 'voice.errors.generic';
}
