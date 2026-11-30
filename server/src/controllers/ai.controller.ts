import { NextFunction, Request, Response } from "express";
import AIService from "../services/ai.service";
import { successResponse } from "../responses/apiResponse";
import { HTTP_STATUS } from "../constants/httpStatus";
import AppError from "../utils/AppError";
import User from "../models/user.model";
import { chatSchema, conversationIdSchema } from "../validations/ai.validation";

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

  async chatWithTutor(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { error, value } = chatSchema.validate(req.body);
      if (error) {
        throw new AppError(error.details[0].message, HTTP_STATUS.BAD_REQUEST);
      }

      const userId = req.user!.id;
      const user = await User.findByPk(userId);
      const level = user ? (user.getDataValue("level") as string) : undefined;

      const result = await AIService.chatWithTutor(
        userId,
        { conversationId: value.conversationId, messages: value.messages },
        { level }
      );

      return successResponse(
        res,
        "Tutor reply generated successfully",
        result,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }

  async streamTutorChat(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    // Hoisted so the catch block can send an SSE error event too.
    const send = (data: object) => {
      if (res.writableEnded) return;
      try {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      } catch {
        // Client likely disconnected — stop writing.
        res.end();
      }
    };

    try {
      const { error, value } = chatSchema.validate(req.body);
      if (error) {
        throw new AppError(error.details[0].message, HTTP_STATUS.BAD_REQUEST);
      }

      const userId = req.user!.id;
      const user = await User.findByPk(userId);
      const level = user ? (user.getDataValue("level") as string) : undefined;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      const result = await AIService.streamTutorChat(
        userId,
        { conversationId: value.conversationId, messages: value.messages },
        { level },
        (delta) => send({ delta })
      );

      send({
        done: true,
        reply: result.reply,
        conversationId: result.conversationId,
      });
      res.end();
    } catch (error) {
      if (res.headersSent) {
        if (!res.writableEnded) {
          send({ error: (error as Error).message });
          res.end();
        }
      } else {
        next(error);
      }
    }
  }

  async listConversations(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const conversations = await AIService.listConversations(req.user!.id);
      return successResponse(
        res,
        "Conversations fetched successfully",
        conversations,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }

  async createConversation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const conversation = await AIService.createConversation(req.user!.id);
      return successResponse(
        res,
        "Conversation created successfully",
        conversation,
        HTTP_STATUS.CREATED
      );
    } catch (error) {
      next(error);
    }
  }

  async getConversation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { error, value } = conversationIdSchema.validate(req.params);
      if (error) {
        throw new AppError(error.details[0].message, HTTP_STATUS.BAD_REQUEST);
      }

      const data = await AIService.getConversation(req.user!.id, value.id);
      return successResponse(
        res,
        "Conversation fetched successfully",
        data,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }

  async deleteConversation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { error, value } = conversationIdSchema.validate(req.params);
      if (error) {
        throw new AppError(error.details[0].message, HTTP_STATUS.BAD_REQUEST);
      }

      await AIService.deleteConversation(req.user!.id, value.id);
      return successResponse(
        res,
        "Conversation deleted successfully",
        null,
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new AIController();
