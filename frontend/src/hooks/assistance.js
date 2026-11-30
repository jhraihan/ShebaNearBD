import { useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { ScreenVoiceContext } from '@/app/screen-voice-context';
import {
  canSpeak,
  onVoicesChanged,
  recognitionErrorKey,
  SPEECH_LOCALES,
  speak,
  speechRecognition,
  stopSpeaking,
  textLanguage,
  voicesReady,
} from '@/lib/speech';

function useVoicesVersion() {
  return useSyncExternalStore(onVoicesChanged, voicesReady, () => false);
}

export function useReadAloud(text) {
  const { i18n } = useTranslation();
  useVoicesVersion();
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef(null);

  const stop = useCallback(() => {
    stopSpeaking();
    audioRef.current?.pause();
    audioRef.current = null;
    setSpeaking(false);
  }, []);

  const read = useCallback(
    (content, audioSrc) => {
      stop();
      const lang = textLanguage(content, i18n.language);
      if (canSpeak(lang) && speak(content, lang, { onEnd: () => setSpeaking(false) })) {
        setSpeaking(true);
        return true;
      }
      if (!audioSrc) return false;
      const audio = new Audio(audioSrc);
      audioRef.current = audio;
      audio.onended = () => setSpeaking(false);
      audio.play().catch(() => setSpeaking(false));
      setSpeaking(true);
      return true;
    },
    [i18n.language, stop],
  );

  useEffect(() => stop, [stop]);

  return { supported: canSpeak(textLanguage(text, i18n.language)), speaking, read, stop };
}

export function useVoiceTyping(onText) {
  const { i18n } = useTranslation();
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [errorKey, setErrorKey] = useState(null);
  const recognitionRef = useRef(null);
  const Recognition = speechRecognition();

  const start = () => {
    if (!Recognition || listening) return;
    const recognition = new Recognition();
    recognition.lang = SPEECH_LOCALES[i18n.language] ?? i18n.language;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      const finished = results.filter((result) => result.isFinal);
      setHeard(results.map((result) => result[0].transcript).join(' '));
      const text = finished
        .map((result) => result[0].transcript)
        .join(' ')
        .trim();
      if (text && finished.length === results.length) onText(text);
    };
    recognition.onend = () => {
      setListening(false);
      setHeard('');
    };
    recognition.onerror = (event) => {
      setErrorKey(recognitionErrorKey(event.error));
      setListening(false);
    };
    recognitionRef.current = recognition;
    setErrorKey(null);
    try {
      recognition.start();
      setListening(true);
    } catch {
      setErrorKey('voice.errors.generic');
    }
  };

  const stop = () => recognitionRef.current?.stop();

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { supported: Boolean(Recognition), listening, heard, errorKey, start, stop };
}

export function useScreenVoice(text) {
  const { setText } = useContext(ScreenVoiceContext);
  useEffect(() => {
    setText(text ?? '');
    return () => setText('');
  }, [text, setText]);
}

function subscribe(callback) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export function useOnlineStatus() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}
