import OpenAI from "openai";
import SpeakingSession from "../models/speakingSesssion.model";
import AIFeedback from "../models/aiFeedback";
import AppError from "../utils/AppError";
import { HTTP_STATUS } from "../constants/httpStatus";

class AIService {
  private openai: OpenAI | null = null;

  private getOpenAI(): OpenAI {
    if (!this.openai) {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new AppError(
          "OPENAI_API_KEY is not configured",
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
      }
      this.openai = new OpenAI({ apiKey });
    }
    return this.openai;
  }

  /**
   * Analyze a speaking session using OpenAI.
   * Returns structured feedback on grammar, vocabulary, fluency, and confidence.
   */
  async analyzeSpeakingSession(sessionId: string, userId: string) {
    // Step 1: Find the speaking session
    const session = await SpeakingSession.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError("Speaking session not found", HTTP_STATUS.NOT_FOUND);
    }

    // Step 2: Check ownership
    if (session.getDataValue("user_id") !== userId) {
      throw new AppError(
        "Unauthorized access to this session",
        HTTP_STATUS.FORBIDDEN
      );
    }

    // Step 3: Check transcript exists
    const transcript: string = session.getDataValue("transcript");
    if (!transcript || transcript.trim().length === 0) {
      throw new AppError(
        "Session has no transcript to analyze",
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Step 4: Check existing feedback
    const existingFeedback = await AIFeedback.findOne({
      where: { session_id: sessionId },
    });

    if (existingFeedback) {
      return existingFeedback;
    }

    // Step 5: Call OpenAI for analysis
    const prompt = this.buildAnalysisPrompt(transcript, session.getDataValue("topic"));

    const completion = await this.getOpenAI().chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are an expert English speaking coach. Analyze the provided transcript and return a JSON object with scores (0-100) and feedback for: grammar_score, grammar_feedback, vocabulary_score, vocabulary_feedback, fluency_score, fluency_feedback, confidence_score, confidence_feedback, overall_feedback, suggestions. Return ONLY valid JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new AppError(
        "Failed to get AI response",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    // Parse the JSON response
    let feedbackData: any;
    try {
      const cleanedResponse = responseText
        .replace(/```json\s*/g, "")
        .replace(/```\s*/g, "")
        .trim();
      feedbackData = JSON.parse(cleanedResponse);
    } catch {
      throw new AppError(
        "Failed to parse AI feedback response",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    // Step 6: Save feedback to database
    const feedback = await AIFeedback.create({
      session_id: sessionId,
      grammar_score: feedbackData.grammar_score,
      vocabulary_score: feedbackData.vocabulary_score,
      fluency_score: feedbackData.fluency_score,
      confidence_score: feedbackData.confidence_score,
      grammar_feedback: feedbackData.grammar_feedback,
      vocabulary_feedback: feedbackData.vocabulary_feedback,
      fluency_feedback: feedbackData.fluency_feedback,
      confidence_feedback: feedbackData.confidence_feedback,
      overall_feedback: feedbackData.overall_feedback,
      suggestions: feedbackData.suggestions,
    });

    // Update session status to COMPLETED
    await session.update({ status: "COMPLETED" });

    return feedback;
  }

  /**
   * Get previously generated AI report for a session.
   */
  async getFeedbackReport(sessionId: string, userId: string) {
    const session = await SpeakingSession.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError("Speaking session not found", HTTP_STATUS.NOT_FOUND);
    }

    if (session.getDataValue("user_id") !== userId) {
      throw new AppError(
        "Unauthorized access to this session",
        HTTP_STATUS.FORBIDDEN
      );
    }

    const feedback = await AIFeedback.findOne({
      where: { session_id: sessionId },
    });

    if (!feedback) {
      throw new AppError(
        "Feedback not found for this session. Please analyze the session first.",
        HTTP_STATUS.NOT_FOUND
      );
    }

    return {
      session,
      feedback,
    };
  }

  /**
   * Generate practice topics based on user level and interests.
   */
  async generateTopics(
    level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
    count: number = 5
  ) {
    const completion = await this.getOpenAI().chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        {
          role: "system",
          content: `You are an English learning coach. Generate ${count} speaking practice topics for a ${level} level student. Return a JSON array of objects with "topic" and "description" fields. Make topics engaging and appropriate for the level.`,
        },
      ],
      temperature: 0.8,
      max_tokens: 1000,
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new AppError(
        "Failed to generate topics",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    try {
      const cleaned = responseText
        .replace(/```json\s*/g, "")
        .replace(/```\s*/g, "")
        .trim();
      return JSON.parse(cleaned);
    } catch {
      throw new AppError(
        "Failed to parse AI topic response",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get personalized improvement suggestions based on all past feedback.
   */
  async getPersonalizedSuggestions(userId: string) {
    const feedbacks = await AIFeedback.findAll({
      include: [
        {
          model: SpeakingSession,
          as: "speakingSession",
          where: { user_id: userId },
          required: true,
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: 10,
    });

    if (feedbacks.length === 0) {
      return {
        suggestions:
          "Complete at least one speaking session to get personalized suggestions.",
        weakAreas: [],
        strengths: [],
      };
    }

    const completion = await this.getOpenAI().chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are an English learning coach. Based on the user's past feedback history, provide personalized improvement suggestions. Return JSON with: suggestions (string), weakAreas (array of strings), strengths (array of strings).",
        },
        {
          role: "user",
          content: JSON.stringify(feedbacks.map((f) => f.toJSON())),
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      return {
        suggestions: "Continue practicing regularly to improve your skills.",
        weakAreas: [],
        strengths: [],
      };
    }

    try {
      const cleaned = responseText
        .replace(/```json\s*/g, "")
        .replace(/```\s*/g, "")
        .trim();
      return JSON.parse(cleaned);
    } catch {
      return {
        suggestions: "Keep practicing! Review each session's feedback.",
        weakAreas: [],
        strengths: [],
      };
    }
  }

  /**
   * Build the prompt for analyzing a transcript.
   */
  private buildAnalysisPrompt(transcript: string, topic: string): string {
    return `
Topic: ${topic}
Transcript:
${transcript}

Analyze this English speaking transcript and provide feedback in the following JSON format:
{
  "grammar_score": <0-100>,
  "grammar_feedback": "<detailed grammar feedback>",
  "vocabulary_score": <0-100>,
  "vocabulary_feedback": "<detailed vocabulary feedback>",
  "fluency_score": <0-100>,
  "fluency_feedback": "<detailed fluency feedback>",
  "confidence_score": <0-100>,
  "confidence_feedback": "<detailed confidence feedback>",
  "overall_feedback": "<overall assessment>",
  "suggestions": "<specific improvement suggestions>"
}
`;
  }
}

export default new AIService();
