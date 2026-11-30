import { useCallback, useEffect, useRef, useState } from "react";

/**
 * expo-speech-recognition calls `requireNativeModule()` at import time, which
 * THROWS when the native module is absent (e.g. running inside Expo Go without
 * a development build). To keep the app fully functional in that case we lazy
 * load the module inside try/catch and expose `available === false` so screens
 * can fall back to a manual transcript input.
 */

type SpeechModule = typeof import("expo-speech-recognition");

let cachedModule: SpeechModule | null | undefined;

function loadSpeechModule(): SpeechModule | null {
  if (cachedModule !== undefined) return cachedModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedModule = require("expo-speech-recognition") as SpeechModule;
  } catch {
    cachedModule = null;
  }
  return cachedModule;
}

interface UseSpeechRecognitionResult {
  /** null while checking, true/false after detection */
  available: boolean | null;
  recognizing: boolean;
  /** Accumulated final transcript. */
  transcript: string;
  /** Live interim transcript (not final yet). */
  interimTranscript: string;
  error: string | null;
  /** Returns an error message on failure, or null if recording started. */
  start: () => Promise<string | null>;
  stop: () => void;
  reset: () => void;
}

/**
 * Wraps expo-speech-recognition. Falls back gracefully: if the native module
 * is unavailable (e.g. Expo Go without a dev build) `available` becomes
 * `false` and the UI offers a manual transcript input instead.
 */
export function useSpeechRecognition(): UseSpeechRecognitionResult {
  // If the native module is missing (e.g. Expo Go without a dev build) we can
  // know that synchronously, so derive the initial state instead of setting it
  // inside an effect (react-hooks/set-state-in-effect).
  const [available, setAvailable] = useState<boolean | null>(() =>
    loadSpeechModule() ? null : false
  );
  const [recognizing, setRecognizing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const transcriptRef = useRef("");
  const interimRef = useRef("");

  // Detect availability once on mount
  useEffect(() => {
    let mounted = true;
    const mod = loadSpeechModule();
    if (!mod) return;
    (async () => {
      try {
        const ok = await mod.ExpoSpeechRecognitionModule.isRecognitionAvailable();
        if (mounted) setAvailable(ok);
      } catch {
        if (mounted) setAvailable(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Register event listeners only when the module is available
  useEffect(() => {
    const mod = loadSpeechModule();
    if (!mod) return;
    const M = mod.ExpoSpeechRecognitionModule;

    const subs = [
      M.addListener("start", () => setRecognizing(true)),
      M.addListener("end", () => setRecognizing(false)),
      M.addListener("error", (event) => {
        setRecognizing(false);
        setError(event.message || event.error || "Speech recognition error");
      }),
      M.addListener("result", (event) => {
        const text = event.results[0]?.transcript ?? "";
        if (event.isFinal) {
          // Dedupe against an already-appended interim flush (iOS emits a final
          // result after stop() that can repeat the flushed interim text).
          const finalText = text.trim();
          const current = transcriptRef.current;
          if (!current.endsWith(finalText)) {
            transcriptRef.current = current
              ? `${current.trim()} ${finalText}`
              : finalText;
          }
          interimRef.current = "";
          setTranscript(transcriptRef.current);
          setInterimTranscript("");
        } else {
          interimRef.current = text;
          setInterimTranscript(text);
        }
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  const start = useCallback(async () => {
    const mod = loadSpeechModule();
    if (!mod) return "Speech recognition is not available in this build.";
    setError(null);
    try {
      const permission = await mod.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        const msg = "Microphone permission is required to record your speech.";
        setError(msg);
        return msg;
      }
      transcriptRef.current = "";
      interimRef.current = "";
      setTranscript("");
      setInterimTranscript("");
      mod.ExpoSpeechRecognitionModule.start({
        lang: "en-US",
        interimResults: true,
        continuous: true,
      });
      return null;
    } catch (e: any) {
      const msg = e?.message || "Failed to start speech recognition.";
      setError(msg);
      return msg;
    }
  }, []);

  const stop = useCallback(() => {
    const mod = loadSpeechModule();
    if (!mod) return;
    try {
      mod.ExpoSpeechRecognitionModule.stop();
    } catch {
      // ignore
    }
    // Flush any pending interim text into the final transcript so nothing is lost.
    const pending = interimRef.current.trim();
    if (pending) {
      transcriptRef.current = transcriptRef.current
        ? `${transcriptRef.current.trim()} ${pending}`
        : pending;
      interimRef.current = "";
      setTranscript(transcriptRef.current);
      setInterimTranscript("");
    }
    setRecognizing(false);
  }, []);

  const reset = useCallback(() => {
    transcriptRef.current = "";
    interimRef.current = "";
    setTranscript("");
    setInterimTranscript("");
    setError(null);
    setRecognizing(false);
  }, []);

  return {
    available,
    recognizing,
    transcript,
    interimTranscript,
    error,
    start,
    stop,
    reset,
  };
}
