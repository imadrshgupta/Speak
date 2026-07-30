export interface SpeakingSession {
  id: string;
  user_id: string;
  topic: string;
  transcript: string;
  duration: number;
  status: "PROCESSING" | "COMPLETED" | "FAILED";
  createdAt: string;
  updatedAt: string;
}

export interface CreateSessionPayload {
  topic: string;
  transcript: string;
  duration: number;
}
