import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { speakingApi } from "../../api/speaking.api";
import { aiApi } from "../../api/ai.api";
import { HISTORY, PRACTICE, getSessionPath } from "../../utils/route.constants";
import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import { formatDate, getLevelLabel } from "../../utils/helpers";
import type { SpeakingSession } from "../../types/speaking.types";
import type { PersonalizedSuggestions } from "../../types/ai.types";

export default function DashboardPage() {
  const { user } = useAuth();
  const [recentSessions, setRecentSessions] = useState<SpeakingSession[]>([]);
  const [suggestions, setSuggestions] = useState<PersonalizedSuggestions | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [sessionsRes, suggestionsRes] = await Promise.all([
        speakingApi.getHistory(),
        aiApi.getSuggestions().catch(() => null),
      ]);
      setRecentSessions(sessionsRes.data.data.slice(0, 5));
      if (suggestionsRes) {
        setSuggestions(suggestionsRes.data.data);
      }
    } catch {
      // Global interceptor shows toast
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <Loader text="Loading dashboard..." />;
  }

  const completedSessions = recentSessions.filter(
    (s) => s.status === "COMPLETED"
  ).length;
  const totalDuration = recentSessions.reduce(
    (sum, s) => sum + s.duration,
    0
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.name?.split(" ")[0] || "Learner"}!
        </h1>
        <p className="text-gray-500 mt-1">
          {getLevelLabel(user?.level || "BEGINNER")} · {user?.goal || "Improve English"}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Sessions</p>
              <p className="text-2xl font-bold text-gray-900">{recentSessions.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-500">Completed</p>
              <p className="text-2xl font-bold text-gray-900">{completedSessions}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-500">Minutes Practiced</p>
              <p className="text-2xl font-bold text-gray-900">{totalDuration}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Sessions */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Sessions</h2>
            <Link
              to={HISTORY}
              className="text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              View All
            </Link>
          </div>

          {recentSessions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No speaking sessions yet</p>
              <Link to={PRACTICE}>
                <Button>Start Your First Practice</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentSessions.map((session) => (
                <Link
                  key={session.id}
                  to={getSessionPath(session.id)}
                  className="block p-3 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {session.topic}
                      </p>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {formatDate(session.createdAt)} · {session.duration} min
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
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
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* AI Suggestions */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Personalized Tips
          </h2>

          {suggestions ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 leading-relaxed">
                {suggestions.suggestions}
              </p>

              {suggestions.strengths.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Strengths
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.strengths.map((s, i) => (
                      <span
                        key={i}
                        className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {suggestions.weakAreas.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Areas to Improve
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.weakAreas.map((w, i) => (
                      <span
                        key={i}
                        className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded-full"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-gray-500">
                Complete a speaking session and get AI feedback to see personalized tips.
              </p>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-gray-100">
            <Link
              to={PRACTICE}
              className="block w-full text-center py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              Start Practice Session
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
