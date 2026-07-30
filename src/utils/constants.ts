export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const LEVELS = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
] as const;

export const COMMON_GOALS = [
  "Daily Conversations",
  "Business English",
  "Exam Preparation",
  "Travel",
  "Academic English",
  "General Fluency",
] as const;

export const SUGGESTED_TOPICS = [
  "Describe your favorite place",
  "Talk about a memorable trip",
  "Discuss your career goals",
  "Explain a hobby you enjoy",
  "Describe your daily routine",
  "Talk about a book or movie",
  "Discuss technology in daily life",
  "Describe your ideal weekend",
  "Talk about healthy habits",
  "Explain a skill you want to learn",
];
