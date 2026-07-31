import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type {
  User,
  AuthResponse,
  RegisterPayload,
  LoginPayload,
  UpdateProfilePayload,
  LocalImageFile,
} from "../types/auth.types";
import { authApi } from "../api/auth.api";
import {
  getStoredAuth,
  persistAuth,
  persistUser,
  clearAuthStorage,
} from "../lib/storage";
import {
  setAuthExpiredHandler,
} from "../lib/authEvents";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  googleLogin: (credential: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
  updateProfilePhoto: (file: LocalImageFile) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for stored auth on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      const stored = await getStoredAuth();
      if (mounted) {
        if (stored) {
          setUser(stored.user);
        }
        setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // When the API client can't refresh an expired access token, clear the
  // in-memory session so the tabs guard redirects to the login screen.
  useEffect(() => {
    setAuthExpiredHandler(() => {
      setUser(null);
    });
    return () => setAuthExpiredHandler(null);
  }, []);

  const persistAuthData = useCallback(async (authData: AuthResponse) => {
    await persistAuth(authData);
    setUser(authData.user);
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const { data } = await authApi.login(payload);
      await persistAuthData(data.data);
    },
    [persistAuthData]
  );

  const googleLogin = useCallback(
    async (credential: string) => {
      const { data } = await authApi.googleLogin(credential);
      await persistAuthData(data.data);
    },
    [persistAuthData]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const { data } = await authApi.register(payload);
      await persistAuthData(data.data);
    },
    [persistAuthData]
  );

  const logout = useCallback(async () => {
    try {
      const stored = await getStoredAuth();
      if (stored?.refreshToken) {
        await authApi.logout(stored.refreshToken);
      }
    } catch {
      // Silently fail - we're logging out anyway
    } finally {
      await clearAuthStorage();
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const { data } = await authApi.updateProfile(payload);
    const updatedUser = data.data;
    await persistUser(updatedUser);
    setUser(updatedUser);
  }, []);

  const updateProfilePhoto = useCallback(async (file: LocalImageFile) => {
    const { data } = await authApi.updateProfilePhoto(file);
    const updatedUser = data.data;
    await persistUser(updatedUser);
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        googleLogin,
        register,
        logout,
        updateProfile,
        updateProfilePhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
