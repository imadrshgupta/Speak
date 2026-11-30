/**
 * Route Path Constants
 *
 * All route paths are defined here as template literals
 * using the base_route variable. This central source of truth
 * is used by navigation, breadcrumbs, lazy loading routes,
 * redirects, and links throughout the app.
 *
 * Pattern:
 *   export const CONSTANT_NAME = `${base_route}/pathname`;
 */

// -----------------------------------------------------------------------------
// Base route prefix
// -----------------------------------------------------------------------------
const base_route = "";

// -----------------------------------------------------------------------------
// Public Routes
// -----------------------------------------------------------------------------
export const LOGIN = `${base_route}/login`;
export const REGISTER = `${base_route}/register`;
export const FORGOT_PASSWORD = `${base_route}/forgot-password`;
export const RESET_PASSWORD = `${base_route}/reset-password`;

// -----------------------------------------------------------------------------
// Protected Routes (require authentication)
// -----------------------------------------------------------------------------
export const DASHBOARD = `${base_route}/dashboard`;
export const PRACTICE = `${base_route}/practice`;
export const TUTOR = `${base_route}/tutor`;
export const HISTORY = `${base_route}/history`;
export const SESSION_DETAIL = `${base_route}/session/:id`;
export const PROFILE = `${base_route}/profile`;

// -----------------------------------------------------------------------------
// Root & Fallback
// -----------------------------------------------------------------------------
export const HOME = `${base_route}/`;

// -----------------------------------------------------------------------------
// Dynamic Path Helpers
// -----------------------------------------------------------------------------

/**
 * Generate a dynamic session detail path with a specific session ID.
 */
export function getSessionPath(sessionId: string): string {
  return `${base_route}/session/${sessionId}`;
}

/**
 * Generate a reset password path with a token query parameter.
 */
export function getResetPasswordPath(token: string): string {
  return `${RESET_PASSWORD}?token=${token}`;
}

// -----------------------------------------------------------------------------
// Human-readable labels (useful for breadcrumbs, nav, page titles)
// -----------------------------------------------------------------------------
export const ROUTE_LABELS: Record<string, string> = {
  [LOGIN]: "Login",
  [REGISTER]: "Register",
  [FORGOT_PASSWORD]: "Forgot Password",
  [RESET_PASSWORD]: "Reset Password",
  [DASHBOARD]: "Dashboard",
  [PRACTICE]: "Practice",
  [TUTOR]: "AI Tutor",
  [HISTORY]: "History",
  [SESSION_DETAIL]: "Session Details",
  [PROFILE]: "Profile",
  [HOME]: "Home",
};

// -----------------------------------------------------------------------------
// Breadcrumb trail definitions for nested routes
// -----------------------------------------------------------------------------
export const BREADCRUMBS: Record<string, { label: string; path: string }[]> = {
  [DASHBOARD]: [{ label: "Dashboard", path: DASHBOARD }],
  [PRACTICE]: [
    { label: "Dashboard", path: DASHBOARD },
    { label: "Practice", path: PRACTICE },
  ],
  [TUTOR]: [
    { label: "Dashboard", path: DASHBOARD },
    { label: "AI Tutor", path: TUTOR },
  ],
  [HISTORY]: [
    { label: "Dashboard", path: DASHBOARD },
    { label: "History", path: HISTORY },
  ],
  [SESSION_DETAIL]: [
    { label: "Dashboard", path: DASHBOARD },
    { label: "History", path: HISTORY },
    { label: "Session Details", path: "" },
  ],
  [PROFILE]: [
    { label: "Dashboard", path: DASHBOARD },
    { label: "Profile", path: PROFILE },
  ],
};
