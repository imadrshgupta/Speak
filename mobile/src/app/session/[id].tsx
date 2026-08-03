import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { speakingApi } from "../../api/speaking.api";
import { aiApi } from "../../api/ai.api";
import { getErrorMessage } from "../../lib/error";
import { formatDate } from "../../lib/helpers";
import { useAuth } from "../../context/AuthContext";
import Screen from "../../components/ui/Screen";
import Loader from "../../components/ui/Loader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ScoreBar from "../../components/ui/ScoreBar";
import StatusBadge from "../../components/ui/StatusBadge";
import type { SpeakingSession } from "../../types/speaking.types";
import type { AIFeedback } from "../../types/ai.types";
import { colors } from "../../theme/colors";

export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [session, setSession] = useState<SpeakingSession | null>(null);
  const [feedback, setFeedback] = useState<AIFeedback | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");

  // Fetch session + (optional) AI feedback. Inlined in the effect as an async
  // IIFE so state updates run after an await, keeping them out of the
  // synchronous effect phase (react-hooks/set-state-in-effect).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      if (!id) {
        setIsLoading(false);
        setError("Session not found");
        return;
      }
      try {
        const { data } = await speakingApi.getSessionById(id);
        if (cancelled) return;
        setSession(data.data);

        // Try to load feedback (silently handle if not available yet)
        try {
          const feedRes = await aiApi.getFeedback(id);
          if (!cancelled) setFeedback(feedRes.data.data.feedback);
        } catch {
          // 404 means no feedback yet — that's expected
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Session not found"));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleAnalyze = async () => {
    if (!id) return;
    setIsAnalyzing(true);
    setError("");
    try {
      const { data } = await aiApi.analyzeSession(id);
      setFeedback(data.data);
    } catch (err) {
      setError(getErrorMessage(err, "Analysis failed. Please try again."));
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (authLoading) {
    return <Loader fullPage text="Loading..." />;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (isLoading) {
    return <Loader fullPage text="Loading session..." />;
  }

  if (error && !session) {
    return (
      <Screen>
        <View style={styles.centerWrap}>
          <Text style={styles.errorTitle}>Session Not Found</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            title="Back to History"
            variant="secondary"
            onPress={() => router.back()}
            style={styles.backBtn}
          />
        </View>
      </Screen>
    );
  }

  if (!session) return null;

  return (
    <Screen scroll={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Session info */}
        <Card>
          <View style={styles.sessionHeader}>
            <View style={styles.sessionHeaderText}>
              <Text style={styles.sessionTitle}>{session.topic}</Text>
              <Text style={styles.sessionMeta}>
                {formatDate(session.createdAt)} · {session.duration} minutes
              </Text>
            </View>
            <StatusBadge status={session.status} />
          </View>
        </Card>

        {/* Transcript */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Transcript</Text>
          <View style={styles.transcriptBox}>
            <Text style={styles.transcriptText}>{session.transcript}</Text>
          </View>
        </Card>

        {feedback ? (
          <>
            {/* Scores */}
            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Performance Scores</Text>
              <ScoreBar label="Grammar" score={feedback.grammar_score} />
              <ScoreBar label="Vocabulary" score={feedback.vocabulary_score} />
              <ScoreBar label="Fluency" score={feedback.fluency_score} />
              <ScoreBar label="Confidence" score={feedback.confidence_score} />
            </Card>

            {/* Category feedback */}
            <View style={styles.grid}>
              <Card style={styles.gridCard}>
                <Text style={styles.gridTitle}>Grammar</Text>
                <Text style={styles.gridText}>{feedback.grammar_feedback}</Text>
              </Card>
              <Card style={styles.gridCard}>
                <Text style={styles.gridTitle}>Vocabulary</Text>
                <Text style={styles.gridText}>{feedback.vocabulary_feedback}</Text>
              </Card>
              <Card style={styles.gridCard}>
                <Text style={styles.gridTitle}>Fluency</Text>
                <Text style={styles.gridText}>{feedback.fluency_feedback}</Text>
              </Card>
              <Card style={styles.gridCard}>
                <Text style={styles.gridTitle}>Confidence</Text>
                <Text style={styles.gridText}>{feedback.confidence_feedback}</Text>
              </Card>
            </View>

            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Overall Assessment</Text>
              <Text style={styles.bodyText}>{feedback.overall_feedback}</Text>
            </Card>

            <Card style={styles.suggestCard}>
              <Text style={styles.cardTitle}>Suggestions for Improvement</Text>
              <Text style={styles.bodyText}>{feedback.suggestions}</Text>
            </Card>
          </>
        ) : (
          <Card style={styles.card}>
            <View style={styles.analyzeWrap}>
              <Loader size="small" text="Waiting for AI analysis..." />
              <Text style={styles.analyzeHint}>
                {session.status === "PROCESSING"
                  ? "Your session is still being processed. Click below to analyze it with AI."
                  : "This session hasn't been analyzed yet."}
              </Text>
              <Button
                title={isAnalyzing ? "Analyzing..." : "Get AI Feedback"}
                onPress={handleAnalyze}
                isLoading={isAnalyzing}
                fullWidth
              />
            </View>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 40,
  },
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: "center",
    marginBottom: 20,
  },
  backBtn: {
    alignSelf: "center",
  },
  sessionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  sessionHeaderText: {
    flex: 1,
  },
  sessionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.gray[900],
  },
  sessionMeta: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 4,
  },
  card: {
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 12,
  },
  transcriptBox: {
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    padding: 14,
  },
  transcriptText: {
    fontSize: 14,
    color: colors.gray[700],
    lineHeight: 21,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  gridCard: {
    flexBasis: "47%",
    flexGrow: 1,
  },
  gridTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 6,
  },
  gridText: {
    fontSize: 13,
    color: colors.gray[600],
    lineHeight: 19,
  },
  bodyText: {
    fontSize: 14,
    color: colors.gray[600],
    lineHeight: 21,
  },
  suggestCard: {
    marginBottom: 16,
    backgroundColor: colors.primary[50],
    borderColor: colors.primary[100],
  },
  analyzeWrap: {
    alignItems: "center",
    gap: 14,
    paddingVertical: 10,
  },
  analyzeHint: {
    fontSize: 13,
    color: colors.gray[500],
    textAlign: "center",
  },
});
