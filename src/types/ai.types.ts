export interface AIFeedback {
  id: string;
  session_id: string;
  grammar_score: number;
  vocabulary_score: number;
  fluency_score: number;
  confidence_score: number;
  grammar_feedback: string;
  vocabulary_feedback: string;
  fluency_feedback: string;
  confidence_feedback: string;
  overall_feedback: string;
  suggestions: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackReport {
  session: import("./speaking.types").SpeakingSession;
  feedback: AIFeedback;
}

export interface Topic {
  topic: string;
  description: string;
}

export interface PersonalizedSuggestions {
  suggestions: string;
  weakAreas: string[];
  strengths: string[];
}

export type TutorMessageRole = "user" | "assistant";

export interface TutorChatMessage {
  role: TutorMessageRole;
  content: string;
}

export interface TutorChatResponse {
  reply: string;
  conversationId: string;
}

export interface TutorConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: string;
}

export interface TutorMessageRecord {
  id: string;
  conversation_id: string;
  role: TutorMessageRole;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface TutorConversationDetail {
  conversation: {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
  };
  messages: TutorMessageRecord[];
}

/** A chat message in the UI; `streaming` marks an assistant reply in progress. */
export interface TutorUiMessage {
  role: TutorMessageRole;
  content: string;
  streaming?: boolean;
}
