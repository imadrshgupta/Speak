import apiClient from "./client";
import { API_V1_URL } from "../lib/constants";
import { getAccessToken } from "../lib/storage";
import type {
  RegisterPayload,
  LoginPayload,
  AuthResponse,
  UpdateProfilePayload,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  User,
  LocalImageFile,
} from "../types/auth.types";

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<{ success: boolean; message: string; data: AuthResponse }>(
      "/auth/register",
      payload
    ),

  login: (payload: LoginPayload) =>
    apiClient.post<{ success: boolean; message: string; data: AuthResponse }>(
      "/auth/login",
      payload
    ),

  googleLogin: (credential: string) =>
    apiClient.post<{ success: boolean; message: string; data: AuthResponse }>(
      "/auth/google",
      { credential }
    ),

  getProfile: () =>
    apiClient.get<{ success: boolean; message: string; data: User }>(
      "/auth/profile"
    ),

  updateProfile: (payload: UpdateProfilePayload) =>
    apiClient.put<{ success: boolean; message: string; data: User }>(
      "/auth/profile",
      payload
    ),

  /**
   * Upload a profile photo from the device.
   * Uses fetch + FormData (RN's FormData doesn't play well with axios's JSON
   * defaults) and sends the access token manually.
   */
  updateProfilePhoto: async (file: LocalImageFile) => {
    const token = await getAccessToken();
    const formData = new FormData();
    formData.append("avatar", {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);

    const response = await fetch(`${API_V1_URL}/auth/profile/photo`, {
      method: "PUT",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });

    const json = (await response.json()) as {
      success: boolean;
      message: string;
      data: User;
    };

    if (!response.ok || !json.success) {
      const err: any = new Error(json.message || "Upload failed");
      err.response = { data: json, status: response.status };
      throw err;
    }
    return { data: json };
  },

  changePassword: (payload: ChangePasswordPayload) =>
    apiClient.put<{ success: boolean; message: string; data: unknown }>(
      "/auth/change-password",
      payload
    ),

  refreshToken: (refreshToken: string) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: { accessToken: string };
    }>("/auth/refresh-token", { refreshToken }),

  logout: (refreshToken: string) =>
    apiClient.post<{ success: boolean; message: string; data: unknown }>(
      "/auth/logout",
      { refreshToken }
    ),

  forgotPassword: (payload: ForgotPasswordPayload) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: { resetToken: string };
    }>("/auth/forgot-password", payload),

  resetPassword: (payload: ResetPasswordPayload) =>
    apiClient.post<{ success: boolean; message: string; data: unknown }>(
      "/auth/reset-password",
      payload
    ),
};
