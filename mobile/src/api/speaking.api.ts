import apiClient from "./client";
import type {
  SpeakingSession,
  CreateSessionPayload,
} from "../types/speaking.types";

export const speakingApi = {
  createSession: (payload: CreateSessionPayload) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: SpeakingSession;
    }>("/speaking", payload),

  getHistory: () =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: SpeakingSession[];
    }>("/speaking"),

  getSessionById: (id: string) =>
    apiClient.get<{
      success: boolean;
      message: string;
      data: SpeakingSession;
    }>(`/speaking/${id}`),

  deleteSession: (id: string) =>
    apiClient.delete<{ success: boolean; message: string; data: unknown }>(
      `/speaking/${id}`
    ),
};
