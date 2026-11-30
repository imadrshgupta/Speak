import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { speakingApi } from "../../api/speaking.api";
import { formatDate } from "../../lib/helpers";
import Screen from "../../components/ui/Screen";
import Loader from "../../components/ui/Loader";
import StatusBadge from "../../components/ui/StatusBadge";
import type { SpeakingSession } from "../../types/speaking.types";
import { colors } from "../../theme/colors";

export default function HistoryScreen() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SpeakingSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      const { data } = await speakingApi.getHistory();
      setSessions(data.data);
    } catch {
      // Global interceptor handles toasts
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load. The IIFE awaits first so the state updates inside
  // loadSessions run asynchronously, keeping them out of the synchronous
  // effect phase (react-hooks/set-state-in-effect).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      await loadSessions();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadSessions]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSessions();
  }, [loadSessions]);

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert("Delete session?", "This action cannot be undone.", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleteId(id);
            try {
              await speakingApi.deleteSession(id);
              setSessions((prev) => prev.filter((s) => s.id !== id));
            } catch {
              // Global interceptor shows error toast
            } finally {
              setDeleteId(null);
            }
          },
        },
      ]);
    },
    []
  );

  if (isLoading) {
    return <Loader fullPage text="Loading history..." />;
  }

  return (
    <Screen scroll={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>Session History</Text>
            <Text style={styles.pageSubtitle}>
              View all your past speaking sessions and feedback
            </Text>
          </View>
          <Pressable style={styles.newBtn} onPress={() => router.push("/practice")}>
            <Text style={styles.newBtnText}>New Practice</Text>
          </Pressable>
        </View>

        {sessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🗣️</Text>
            <Text style={styles.emptyTitle}>No sessions yet</Text>
            <Text style={styles.emptyText}>
              Start your first speaking practice to see your history here.
            </Text>
            <Pressable style={styles.emptyButton} onPress={() => router.push("/practice")}>
              <Text style={styles.emptyButtonText}>Start Practice</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.listCard}>
            {sessions.map((session, index) => (
              <View
                key={session.id}
                style={[
                  styles.sessionRow,
                  index > 0 && styles.sessionRowBorder,
                ]}
              >
                <Pressable
                  style={styles.sessionMain}
                  onPress={() => router.push(`/session/${session.id}`)}
                >
                  <View style={styles.sessionIcon}>
                    <Text style={styles.sessionIconText}>🎙️</Text>
                  </View>
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionTopic} numberOfLines={1}>
                      {session.topic}
                    </Text>
                    <Text style={styles.sessionMeta}>
                      {formatDate(session.createdAt)} · {session.duration} min
                    </Text>
                  </View>
                </Pressable>
                <View style={styles.sessionActions}>
                  <StatusBadge status={session.status} />
                  <Pressable
                    onPress={() => handleDelete(session.id)}
                    disabled={deleteId === session.id}
                    hitSlop={8}
                    style={styles.deleteBtn}
                  >
                    <Text style={styles.deleteBtnText}>
                      {deleteId === session.id ? "…" : "🗑"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.gray[900],
  },
  pageSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: colors.gray[500],
  },
  newBtn: {
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  newBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "600",
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gray[200],
    padding: 40,
    alignItems: "center",
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: "center",
    marginBottom: 20,
  },
  emptyButton: {
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  emptyButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
  listCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gray[200],
    paddingHorizontal: 14,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
  },
  sessionRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[200],
  },
  sessionMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sessionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  sessionIconText: {
    fontSize: 18,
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
  sessionActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 10,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.gray[50],
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnText: {
    fontSize: 15,
  },
});
