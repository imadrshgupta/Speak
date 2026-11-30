import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_V1_URL, STORAGE_KEYS } from "../lib/constants";
import {
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
} from "../lib/storage";
import { emitAuthExpired } from "../lib/authEvents";

// eslint-disable-next-line import/no-named-as-default-member -- axios is a CJS module; its default export is used deliberately throughout this file
const apiClient = axios.create({
  baseURL: API_V1_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Token refresh mutex to prevent multiple simultaneous refresh calls
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function onRefreshed(token: string) {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(callback: (token: string) => void) {
  refreshSubscribers.push(callback);
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Request interceptor to attach access token
apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    if (!originalRequest) return Promise.reject(error);

    // Only handle 401 errors and don't retry refresh-token endpoint itself
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/refresh-token")
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Queue this request until the token is refreshed
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(error), 15000);
        addRefreshSubscriber((token: string) => {
          clearTimeout(timeout);
          if (!token) {
            // Refresh failed — don't retry with an empty token
            reject(error);
            return;
          }
          originalRequest.headers.Authorization = `Bearer ${token}`;
          resolve(apiClient(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        throw new Error("No refresh token");
      }

      // Use a raw axios call so the interceptor doesn't loop on this request
      const { data } = await axios.post(`${API_V1_URL}/auth/refresh-token`, {
        refreshToken,
      });

      const newToken = data.data.accessToken;
      await AsyncStorage.setItem(STORAGE_KEYS.accessToken, newToken);

      onRefreshed(newToken);

      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(originalRequest);
    } catch {
      // Refresh failed - logout
      onRefreshed("");
      await clearAuthStorage();
      emitAuthExpired();
      return Promise.reject(error);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
