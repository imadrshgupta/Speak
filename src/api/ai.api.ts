import apiClient from "./client";
import type {
  AIFeedback,
  FeedbackReport,
  Topic,
  PersonalizedSuggestions,
} from "../types/ai.types";
import {
  AI_ANALYZE_SESSION,
  AI_FEEDBACK,
  AI_TOPICS,
  AI_SUGGESTIONS,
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
};
