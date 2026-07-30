import { Router } from "express";
import AIController from "../controllers/ai.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.post("/analyze/:id", authenticate, AIController.analyzeSpeakingSession);
router.get("/feedback/:id", authenticate, AIController.getFeedbackReport);
router.get("/topics", authenticate, AIController.generateTopics);
router.get("/suggestions", authenticate, AIController.getPersonalizedSuggestions);

export default router;
