import { NextFunction, Request, Response } from "express";
import AIService from "../services/ai.service";
import { successResponse } from "../responses/apiResponse";
import { HTTP_STATUS } from "../constants/httpStatus";
import AppError from "../utils/AppError";
import User from "../models/user.model";

class AIController {
  async analyzeSpeakingSession(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const sessionId = req.params.id as string;
      const userId = req.user!.id;

      const feedback = await AIService.analyzeSpeakingSession(
        sessionId,
        userId
      );

      return successResponse(
        res,
        "AI feedback generated successfully",
        feedback,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }

  async getFeedbackReport(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const sessionId = req.params.id as string;
      const userId = req.user!.id;

      const report = await AIService.getFeedbackReport(sessionId, userId);

      return successResponse(
        res,
        "AI feedback fetched successfully",
        report,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }

  async generateTopics(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.user!.id;
      const user = await User.findByPk(userId);

      if (!user) {
        throw new AppError("User not found", HTTP_STATUS.NOT_FOUND);
      }

      const topics = await AIService.generateTopics(
        user.getDataValue("level"),
        5
      );

      return successResponse(
        res,
        "Topics generated successfully",
        topics,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }

  async getPersonalizedSuggestions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.user!.id;
      const suggestions = await AIService.getPersonalizedSuggestions(userId);

      return successResponse(
        res,
        "Suggestions generated successfully",
        suggestions,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new AIController();
