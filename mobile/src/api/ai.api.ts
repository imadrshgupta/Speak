import apiClient from "./client";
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

  chatWithTutor: (payload: { conversationId?: string; messages: TutorChatMessage[] }) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: TutorChatResponse;
    }>("/ai/tutor/chat", payload),

  listConversations: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: TutorConversation[];
    }>("/ai/tutor/conversations"),

  getConversation: (conversationId: string) =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: TutorConversationDetail;
    }>(`/ai/tutor/conversations/${conversationId}`),

  deleteConversation: (conversationId: string) =>
    apiClient.delete<{
      success: boolean;
      message: string;
      data: null;
    }>(`/ai/tutor/conversations/${conversationId}`),
};
