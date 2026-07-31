import apiClient from "./client";
import type {
  RegisterPayload,
  LoginPayload,
  AuthResponse,
  UpdateProfilePayload,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  User,
} from "../types/auth.types";
import {
  AUTH_REGISTER,
  AUTH_LOGIN,
  AUTH_GOOGLE,
  AUTH_PROFILE,
  AUTH_PROFILE_PHOTO,
  AUTH_CHANGE_PASSWORD,
  AUTH_REFRESH_TOKEN,
  AUTH_LOGOUT,
  AUTH_FORGOT_PASSWORD,
  AUTH_RESET_PASSWORD,
} from "./api";

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<{ success: boolean; message: string; data: AuthResponse }>(
      AUTH_REGISTER,
      payload
    ),

  login: (payload: LoginPayload) =>
    apiClient.post<{ success: boolean; message: string; data: AuthResponse }>(
      AUTH_LOGIN,
      payload
    ),

  googleLogin: (credential: string) =>
    apiClient.post<{ success: boolean; message: string; data: AuthResponse }>(
      AUTH_GOOGLE,
      { credential }
    ),

  getProfile: () =>
    apiClient.get<{ success: boolean; message: string; data: User }>(
      AUTH_PROFILE
    ),

  updateProfile: (payload: UpdateProfilePayload) =>
    apiClient.put<{ success: boolean; message: string; data: User }>(
      AUTH_PROFILE,
      payload
    ),

  updateProfilePhoto: (file: File) => {
    const formData = new FormData();
    formData.append("avatar", file);
    // Don't set Content-Type manually — letting axios/browser set it ensures
    // the multipart boundary is appended correctly for multer to parse.
    return apiClient.put<{ success: boolean; message: string; data: User }>(
      AUTH_PROFILE_PHOTO,
      formData,
      { headers: { "Content-Type": undefined } }
    );
  },

  changePassword: (payload: ChangePasswordPayload) =>
    apiClient.put<{ success: boolean; message: string; data: unknown }>(
      AUTH_CHANGE_PASSWORD,
      payload
    ),

  refreshToken: (refreshToken: string) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: { accessToken: string };
    }>(AUTH_REFRESH_TOKEN, { refreshToken }),

  logout: (refreshToken: string) =>
    apiClient.post<{ success: boolean; message: string; data: unknown }>(
      AUTH_LOGOUT,
      { refreshToken }
    ),

  forgotPassword: (payload: ForgotPasswordPayload) =>
    apiClient.post<{
      success: boolean;
      message: string;
      data: { resetToken: string };
    }>(AUTH_FORGOT_PASSWORD, payload),

  resetPassword: (payload: ResetPasswordPayload) =>
    apiClient.post<{ success: boolean; message: string; data: unknown }>(
      AUTH_RESET_PASSWORD,
      payload
    ),
};
