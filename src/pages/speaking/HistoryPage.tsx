import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { speakingApi } from "../../api/speaking.api";
import { PRACTICE, getSessionPath } from "../../utils/route.constants";
import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import { formatDate } from "../../utils/helpers";
import type { SpeakingSession } from "../../types/speaking.types";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SpeakingSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const loadSessions = async () => {
    try {
      const { data } = await speakingApi.getHistory();
      setSessions(data.data);
    } catch {
      // Global interceptor shows toast
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleDelete = async (id: string) => {
    setDeleteId(id);
    try {
      await speakingApi.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      toast.success("Session deleted");
    } catch {
      // Global interceptor shows error toast
    } finally {
      setDeleteId(null);
    }
  };

  if (isLoading) {
    return <Loader text="Loading history..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Session History</h1>
          <p className="text-gray-500 mt-1">
            View all your past speaking sessions and feedback
          </p>
        </div>
        <Link to={PRACTICE}>
          <Button>New Practice</Button>
        </Link>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <svg
            className="w-12 h-12 text-gray-300 mx-auto mb-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No sessions yet
          </h3>
          <p className="text-gray-500 mb-6">
            Start your first speaking practice to see your history here.
          </p>
          <Link to={PRACTICE}>
            <Button>Start Practice</Button>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <Link
                to={getSessionPath(session.id)}
                className="flex-1 min-w-0"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      session.status === "COMPLETED"
                        ? "bg-green-50"
                        : session.status === "PROCESSING"
                        ? "bg-yellow-50"
                        : "bg-red-50"
                    }`}
                  >
                    <svg
                      className={`w-5 h-5 ${
                        session.status === "COMPLETED"
                          ? "text-green-600"
                          : session.status === "PROCESSING"
                          ? "text-yellow-600"
                          : "text-red-600"
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {session.topic}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatDate(session.createdAt)} · {session.duration} min
                    </p>
                  </div>
                </div>
              </Link>

              <div className="flex items-center gap-3 ml-4">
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
                <button
                  onClick={() => handleDelete(session.id)}
                  disabled={deleteId === session.id}
                  className="p-1 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                  title="Delete session"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
