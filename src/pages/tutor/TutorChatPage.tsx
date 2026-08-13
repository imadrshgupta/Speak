import { useCallback, useEffect, useRef, useState } from "react";
import { aiApi, streamTutorChat } from "../../api/ai.api";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";
import type {
  TutorConversation,
  TutorUiMessage,
} from "../../types/ai.types";

const GREETING =
  "Hi! 👋 I'm your AI English tutor. Write me anything in English and I'll correct your mistakes, explain them simply, and keep the conversation going.";

const SUGGESTED_PROMPTS = [
  "I goes to school yesterday night. Is that correct?",
  "Let's talk about my daily routine.",
  "How do I introduce myself in a job interview?",
  "Teach me 3 new words about food.",
];

/** Renders **bold** markdown segments as <strong>. */
function renderRichText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export default function TutorChatPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<TutorConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorUiMessage[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  // Incremented whenever the conversation is reset/switched so stale stream
  // callbacks (done/error from a previous request) are ignored.
  const requestGenRef = useRef(0);

  const refreshConversations = useCallback(async () => {
    try {
      const { data } = await aiApi.listConversations();
      setConversations(data.data);
    } catch {
      // Non-critical — the chat still works without the history list.
    }
  }, []);

  // Abort any in-flight stream on unmount.
  useEffect(() => {
    return () => {
      abortRef.current?.();
      try {
        recognitionRef.current?.stop();
      } catch {
        /* ignore */
      }
    };
  }, []);

  // Auto-scroll to the latest message.
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isSending]);

  const selectConversationById = useCallback(
    async (conversationId: string) => {
      abortRef.current?.();
      requestGenRef.current++;
      setIsSending(false);
      try {
        const { data } = await aiApi.getConversation(conversationId);
        setActiveConversationId(conversationId);
        const history = data.data.messages.map<TutorUiMessage>((m) => ({
          role: m.role,
          content: m.content,
        }));
        setMessages(
          history.length > 0 ? history : [{ role: "assistant", content: GREETING }]
        );
        setError("");
      } catch (err) {
        setError(getErrorMessage(err, "Could not load this conversation."));
      }
    },
    []
  );

  // Load the conversation list and resume the most recent one.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await aiApi.listConversations();
        if (cancelled) return;
        setConversations(data.data);
        if (data.data.length > 0) {
          await selectConversationById(data.data[0].id);
        }
      } catch {
        // Non-critical — the chat still works without the history list.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectConversationById]);

  const newChat = useCallback(() => {
    abortRef.current?.();
    requestGenRef.current++;
    setActiveConversationId(null);
    setMessages([{ role: "assistant", content: GREETING }]);
    setInput("");
    setError("");
    setIsSending(false);
  }, []);

  const handleDeleteConversation = async (conversationId: string) => {
    const conversation = conversations.find((c) => c.id === conversationId);
    if (!conversation) return;
    if (!window.confirm(`Delete "${conversation.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      await aiApi.deleteConversation(conversationId);
      if (activeConversationId === conversationId) {
        newChat();
      }
      refreshConversations();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the conversation."));
    }
  };

  const handleSend = useCallback(
    async (text?: string) => {
      const content = (text ?? input).trim();
      if (!content || isSending) return;

      const payload = {
        conversationId: activeConversationId ?? undefined,
        messages: [{ role: "user" as const, content }],
      };
      const gen = ++requestGenRef.current;

      setMessages((prev) => [
        ...prev,
        { role: "user", content },
        { role: "assistant", content: "", streaming: true },
      ]);
      setInput("");
      setError("");
      setIsSending(true);

      abortRef.current = streamTutorChat(
        payload,
        (delta) => {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last?.role === "assistant" && last.streaming) {
              next[next.length - 1] = { ...last, content: last.content + delta };
            }
            return next;
          });
        },
        (info) => {
          if (requestGenRef.current !== gen) return; // stale request
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last?.role === "assistant" && last.streaming) {
              next[next.length - 1] = {
                role: "assistant",
                content: info.reply || last.content,
              };
            }
            return next;
          });
          if (info.conversationId) {
            setActiveConversationId(info.conversationId);
          }
          setIsSending(false);
          refreshConversations();
        },
        (message) => {
          if (requestGenRef.current !== gen) return; // stale request
          setMessages((prev) => prev.slice(0, -1)); // remove the empty placeholder
          setError(message);
          setIsSending(false);
        }
      );
    },
    [activeConversationId, input, isSending, refreshConversations]
  );

  // ─── Voice input (Web Speech API) ──────────────────────────────────────────
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        /* ignore */
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setError("Speech recognition is not supported in this browser. Please use Chrome.");
      return;
    }
    if (isListening) {
      stopListening();
      return;
    }

    setError("");
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + " ";
        }
      }
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript).trim());
      }
    };
    recognition.onerror = () => {
      setError("Speech recognition error. Please try again.");
      stopListening();
    };
    // `onend` isn't in the TS DOM types yet, so assign via a cast.
    (recognition as unknown as { onend: (() => void) | null }).onend = () =>
      setIsListening(false);

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setError("Failed to start microphone. Please check permissions.");
    }
  }, [isListening, stopListening]);

  const hasConversation = messages.length > 1;

  return (
    <div className="flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Tutor</h1>
          <p className="text-gray-500 mt-1">
            Your personal English coach.
            {user?.level && (
              <span className="inline-flex items-center gap-1 text-xs font-medium bg-primary-50 text-primary-700 rounded-full px-2 py-0.5 ml-1 align-middle">
                {LEVEL_LABELS[user.level] ?? user.level} level
              </span>
            )}
          </p>
        </div>
        <button
          onClick={newChat}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-lg px-3 py-2 transition-colors"
          title="Start a new conversation"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New chat
        </button>
      </div>

      {/* Conversation chips */}
      {conversations.length > 0 && (
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          {conversations.map((conversation) => {
            const isActive = conversation.id === activeConversationId;
            return (
              <div
                key={conversation.id}
                className={`group flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                  isActive
                    ? "border-primary-500 bg-primary-50 text-primary-700 font-medium"
                    : "border-gray-200 bg-white text-gray-600 hover:border-primary-300 hover:bg-gray-50"
                }`}
              >
                <button
                  onClick={() => selectConversationById(conversation.id)}
                  className="max-w-[180px] truncate"
                  title={conversation.title}
                >
                  {conversation.title}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteConversation(conversation.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-500"
                  title="Delete conversation"
                  aria-label={`Delete ${conversation.title}`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Messages */}
      <div
        ref={scrollRef}
        className="overflow-y-auto py-6 space-y-4 h-[calc(100vh-340px)] min-h-[280px] scroll-smooth"
      >
        {messages.map((message, index) => {
          const isUser = message.role === "user";
          return (
            <div
              key={index}
              className={`flex items-end gap-3 ${isUser ? "justify-end" : "justify-start"} animate-slide-up`}
            >
              {!isUser && (
                <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white shadow-sm">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
              )}
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                  isUser
                    ? "bg-primary-600 text-white rounded-br-md"
                    : "bg-white border border-gray-200 text-gray-800 rounded-bl-md"
                }`}
              >
                {isUser ? (
                  message.content
                ) : message.streaming && !message.content ? (
                  <span className="flex items-center gap-1 py-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:240ms]" />
                  </span>
                ) : (
                  renderRichText(message.content)
                )}
                {message.streaming && message.content && (
                  <span className="inline-block w-1.5 h-4 ml-0.5 bg-primary-500 align-text-bottom animate-pulse rounded-sm" />
                )}
              </div>
              {isUser && (
                <div className="w-8 h-8 shrink-0 rounded-full bg-gray-200 flex items-center justify-center text-gray-600">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              )}
            </div>
          );
        })}

        {/* Suggested prompts when conversation is empty */}
        {!hasConversation && !isSending && (
          <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSend(prompt)}
                className="text-left p-4 rounded-xl border border-gray-200 bg-white hover:border-primary-400 hover:bg-primary-50 hover:shadow-sm transition-all text-sm text-gray-700"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex items-end gap-2 bg-white rounded-2xl border border-gray-300 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100 p-2 transition-all shadow-sm">
          {/* Mic */}
          <button
            onClick={startListening}
            disabled={isSending}
            className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
              isListening
                ? "bg-red-50 text-red-500"
                : "text-gray-400 hover:text-primary-600 hover:bg-primary-50"
            } ${isSending ? "opacity-40" : ""}`}
            aria-label={isListening ? "Stop listening" : "Speak instead of typing"}
            title={isListening ? "Stop listening" : "Voice input"}
          >
            {isListening ? (
              <svg className="w-5 h-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
          </button>

          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={1}
            placeholder={isListening ? "Listening... speak now" : "Write in English... (Enter to send)"}
            className="flex-1 resize-none bg-transparent outline-none text-sm text-gray-800 placeholder-gray-400 px-2 py-1.5 max-h-40"
            disabled={isSending}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isSending}
            className="shrink-0 w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Send message"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Your tutor checks grammar, spelling &amp; phrasing, then asks a question to keep the conversation going. Conversations are saved automatically.
        </p>
      </div>
    </div>
  );
}
