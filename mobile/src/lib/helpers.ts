import { API_BASE_URL } from "./constants";

/** Format seconds into mm:ss display */
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/** Format a date string into readable format */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Score threshold helpers (web app parity) */
export function getScoreTier(score: number): "high" | "mid" | "low" | "very-low" {
  if (score >= 80) return "high";
  if (score >= 60) return "mid";
  if (score >= 40) return "low";
  return "very-low";
}

export function getLevelLabel(level: string): string {
  const labels: Record<string, string> = {
    BEGINNER: "Beginner",
    INTERMEDIATE: "Intermediate",
    ADVANCED: "Advanced",
  };
  return labels[level] || level;
}

/**
 * Resolve a relative media path (e.g. `/uploads/avatars/x.jpg`) served by the
 * backend into an absolute URL the device can fetch.
 */
export function resolveMediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
