import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { speakingApi } from "../../api/speaking.api";
import { aiApi } from "../../api/ai.api";
import { HISTORY } from "../../utils/route.constants";
import { getErrorMessage } from "../../utils/error";
import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import {
  formatDate,
  formatDuration,
  getScoreColor,
  getScoreBgColor,
} from "../../utils/helpers";
import type { SpeakingSession } from "../../types/speaking.types";
import type { AIFeedback } from "../../types/ai.types";

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<SpeakingSession | null>(null);
  const [feedback, setFeedback] = useState<AIFeedback | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id) loadSessionData();
  }, [id]);

  const loadSessionData = async () => {
    try {
      const { data } = await speakingApi.getSessionById(id!);
      setSession(data.data);

      // Try to load feedback (silently handle if not available yet)
      try {
        const feedRes = await aiApi.getFeedback(id!);
        setFeedback(feedRes.data.data.feedback);
      } catch (err) {
        // 404 means no feedback yet — that's expected; other errors log a warning
        const status = (err as any)?.response?.status;
        if (status && status !== 404) {
          console.warn("Failed to load AI feedback:", getErrorMessage(err));
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, "Session not found"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!id) return;
    setIsAnalyzing(true);
    try {
      const { data } = await aiApi.analyzeSession(id);
      setFeedback(data.data);
    } catch (err) {
      setError(getErrorMessage(err, "Analysis failed. Please try again."));
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isLoading) {
    return <Loader text="Loading session..." />;
  }

  if (error && !session) {
    return (
      <div className="text-center py-16">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">
          Session Not Found
        </h2>
        <p className="text-gray-500 mb-6">{error}</p>
        <Link to={HISTORY}>
          <Button variant="secondary">Back to History</Button>
        </Link>
      </div>
    );
  }

  if (!session) return null;

  const ScoreBar = ({ label, score }: { label: string; score: number }) => (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className={`text-sm font-bold ${getScoreColor(score)}`}>
          {score}/100
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${
            score >= 80
              ? "bg-green-500"
              : score >= 60
              ? "bg-yellow-500"
              : score >= 40
              ? "bg-orange-500"
              : "bg-red-500"
          }`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Back Button */}
      <Link
        to={HISTORY}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to History
      </Link>

      {/* Session Info */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {session.topic}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {formatDate(session.createdAt)} · {session.duration} minutes
            </p>
          </div>
          <span
            className={`text-xs font-medium px-2.5 py-1 rounded-full ${
              session.status === "COMPLETED"
                ? "bg-green-100 text-green-700"
                : session.status === "PROCESSING"
                ? "bg-yellow-100 text-yellow-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {session.status}
          </span>
        </div>
      </div>

      {/* Transcript */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Transcript</h2>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
            {session.transcript}
          </p>
        </div>
      </div>

      {/* AI Feedback */}
      {feedback ? (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Performance Scores
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ScoreBar label="Grammar" score={feedback.grammar_score} />
              <ScoreBar label="Vocabulary" score={feedback.vocabulary_score} />
              <ScoreBar label="Fluency" score={feedback.fluency_score} />
              <ScoreBar label="Confidence" score={feedback.confidence_score} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className={`rounded-xl border p-5 ${getScoreBgColor(feedback.grammar_score)}`}>
              <h3 className="font-semibold text-gray-900 mb-2">Grammar</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {feedback.grammar_feedback}
              </p>
            </div>
            <div className={`rounded-xl border p-5 ${getScoreBgColor(feedback.vocabulary_score)}`}>
              <h3 className="font-semibold text-gray-900 mb-2">Vocabulary</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {feedback.vocabulary_feedback}
              </p>
            </div>
            <div className={`rounded-xl border p-5 ${getScoreBgColor(feedback.fluency_score)}`}>
              <h3 className="font-semibold text-gray-900 mb-2">Fluency</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {feedback.fluency_feedback}
              </p>
            </div>
            <div className={`rounded-xl border p-5 ${getScoreBgColor(feedback.confidence_score)}`}>
              <h3 className="font-semibold text-gray-900 mb-2">Confidence</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {feedback.confidence_feedback}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">
              Overall Assessment
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              {feedback.overall_feedback}
            </p>
          </div>

          <div className="bg-gradient-to-br from-primary-50 to-blue-50 rounded-xl border border-primary-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">
              Suggestions for Improvement
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
              {feedback.suggestions}
            </p>
          </div>
        </div>
      ) : session.status === "PROCESSING" ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <Loader text="Waiting for AI analysis..." />
          <p className="text-sm text-gray-500 mt-4 mb-4">
            Your session is still being processed. Click below to analyze it with AI.
          </p>
          <Button onClick={handleAnalyze} isLoading={isAnalyzing}>
            Analyze with AI
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <p className="text-gray-500 mb-4">
            This session hasn't been analyzed yet.
          </p>
          <Button onClick={handleAnalyze} isLoading={isAnalyzing}>
            Get AI Feedback
          </Button>
        </div>
      )}
    </div>
  );
}
