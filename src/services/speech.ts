import type { LanguageCode } from '../types/shramsetu';

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionConstructor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export async function requestMicrophonePermission(): Promise<{
  granted: boolean;
  message?: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      granted: true,
    };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return { granted: true };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        granted: false,
        message:
          'Microphone access was denied. Please allow microphone permission in your browser settings or type your work details below.',
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        granted: false,
        message:
          'No microphone was found on this device. You can type or tap a sample phrase below instead.',
      };
    }
    return {
      granted: false,
      message:
        'Could not access the microphone on this browser. Please type your work details manually below.',
    };
  }
}

export function findBestVoice(language: LanguageCode): {
  voice: SpeechSynthesisVoice | null;
  exactMatch: boolean;
} {
  if (!isSpeechSynthesisSupported()) {
    return { voice: null, exactMatch: false };
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    return { voice: null, exactMatch: false };
  }

  const exact = voices.find((v) => v.lang.toLowerCase() === language.toLowerCase());
  if (exact) return { voice: exact, exactMatch: true };

  const prefix = language.split('-')[0].toLowerCase();
  const partial = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (partial) return { voice: partial, exactMatch: true };

  const indianEnglish = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  if (indianEnglish) return { voice: indianEnglish, exactMatch: false };

  return { voice: voices[0] || null, exactMatch: false };
}

export function speakAloud(
  text: string,
  language: LanguageCode,
  muted: boolean
): { spoken: boolean; fallbackNotice?: string } {
  if (muted || !text.trim()) {
    return { spoken: false };
  }
  if (!isSpeechSynthesisSupported()) {
    return {
      spoken: false,
      fallbackNotice: 'Voice playback is not supported in this browser.',
    };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const { voice, exactMatch } = findBestVoice(language);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = exactMatch ? language : voice.lang;
    } else {
      utterance.lang = language;
    }
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);

    if (!exactMatch && language !== 'en-IN') {
      return {
        spoken: true,
        fallbackNotice: `No native ${language} voice is installed on this device; using available fallback voice.`,
      };
    }
    return { spoken: true };
  } catch {
    return {
      spoken: false,
      fallbackNotice: 'Unable to play voice output on this device.',
    };
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}
