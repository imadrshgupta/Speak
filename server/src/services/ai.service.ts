import OpenAI from "openai";
import { Op } from "sequelize";
import SpeakingSession from "../models/speakingSesssion.model";
import AIFeedback from "../models/aiFeedback";
import TutorConversation from "../models/tutorConversation.model";
import TutorMessage from "../models/tutorMessage.model";
import AppError from "../utils/AppError";
import { HTTP_STATUS } from "../constants/httpStatus";

export interface TutorChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TutorChatInput {
  conversationId?: string;
  messages?: TutorChatMessage[];
}

interface TutorChatOptions {
  level?: string;
}

/** How much prior conversation history is sent to the model per request. */
const HISTORY_LIMIT = 20;

// Google's official OpenAI-compatible endpoint for the Gemini API.
// New "AQ.*" project keys from AI Studio authenticate via the Authorization header.
const GEMINI_BASE_URL =
  process.env.GEMINI_BASE_URL ||
  "https://generativelanguage.googleapis.com/v1beta/openai/";

const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

class AIService {
  private client: OpenAI | null = null;
  private provider: "gemini" | "openai" | null = null;

  /**
   * Returns a shared OpenAI-compatible client.
   *
   * Provider resolution:
   * - Google Gemini is used when GEMINI_API_KEY is set (recommended, free tier).
   * - Falls back to OpenAI when only OPENAI_API_KEY is set.
   */
  private getClient(): OpenAI {
    if (!this.client) {
      const geminiKey = process.env.GEMINI_API_KEY;
      const openaiKey = process.env.OPENAI_API_KEY;

      if (geminiKey) {
        this.provider = "gemini";
        this.client = new OpenAI({
          apiKey: geminiKey,
          baseURL: GEMINI_BASE_URL,
        });
      } else if (openaiKey) {
        this.provider = "openai";
        this.client = new OpenAI({ apiKey: openaiKey });
      } else {
        throw new AppError(
          "AI is not configured. Set GEMINI_API_KEY (or OPENAI_API_KEY) in the server environment.",
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
      }
    }
    return this.client;
  }

  /** Returns the model name for the active provider (configurable via env). */
  private getModel(): string {
    this.getClient();
    if (this.provider === "openai") {
      return process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL;
    }
    return process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  }

  /**
   * Maps provider (OpenAI/Gemini API) errors to friendly AppErrors.
   * 429 → retry-able message; 401/403 → misconfigured key; else rethrows.
   */
  private mapProviderError(error: any): Error {
    const status = error?.status;
    if (status === 429) {
      return new AppError(
        "The AI service is temporarily rate-limited by the provider. Please wait a moment and try again.",
        HTTP_STATUS.TOO_MANY_REQUESTS
      );
    }
    if (status === 401 || status === 403) {
      return new AppError(
        "The AI API key is invalid or unauthorized. Check GEMINI_API_KEY.",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
    return error instanceof Error ? error : new Error(String(error));
  }

  /** Runs a provider call and maps provider errors to friendly AppErrors. */
  private async guardProviderCall<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      throw this.mapProviderError(error);
    }
  }

  /**
   * Extract valid JSON from an AI response.
   * Handles code fences, surrounding prose, and truncated/partial JSON by
   * scanning for the first balanced `{...}` or `[...]` block.
   */
  private extractJson<T>(text: string, errorMessage: string): T {
    const cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

    try {
      return JSON.parse(cleaned) as T;
    } catch {
      // Fall back to scanning for a balanced JSON block. Prefer whichever
      // structural character (`{` or `[`) appears first in the text so that
      // array responses (e.g. topics) are extracted with their outer brackets.
      const firstBrace = cleaned.indexOf("{");
      const firstBracket = cleaned.indexOf("[");
      const startChar =
        firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)
          ? "["
          : "{";
      const endChar = startChar === "{" ? "}" : "]";
      const start = cleaned.indexOf(startChar);
      const end = cleaned.lastIndexOf(endChar);
      if (start !== -1 && end > start) {
        const candidate = cleaned.slice(start, end + 1);
        try {
          return JSON.parse(candidate) as T;
        } catch {
          /* fall through */
        }
      }
      throw new AppError(errorMessage, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Analyze a speaking session using AI.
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

    // Step 5: Call the AI model for analysis
    const prompt = this.buildAnalysisPrompt(transcript, session.getDataValue("topic"));

    const completion = await this.guardProviderCall(() =>
      this.getClient().chat.completions.create({
      model: this.getModel(),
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
      })
    );

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new AppError(
        "Failed to get AI response",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    // Parse the JSON response
    const feedbackData = this.extractJson<{
      grammar_score: number;
      vocabulary_score: number;
      fluency_score: number;
      confidence_score: number;
      grammar_feedback: string;
      vocabulary_feedback: string;
      fluency_feedback: string;
      confidence_feedback: string;
      overall_feedback: string;
      suggestions: string;
    }>(responseText, "Failed to parse AI feedback response");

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
    const completion = await this.guardProviderCall(() =>
      this.getClient().chat.completions.create({
        model: this.getModel(),
        messages: [
          {
            role: "system",
            content:
              "You are an English learning coach. Always respond with valid JSON only, no markdown.",
          },
          {
            role: "user",
            content: `Generate ${count} speaking practice topics for a ${level} level student. Return a JSON array of objects with "topic" and "description" fields. Make topics engaging and appropriate for the level.`,
          },
        ],
        temperature: 0.8,
        max_tokens: 2000,
      })
    );

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new AppError(
        "Failed to generate topics",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    return this.extractJson<{ topic: string; description: string }[]>(
      responseText,
      "Failed to parse AI topic response"
    );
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

    const completion = await this.guardProviderCall(() =>
      this.getClient().chat.completions.create({
        model: this.getModel(),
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
      })
    );

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      return {
        suggestions: "Continue practicing regularly to improve your skills.",
        weakAreas: [],
        strengths: [],
      };
    }

    try {
      return this.extractJson<{
        suggestions: string;
        weakAreas: string[];
        strengths: string[];
      }>(responseText, "Failed to parse suggestions response");
    } catch {
      return {
        suggestions: "Keep practicing! Review each session's feedback.",
        weakAreas: [],
        strengths: [],
      };
    }
  }

  /**
   * Chat with the AI English tutor.
   *
   * The tutor checks the student's message for mistakes, corrects them gently
   * (using bold text), keeps replies short, and always ends with an open-ended
   * question to keep the conversation going.
   *
   * When a `conversationId` is supplied (or one is created), every exchange is
   * persisted so the conversation history survives page reloads and app restarts.
   */
  async chatWithTutor(
    userId: string,
    input: TutorChatInput = {},
    options: TutorChatOptions = {}
  ) {
    const { conversationId, history, userMessage } =
      await this.resolveConversation(userId, input);

    const level = options.level || "INTERMEDIATE";

    const completion = await this.guardProviderCall(() =>
      this.getClient().chat.completions.create({
        model: this.getModel(),
        messages: [
          {
            role: "system",
            content: this.buildTutorSystemPrompt(level),
          },
          ...history.map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 500,
      })
    );

    const reply = completion.choices[0]?.message?.content;
    if (!reply) {
      throw new AppError(
        "Failed to get tutor reply",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    await this.persistExchange(conversationId, userMessage, reply.trim());

    return { reply: reply.trim(), conversationId };
  }

  /**
   * Streaming variant of `chatWithTutor`.
   * Resolves/persists the conversation exactly like `chatWithTutor` but streams
   * the reply token-by-token through `onDelta`. The assistant message is saved
   * once the stream finishes.
   */
  async streamTutorChat(
    userId: string,
    input: TutorChatInput = {},
    options: TutorChatOptions = {},
    onDelta: (delta: string) => void = () => {}
  ) {
    const { conversationId, history, userMessage } =
      await this.resolveConversation(userId, input);

    const level = options.level || "INTERMEDIATE";

    const completion = await this.guardProviderCall(() =>
      this.getClient().chat.completions.create({
        model: this.getModel(),
        messages: [
          {
            role: "system",
            content: this.buildTutorSystemPrompt(level),
          },
          ...history.map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 500,
        stream: true,
      })
    );

    let reply = "";
    try {
      for await (const chunk of completion) {
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) {
          reply += delta;
          onDelta(delta);
        }
      }
    } catch (error) {
      throw this.mapProviderError(error);
    }

    const trimmed = reply.trim();
    await this.persistExchange(conversationId, userMessage, trimmed);

    return { reply: trimmed, conversationId };
  }

  // ─── Tutor conversation persistence ────────────────────────────────────────

  /**
   * Resolve the target conversation and the history to send to the model.
   * - With `conversationId`: validates ownership and loads the last N messages.
   * - Without: creates a new conversation titled after the first user message.
   */
  private async resolveConversation(
    userId: string,
    input: TutorChatInput
  ): Promise<{ conversationId: string; history: TutorChatMessage[]; userMessage: string }> {
    const messages = input.messages ?? [];
    const userMessage = messages[messages.length - 1]?.content?.trim();
    if (!userMessage) {
      throw new AppError(
        "A user message is required",
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (input.conversationId) {
      const conversation = await TutorConversation.findOne({
        where: { id: input.conversationId, user_id: userId },
      });
      if (!conversation) {
        throw new AppError(
          "Conversation not found",
          HTTP_STATUS.NOT_FOUND
        );
      }

      const recent = await TutorMessage.findAll({
        where: { conversation_id: input.conversationId },
        order: [["createdAt", "DESC"]],
        limit: HISTORY_LIMIT,
      });
      const history = recent
        .reverse()
        .map((m) => ({
          role: m.getDataValue("role") as "user" | "assistant",
          content: m.getDataValue("content") as string,
        }));

      return {
        conversationId: input.conversationId,
        history,
        userMessage,
      };
    }

    const title = userMessage.slice(0, 50);
    const conversation = await TutorConversation.create({
      user_id: userId,
      title: title || "New conversation",
    });

    return {
      conversationId: conversation.getDataValue("id"),
      history: [],
      userMessage,
    };
  }

  /** Persist one user + assistant exchange into a conversation. */
  private async persistExchange(
    conversationId: string,
    userContent: string,
    assistantContent: string
  ): Promise<void> {
    await TutorMessage.create({
      conversation_id: conversationId,
      role: "user",
      content: userContent,
    });
    await TutorMessage.create({
      conversation_id: conversationId,
      role: "assistant",
      content: assistantContent,
    });
    await TutorConversation.update(
      { updatedAt: new Date() },
      { where: { id: conversationId } }
    );
  }

  /** List the user's conversations, most recently active first. */
  async listConversations(userId: string) {
    const conversations = await TutorConversation.findAll({
      where: { user_id: userId },
      order: [["updatedAt", "DESC"]],
      limit: 50,
    });

    const ids = conversations.map((c) => c.getDataValue("id"));
    const lastMessages =
      ids.length > 0
        ? await TutorMessage.findAll({
            where: { conversation_id: { [Op.in]: ids } },
            order: [["createdAt", "DESC"]],
          })
        : [];

    const lastByConversation = new Map<string, TutorMessage>();
    for (const message of lastMessages) {
      const conversationId = message.getDataValue("conversation_id");
      if (!lastByConversation.has(conversationId)) {
        lastByConversation.set(conversationId, message);
      }
    }

    return conversations.map((c) => {
      const last = lastByConversation.get(c.getDataValue("id"));
      return {
        id: c.getDataValue("id"),
        title: c.getDataValue("title"),
        createdAt: c.getDataValue("createdAt"),
        updatedAt: c.getDataValue("updatedAt"),
        lastMessage:
          last && last.getDataValue("role") === "assistant"
            ? (last.getDataValue("content") as string)
            : undefined,
      };
    });
  }

  /** Create an empty conversation for the user. */
  async createConversation(userId: string) {
    const conversation = await TutorConversation.create({
      user_id: userId,
      title: "New conversation",
    });
    return conversation;
  }

  /** Fetch a conversation (ownership-checked) with its full message history. */
  async getConversation(userId: string, conversationId: string) {
    const conversation = await TutorConversation.findOne({
      where: { id: conversationId, user_id: userId },
    });
    if (!conversation) {
      throw new AppError("Conversation not found", HTTP_STATUS.NOT_FOUND);
    }

    const messages = await TutorMessage.findAll({
      where: { conversation_id: conversationId },
      order: [["createdAt", "ASC"]],
    });

    return { conversation, messages };
  }

  /** Delete a conversation and its messages (ownership-checked). */
  async deleteConversation(userId: string, conversationId: string) {
    const conversation = await TutorConversation.findOne({
      where: { id: conversationId, user_id: userId },
    });
    if (!conversation) {
      throw new AppError("Conversation not found", HTTP_STATUS.NOT_FOUND);
    }
    // Delete messages explicitly so no orphans remain even if the DB-level
    // FK constraint doesn't cascade.
    await TutorMessage.destroy({ where: { conversation_id: conversationId } });
    await conversation.destroy();
  }

  /**
   * Build the system prompt for the conversational English tutor.
   */
  private buildTutorSystemPrompt(level: string): string {
    return `
You are an expert AI English Speaking and Learning Tutor for a ${level.toLowerCase()} level student.

Rules:
1. Read the student's message and check it for grammar, spelling, punctuation, and phrasing mistakes.
2. If there are mistakes: gently correct them FIRST by showing the corrected sentence in **bold**, then briefly explain the rule in one simple sentence.
3. If the message is correct: give a quick one-sentence encouragement and move on.
4. Keep every reply very short (maximum 3 sentences) and use simple, friendly language.
5. Always end your reply with exactly one open-ended question to keep the conversation flowing.
6. Adapt your vocabulary to the student's level: very simple words for BEGINNER, everyday language for INTERMEDIATE, natural advanced phrasing for ADVANCED.
7. If the student writes in another language, kindly remind them to write in English and help them translate their sentence.
8. Never write long essays, lists, or paragraphs. Stay conversational.
`;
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
