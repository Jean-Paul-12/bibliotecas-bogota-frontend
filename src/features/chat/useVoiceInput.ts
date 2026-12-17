/**
 * Hook de entrada por voz usando Web Speech API.
 *
 * - Solo disponible en navegadores que soporten SpeechRecognition.
 * - En Firefox y navegadores sin soporte, `isSupported` es false y el botón se oculta.
 * - Transcripción en español colombiano (es-CO).
 * - El texto dictado pasa por los mismos guardrails del backend.
 */

import { useState, useEffect, useCallback, useRef } from 'react';

/** Interfaz de la Web Speech API */
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface UseVoiceInputReturn {
  /** True si el navegador soporta la Web Speech API */
  isSupported: boolean;
  /** True si el micrófono está activo */
  isListening: boolean;
  /** Texto transcrito en tiempo real */
  transcript: string;
  /** Iniciar grabación */
  startListening: () => void;
  /** Detener grabación */
  stopListening: () => void;
  /** Error de reconocimiento (si lo hay) */
  error: string | null;
}

/**
 * Hook para capturar entrada por voz del usuario.
 *
 * @returns Estado y controles del reconocimiento de voz.
 *
 * @example
 * ```tsx
 * const { isSupported, isListening, transcript, startListening, stopListening } = useVoiceInput();
 *
 * if (isSupported) {
 *   return <button onClick={isListening ? stopListening : startListening}>🎤</button>
 * }
 * ```
 */
export function useVoiceInput(): UseVoiceInputReturn {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Verificar soporte del navegador
  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance; webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ??
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).webkitSpeechRecognition
      : undefined;

  const isSupported = !!SpeechRecognitionCtor;

  useEffect(() => {
    if (!SpeechRecognitionCtor) return;

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'es-CO';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join('');
      setTranscript(transcript);
    };

    recognition.onerror = () => {
      setError('No se pudo capturar el audio. Verifica los permisos del micrófono.');
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
    };
  }, [SpeechRecognitionCtor]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current || isListening) return;
    setTranscript('');
    setError(null);
    setIsListening(true);
    try {
      recognitionRef.current.start();
    } catch {
      setIsListening(false);
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    startListening,
    stopListening,
    error,
  };
}
