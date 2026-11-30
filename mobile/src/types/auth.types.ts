export interface User {
  id: string;
  name: string;
  email: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  goal: string;
  avatar?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  goal: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface UpdateProfilePayload {
  name?: string;
  goal?: string;
  level?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

/** A file picked from the device (for profile photo uploads). */
export interface LocalImageFile {
  uri: string;
  name: string;
  type: string;
}
