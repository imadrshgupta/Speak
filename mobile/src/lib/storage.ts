import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "./constants";
import type { AuthResponse, User } from "../types/auth.types";

export interface StoredAuth {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export async function getStoredAuth(): Promise<StoredAuth | null> {
  try {
    const [userRaw, accessToken, refreshToken] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.user),
      AsyncStorage.getItem(STORAGE_KEYS.accessToken),
      AsyncStorage.getItem(STORAGE_KEYS.refreshToken),
    ]);
    if (!userRaw || !accessToken || !refreshToken) return null;
    const user = JSON.parse(userRaw) as User;
    return { user, accessToken, refreshToken };
  } catch {
    return null;
  }
}

export async function persistAuth(data: AuthResponse): Promise<void> {
  await AsyncStorage.multiSet([
    [STORAGE_KEYS.accessToken, data.accessToken],
    [STORAGE_KEYS.refreshToken, data.refreshToken],
    [STORAGE_KEYS.user, JSON.stringify(data.user)],
  ]);
}

export async function persistUser(user: User): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
}

export async function getAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.accessToken);
}

export async function getRefreshToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.refreshToken);
}

export async function clearAuthStorage(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.accessToken,
    STORAGE_KEYS.refreshToken,
    STORAGE_KEYS.user,
  ]);
}
