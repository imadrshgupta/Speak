import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { speakingApi } from "../../api/speaking.api";
import { aiApi } from "../../api/ai.api";
import { getLevelLabel, formatDate } from "../../lib/helpers";
import Screen from "../../components/ui/Screen";
import Card from "../../components/ui/Card";
import Loader from "../../components/ui/Loader";
import StatusBadge from "../../components/ui/StatusBadge";
import type { SpeakingSession } from "../../types/speaking.types";
import type { PersonalizedSuggestions } from "../../types/ai.types";
import { colors } from "../../theme/colors";

export default function DashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [recentSessions, setRecentSessions] = useState<SpeakingSession[]>([]);
  const [suggestions, setSuggestions] = useState<PersonalizedSuggestions | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = useCallback(async () => {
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
      // errors are handled by the interceptor
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load. The IIFE awaits first so the state updates inside
  // loadDashboardData run asynchronously, keeping them out of the synchronous
  // effect phase (react-hooks/set-state-in-effect).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      await loadDashboardData();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadDashboardData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDashboardData();
  }, [loadDashboardData]);

  if (isLoading) {
    return <Loader fullPage text="Loading dashboard..." />;
  }

  const completedSessions = recentSessions.filter(
    (s) => s.status === "COMPLETED"
  ).length;
  const totalDuration = recentSessions.reduce((sum, s) => sum + s.duration, 0);

  const stats = [
    {
      label: "Total Sessions",
      value: recentSessions.length,
      icon: "📊",
      bg: colors.primary[50],
    },
    {
      label: "Completed",
      value: completedSessions,
      icon: "✅",
      bg: colors.success[50],
    },
    {
      label: "Minutes Practiced",
      value: totalDuration,
      icon: "⏱️",
      bg: colors.warning[50],
    },
  ] as const;

  return (
    <Screen scroll={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text style={styles.welcome}>
            Welcome back, {user?.name?.split(" ")[0] || "Learner"}!
          </Text>
          <Text style={styles.subtitle}>
            {getLevelLabel(user?.level || "BEGINNER")} · {user?.goal || "Improve English"}
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {stats.map((stat) => (
            <View key={stat.label} style={[styles.statCard, { backgroundColor: stat.bg }]}>
              <Text style={styles.statIcon}>{stat.icon}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Recent sessions */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Sessions</Text>
            <Pressable onPress={() => router.push("/history")}>
              <Text style={styles.viewAll}>View All</Text>
            </Pressable>
          </View>

          {recentSessions.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No speaking sessions yet</Text>
              <Pressable
                style={styles.emptyButton}
                onPress={() => router.push("/practice")}
              >
                <Text style={styles.emptyButtonText}>Start Your First Practice</Text>
              </Pressable>
            </View>
          ) : (
            recentSessions.map((session) => (
              <Pressable
                key={session.id}
                style={styles.sessionRow}
                onPress={() => router.push(`/session/${session.id}`)}
              >
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTopic} numberOfLines={1}>
                    {session.topic}
                  </Text>
                  <Text style={styles.sessionMeta}>
                    {formatDate(session.createdAt)} · {session.duration} min
                  </Text>
                </View>
                <StatusBadge status={session.status} />
              </Pressable>
            ))
          )}
        </Card>

        {/* AI Suggestions */}
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Personalized Tips</Text>
          {suggestions ? (
            <View style={styles.tipsWrap}>
              <Text style={styles.tipsText}>{suggestions.suggestions}</Text>
              {suggestions.strengths.length > 0 && (
                <View style={styles.tagGroup}>
                  <Text style={styles.tagLabel}>Strengths</Text>
                  <View style={styles.tagRow}>
                    {suggestions.strengths.map((s, i) => (
                      <View key={i} style={[styles.tag, { backgroundColor: colors.success[50] }]}>
                        <Text style={[styles.tagText, { color: colors.success[700] }]}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              {suggestions.weakAreas.length > 0 && (
                <View style={styles.tagGroup}>
                  <Text style={styles.tagLabel}>Areas to Improve</Text>
                  <View style={styles.tagRow}>
                    {suggestions.weakAreas.map((w, i) => (
                      <View key={i} style={[styles.tag, { backgroundColor: colors.warning[50] }]}>
                        <Text style={[styles.tagText, { color: colors.warning[700] }]}>{w}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.emptyText}>
              Complete a speaking session and get AI feedback to see personalized tips.
            </Text>
          )}

          <Pressable style={styles.ctaButton} onPress={() => router.push("/practice")}>
            <Text style={styles.ctaButtonText}>Start Practice Session</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 40,
  },
  welcome: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.gray[900],
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: colors.gray[500],
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
  },
  statIcon: {
    fontSize: 20,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.gray[900],
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 2,
  },
  sectionCard: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 14,
  },
  viewAll: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.primary[600],
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: "center",
    marginBottom: 14,
  },
  emptyButton: {
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  emptyButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[100],
    gap: 10,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionTopic: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.gray[900],
  },
  sessionMeta: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 2,
  },
  tipsWrap: {
    gap: 14,
  },
  tipsText: {
    fontSize: 14,
    color: colors.gray[600],
    lineHeight: 20,
  },
  tagGroup: {
    gap: 6,
  },
  tagLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tagText: {
    fontSize: 12,
    fontWeight: "500",
  },
  ctaButton: {
    marginTop: 18,
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  ctaButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
});
