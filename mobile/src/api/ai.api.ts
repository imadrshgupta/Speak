import apiClient from "./client";
import type {
  AIFeedback,
  FeedbackReport,
  Topic,
  PersonalizedSuggestions,
} from "../types/ai.types";

export const aiApi = {
  analyzeSession: (sessionId: string) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: AIFeedback;
    }>(`/ai/analyze/${sessionId}`),

  getFeedback: (sessionId: string) =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: FeedbackReport;
    }>(`/ai/feedback/${sessionId}`),

  generateTopics: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: Topic[];
    }>("/ai/topics"),

  getSuggestions: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: PersonalizedSuggestions;
    }>("/ai/suggestions"),
};
