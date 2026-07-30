import apiClient from "./client";
import type {
  SpeakingSession,
  CreateSessionPayload,
} from "../types/speaking.types";
import {
  SPEAKING_SESSIONS,
  SPEAKING_SESSION_BY_ID,
} from "./api";

export const speakingApi = {
  createSession: (payload: CreateSessionPayload) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: SpeakingSession;
    }>(SPEAKING_SESSIONS, payload),

  getHistory: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: SpeakingSession[];
    }>(SPEAKING_SESSIONS),

  getSessionById: (id: string) =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: SpeakingSession;
    }>(SPEAKING_SESSION_BY_ID(id)),

  deleteSession: (id: string) =>
    apiClient.delete<{ success: boolean; message: string; data: unknown }>(
      SPEAKING_SESSION_BY_ID(id)
    ),
};
