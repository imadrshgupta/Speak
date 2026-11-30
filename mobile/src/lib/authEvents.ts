/**
 * Minimal event bridge between the axios client (non-React module) and the
 * AuthContext. When the refresh-token flow fails, the client emits
 * `auth-expired` so the context clears the in-memory user and the app
 * redirects to the login screen.
 */
type Handler = () => void;

let handler: Handler | null = null;

export function setAuthExpiredHandler(fn: Handler | null): void {
  handler = fn;
}

export function emitAuthExpired(): void {
  handler?.();
}
