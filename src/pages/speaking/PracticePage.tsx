import { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { speakingApi } from "../../api/speaking.api";
import { aiApi } from "../../api/ai.api";
import { getSessionPath } from "../../utils/route.constants";
import { getErrorMessage } from "../../utils/error";
import { SUGGESTED_TOPICS } from "../../utils/constants";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import type { Topic } from "../../types/ai.types";

export default function PracticePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"topic" | "recording" | "processing" | "done">("topic");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [aiTopics, setAiTopics] = useState<Topic[]>([]);
  const [transcript, setTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [sessionId, setSessionId] = useState("");
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Load AI-generated topics
  useEffect(() => {
    aiApi.generateTopics()
      .then((res) => {
        if (res.data.data) setAiTopics(res.data.data);
      })
      .catch((err) => {
        // Non-critical feature - show a brief toast but don't block the page
        console.warn("Failed to load AI topics:", getErrorMessage(err));
      });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    setError("");

    // Check for browser support
    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setError("Speech recognition is not supported in this browser. Please use Chrome.");
      return;
    }

    // Start speech recognition
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognitionRef.current = recognition;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript + " ";
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      setTranscript((prev) => prev + finalTranscript);
    };

    recognition.onerror = () => {
      setError("Speech recognition error. Please try again.");
      stopRecording();
    };

    try {
      recognition.start();
      setIsRecording(true);
      setStep("recording");

      // Start timer
      let seconds = 0;
      timerRef.current = setInterval(() => {
        seconds++;
        setDuration(seconds);
      }, 1000);
    } catch {
      setError("Failed to start recording. Please check microphone permissions.");
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setIsRecording(false);
  }, []);

  const handleSubmitSession = async () => {
    const topic = selectedTopic === "custom" ? customTopic : selectedTopic;
    if (!topic) {
      setError("Please select or enter a topic");
      return;
    }
    if (!transcript.trim()) {
      setError("Please speak something before submitting");
      return;
    }
    if (duration < 60) {
      setError("Please speak for at least 1 minute");
      return;
    }

    setStep("processing");
    setError("");

    try {
      // Create the session (convert seconds to minutes)
      const { data } = await speakingApi.createSession({
        topic,
        transcript: transcript.trim(),
        duration: Math.floor(duration / 60) || 1,
      });

      setSessionId(data.data.id);

      // Analyze with AI
      setIsAnalyzing(true);
      await aiApi.analyzeSession(data.data.id);
      setIsAnalyzing(false);

      setStep("done");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save session. Please try again."));
      setStep("recording");
    }
  };

  const resetPractice = () => {
    setStep("topic");
    setSelectedTopic("");
    setCustomTopic("");
    setTranscript("");
    setDuration(0);
    setSessionId("");
    setError("");
    setIsAnalyzing(false);
  };

  // Topic Selection Step
  if (step === "topic") {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Practice Speaking</h1>
          <p className="text-gray-500 mt-1">
            Choose a topic and start speaking. Your speech will be transcribed and analyzed.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Choose a Topic</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUGGESTED_TOPICS.map((topic) => (
              <button
                key={topic}
                onClick={() => {
                  setSelectedTopic(topic);
                  startRecording();
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  selectedTopic === topic
                    ? "border-primary-500 bg-primary-50 ring-1 ring-primary-500"
                    : "border-gray-200 hover:border-primary-300 hover:bg-gray-50"
                }`}
              >
                <p className="text-sm font-medium text-gray-900">{topic}</p>
              </button>
            ))}
          </div>

          {aiTopics.length > 0 && (
            <>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mt-6 mb-3">
                AI Recommended Topics
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {aiTopics.map((t, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSelectedTopic(t.topic);
                      startRecording();
                    }}
                    className="p-3 rounded-lg border border-gray-200 text-left hover:border-primary-300 hover:bg-gray-50 transition-all"
                  >
                    <p className="text-sm font-medium text-gray-900">{t.topic}</p>
                    <p className="text-xs text-gray-500 mt-1">{t.description}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="mt-6 pt-4 border-t border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Or type a custom topic
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="Enter your own topic..."
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <Button
                onClick={() => {
                  if (customTopic.trim()) {
                    setSelectedTopic("custom");
                    startRecording();
                  }
                }}
                disabled={!customTopic.trim()}
              >
                Start
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Processing Step
  if (step === "processing") {
    return (
      <div className="max-w-md mx-auto text-center py-16 animate-fade-in">
        <Loader size="lg" text={isAnalyzing ? "AI is analyzing your speech..." : "Saving your session..."} />
        <p className="text-sm text-gray-400 mt-4">
          {isAnalyzing
            ? "This will take a few seconds. Our AI is evaluating your grammar, vocabulary, and fluency."
            : "Please wait while we process your recording."}
        </p>
      </div>
    );
  }

  // Done Step - Show result
  if (step === "done") {
    return (
      <div className="max-w-md mx-auto text-center py-16 animate-fade-in">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Session Complete!</h2>
        <p className="text-gray-500 mb-8">
          Your session has been analyzed. View your detailed feedback now.
        </p>
        <div className="flex gap-3 justify-center">
          <Button variant="secondary" onClick={resetPractice}>
            Practice Again
          </Button>           <Button onClick={() => navigate(getSessionPath(sessionId))}>
            View Feedback
          </Button>
        </div>
      </div>
    );
  }

  // Recording Step
  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recording</h1>
          <p className="text-gray-500 mt-1">
            Topic: <span className="font-medium">{selectedTopic === "custom" ? customTopic : selectedTopic}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isRecording && (
            <span className="flex items-center gap-2 text-red-500 text-sm font-medium">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Recording
            </span>
          )}
          <span className="text-lg font-mono font-bold text-gray-700">
            {Math.floor(duration / 60)
              .toString()
              .padStart(2, "0")}
            :{(duration % 60).toString().padStart(2, "0")}
          </span>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-center gap-4 mb-6">
          {!isRecording ? (
            <Button onClick={startRecording} size="lg" className="px-8">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              Start Recording
            </Button>
          ) : (
            <Button onClick={stopRecording} variant="danger" size="lg" className="px-8">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
              Stop Recording
            </Button>
          )}

          <Button
            variant="secondary"
            onClick={() => setStep("topic")}
            disabled={isRecording}
          >
            Change Topic
          </Button>
        </div>

        {/* Transcript Display */}
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Live Transcript
          </h3>
          <div className="bg-gray-50 rounded-lg p-4 min-h-[120px] max-h-[300px] overflow-y-auto">
            {transcript ? (
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{transcript}</p>
            ) : (
              <p className="text-sm text-gray-400 italic">
                {isRecording
                  ? "Speak now... Your words will appear here."
                  : "Click 'Start Recording' to begin speaking."}
              </p>
            )}
          </div>
        </div>

        {!isRecording && transcript && (
          <div className="mt-6 pt-4 border-t border-gray-200">
            <Button onClick={handleSubmitSession} size="lg" className="w-full">
              Submit & Get AI Analysis
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
