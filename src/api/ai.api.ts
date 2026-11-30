import apiClient from "./client";
import { API_BASE_URL } from "../utils/constants";
import type {
  AIFeedback,
  FeedbackReport,
  Topic,
  PersonalizedSuggestions,
  TutorChatMessage,
  TutorChatResponse,
  TutorConversation,
  TutorConversationDetail,
} from "../types/ai.types";
import {
  AI_ANALYZE_SESSION,
  AI_FEEDBACK,
  AI_TOPICS,
  AI_SUGGESTIONS,
  AI_TUTOR_CHAT,
  AI_TUTOR_CHAT_STREAM,
  AI_TUTOR_CONVERSATIONS,
  AI_TUTOR_CONVERSATION_BY_ID,
} from "./api";

export const aiApi = {
  analyzeSession: (sessionId: string) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: AIFeedback;
    }>(AI_ANALYZE_SESSION(sessionId)),

  getFeedback: (sessionId: string) =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: FeedbackReport;
    }>(AI_FEEDBACK(sessionId)),

  generateTopics: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: Topic[];
    }>(AI_TOPICS),

  getSuggestions: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: PersonalizedSuggestions;
    }>(AI_SUGGESTIONS),

  chatWithTutor: (payload: { conversationId?: string; messages: TutorChatMessage[] }) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: TutorChatResponse;
    }>(AI_TUTOR_CHAT, payload),

  // ─── Tutor conversation history ────────────────────────────────────────────

  listConversations: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: TutorConversation[];
    }>(AI_TUTOR_CONVERSATIONS),

  createConversation: () =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: TutorConversation;
    }>(AI_TUTOR_CONVERSATIONS),

  getConversation: (conversationId: string) =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: TutorConversationDetail;
    }>(AI_TUTOR_CONVERSATION_BY_ID(conversationId)),

  deleteConversation: (conversationId: string) =>
    apiClient.delete<{
      success: boolean;
      message: string;
      data: null;
    }>(AI_TUTOR_CONVERSATION_BY_ID(conversationId)),
};

/**
 * Stream a tutor reply over SSE (fetch-based — axios can't stream responses).
 * Calls `onDelta` for each token and `onDone` once the full reply has arrived.
 * Returns an abort function to cancel the request.
 */
export function streamTutorChat(
  payload: { conversationId?: string; messages: TutorChatMessage[] },
  onDelta: (delta: string) => void,
  onDone: (info: { reply: string; conversationId: string }) => void,
  onError: (message: string) => void
): () => void {
  const controller = new AbortController();
  const token = localStorage.getItem("accessToken");

  // Watchdog: never leave the UI stuck on a hanging stream.
  let timedOut = false;
  const watchdog = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 90000);

  (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}${AI_TUTOR_CHAT_STREAM}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        let message = "Failed to reach the tutor. Please try again.";
        try {
          const body = await response.json();
          message = body.message || message;
        } catch {
          /* ignore */
        }
        clearTimeout(watchdog);
        onError(message);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let conversationId = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const line = event.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const data = JSON.parse(line.slice(6));

          if (data.delta) onDelta(data.delta as string);
          if (data.conversationId) conversationId = data.conversationId as string;
          if (data.error) {
            clearTimeout(watchdog);
            onError(data.error as string);
            return;
          }
          if (data.done) {
            clearTimeout(watchdog);
            onDone({
              reply: (data.reply as string) ?? "",
              conversationId: (data.conversationId as string) ?? conversationId,
            });
            return;
          }
        }
      }

      // Stream ended without a done event.
      clearTimeout(watchdog);
      onError("The tutor's reply was interrupted. Please try again.");
    } catch (err) {
      clearTimeout(watchdog);
      if ((err as Error).name !== "AbortError") {
        onError((err as Error).message || "Stream interrupted.");
      } else if (timedOut) {
        onError("The tutor is taking too long. Please try again.");
      }
      // Otherwise: user-cancelled abort — ignore silently.
    }
  })();

  return () => {
    clearTimeout(watchdog);
    controller.abort();
  };
}
