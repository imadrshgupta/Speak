/**
 * Extracts a human-readable error message from an API error response.
 *
 * Handles:
 * - Axios errors with `err.response?.data?.message`
 * - Axios network errors (no response)
 * - Generic JavaScript Errors
 * - Unknown error types
 */
export function getErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (typeof err === "object" && err !== null) {
    const axiosErr = err as Record<string, any>;

    // Axios HTTP error with response from backend
    if (axiosErr.response?.data?.message) {
      return axiosErr.response.data.message;
    }

    // Axios network error (no response received)
    if (axiosErr.code === "ERR_NETWORK" || axiosErr.message === "Network Error") {
      return "Network error. Please check your connection and try again.";
    }

    // Standard Error object
    if (axiosErr instanceof Error) {
      return axiosErr.message;
    }
  }

  // String error
  if (typeof err === "string") {
    return err;
  }

  return fallback;
}
