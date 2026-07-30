import axios from "axios";
import toast from "react-hot-toast";
import { API_BASE_URL } from "../utils/constants";
import { AUTH_REFRESH_TOKEN } from "./api";
import { LOGIN } from "../utils/route.constants";
import { getErrorMessage } from "../utils/error";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Token refresh mutex to prevent multiple simultaneous refresh calls
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function onRefreshed(token: string) {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(callback: (token: string) => void) {
  refreshSubscribers.push(callback);
}

// Request interceptor to attach access token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh + show error toasts
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only handle 401 errors and don't retry refresh-token endpoint itself
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/refresh-token")
    ) {
      // Show toast for non-401 errors so the user always sees server messages
      if (error.response?.status && error.response.status !== 401) {
        const message = getErrorMessage(error);
        toast.error(message, {
          duration: 4000,
          style: {
            borderRadius: "12px",
            background: "#FEF2F2",
            color: "#991B1B",
            border: "1px solid #FECACA",
            fontSize: "14px",
          },
        });
      }
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Queue this request until the token is refreshed
      return new Promise((resolve) => {
        addRefreshSubscriber((token: string) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          resolve(apiClient(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = localStorage.getItem("refreshToken");
      if (!refreshToken) {
        throw new Error("No refresh token");
      }

      const { data } = await axios.post(AUTH_REFRESH_TOKEN, {
        refreshToken,
      });

      const newToken = data.data.accessToken;
      localStorage.setItem("accessToken", newToken);

      // Process queued requests
      onRefreshed(newToken);

      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(originalRequest);
    } catch {
      // Refresh failed - logout
      onRefreshed("");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      window.location.href = LOGIN;
      return Promise.reject(error);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
