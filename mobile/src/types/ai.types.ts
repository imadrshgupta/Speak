import type { SpeakingSession } from "./speaking.types";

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
  session: SpeakingSession;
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
