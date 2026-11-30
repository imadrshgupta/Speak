import { Router } from "express";
import AIController from "../controllers/ai.controller";
import { authenticate } from "../middleware/auth.middleware";
import { aiRateLimiter } from "../middleware/aiRateLimit.middleware";

const router = Router();

// Everything under /ai requires authentication.
router.use(authenticate);

// Gemini-backed endpoints share the free-tier quota (15 RPM / 1,500 RPD),
// so they are rate-limited globally and per-user.
router.post(
  "/analyze/:id",
  aiRateLimiter,
  AIController.analyzeSpeakingSession
);
router.get("/feedback/:id", AIController.getFeedbackReport);
router.get("/topics", aiRateLimiter, AIController.generateTopics);
router.get(
  "/suggestions",
  aiRateLimiter,
  AIController.getPersonalizedSuggestions
);

// AI English Tutor (chat + history). Chat calls are rate-limited;
// conversation CRUD is cheap and stays unlimited.
router.post("/tutor/chat", aiRateLimiter, AIController.chatWithTutor);
router.post(
  "/tutor/chat/stream",
  aiRateLimiter,
  AIController.streamTutorChat
);
router.get("/tutor/conversations", AIController.listConversations);
router.post("/tutor/conversations", AIController.createConversation);
router.get("/tutor/conversations/:id", AIController.getConversation);
router.delete("/tutor/conversations/:id", AIController.deleteConversation);

export default router;
