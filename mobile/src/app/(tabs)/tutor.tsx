import { useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
} from "react-native";
import { aiApi } from "../../api/ai.api";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/error";
import { useSpeechRecognition } from "../../hooks/useSpeechRecognition";
import Screen from "../../components/ui/Screen";
import Button from "../../components/ui/Button";
import type {
  TutorConversation,
  TutorUiMessage,
} from "../../types/ai.types";
import { colors } from "../../theme/colors";

const GREETING =
  "Hi! 👋 I'm your AI English tutor. Write me anything in English and I'll correct your mistakes, explain them simply, and keep the conversation going.";

const SUGGESTED_PROMPTS = [
  "I goes to school yesterday night. Is that correct?",
  "Let's talk about my daily routine.",
  "How do I introduce myself in a job interview?",
  "Teach me 3 new words about food.",
];

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

/** Renders **bold** markdown segments using nested <Text> elements. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <Text key={i} style={styles.bold}>
            {part.slice(2, -2)}
          </Text>
        ) : (
          <Text key={i}>{part}</Text>
        )
      )}
    </>
  );
}

function TutorAvatar() {
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>🎓</Text>
    </View>
  );
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export default function TutorScreen() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<TutorConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorUiMessage[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [modalVisible, setModalVisible] = useState(false);

  const listRef = useRef<FlatList<TutorUiMessage>>(null);
  const speech = useSpeechRecognition();
  const lastAppliedRef = useRef("");

  const hasConversation = messages.length > 1;

  // Voice input: append newly recognized final segments to the input box.
  useEffect(() => {
    if (speech.available === false || !speech.transcript) return;
    const t = speech.transcript;
    if (t.length > lastAppliedRef.current.length) {
      const delta = t.slice(lastAppliedRef.current.length);
      setInput((prev) => (prev ? `${prev} ${delta}` : delta).trim());
      lastAppliedRef.current = t;
    }
  }, [speech.transcript, speech.available]);

  const refreshConversations = async () => {
    try {
      const { data } = await aiApi.listConversations();
      setConversations(data.data);
    } catch {
      // Non-critical — the chat still works without the history list.
    }
  };

  // Load history and resume the most recent conversation.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await aiApi.listConversations();
        if (cancelled) return;
        setConversations(data.data);
        if (data.data.length > 0) {
          await loadConversation(data.data[0].id);
        }
      } catch {
        // Non-critical — the chat still works without the history list.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadConversation = async (conversationId: string) => {
    try {
      const { data } = await aiApi.getConversation(conversationId);
      setActiveConversationId(conversationId);
      const history = data.data.messages.map<TutorUiMessage>((m) => ({
        role: m.role,
        content: m.content,
      }));
      setMessages(
        history.length > 0
          ? history
          : [{ role: "assistant", content: GREETING }]
      );
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Could not load this conversation."));
    }
  };

  const newChat = () => {
    setActiveConversationId(null);
    setMessages([{ role: "assistant", content: GREETING }]);
    setInput("");
    setError("");
    setIsSending(false);
  };

  const deleteConversation = async (conversationId: string) => {
    const conversation = conversations.find((c) => c.id === conversationId);
    Alert.alert(
      "Delete conversation",
      `Delete "${conversation?.title ?? "this conversation"}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await aiApi.deleteConversation(conversationId);
              if (activeConversationId === conversationId) {
                newChat();
              }
              refreshConversations();
            } catch (err) {
              setError(getErrorMessage(err, "Could not delete the conversation."));
            }
          },
        },
      ]
    );
  };

  const handleSend = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || isSending) return;

    const payload = {
      conversationId: activeConversationId ?? undefined,
      messages: [{ role: "user" as const, content }],
    };

    setMessages((prev) => [
      ...prev,
      { role: "user", content },
      { role: "assistant", content: "", streaming: true },
    ]);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const { data } = await aiApi.chatWithTutor(payload);
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === "assistant" && last.streaming) {
          next[next.length - 1] = {
            role: "assistant",
            content: data.data.reply,
          };
        }
        return next;
      });
      if (data.data.conversationId) {
        setActiveConversationId(data.data.conversationId);
      }
      refreshConversations();
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      setError(getErrorMessage(err, "Could not reach the tutor. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  const toggleMic = async () => {
    if (speech.recognizing) {
      speech.stop();
      return;
    }
    if (speech.available === false) {
      setError(
        "Voice input isn't available in this build — build with `npx expo run:android` / `run:ios` to enable it."
      );
      return;
    }
    lastAppliedRef.current = "";
    const startError = await speech.start();
    if (startError) setError(startError);
  };

  const renderItem: ListRenderItem<TutorUiMessage> = ({ item }) => {
    const isUser = item.role === "user";
    return (
      <View style={[styles.row, isUser ? styles.rowUser : styles.rowTutor]}>
        {!isUser && <TutorAvatar />}
        <View
          style={[
            styles.bubble,
            isUser ? styles.bubbleUser : styles.bubbleTutor,
          ]}
        >
          {isUser ? (
            <Text style={styles.userText}>{item.content}</Text>
          ) : item.streaming && !item.content ? (
            <View style={styles.typingDots}>
              <View style={[styles.dot, styles.dot1]} />
              <View style={[styles.dot, styles.dot2]} />
              <View style={[styles.dot, styles.dot3]} />
            </View>
          ) : (
            <Text style={styles.tutorText}>
              <RichText text={item.content} />
            </Text>
          )}
        </View>
        {isUser && (
          <View style={[styles.avatar, styles.userAvatar]}>
            <Text style={styles.avatarText}>🧑</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={90}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.flex}>
              <Text style={styles.pageTitle}>AI Tutor</Text>
              <Text style={styles.pageSubtitle}>
                Your personal English coach.
                {user?.level
                  ? `  •  ${LEVEL_LABELS[user.level] ?? user.level} level`
                  : ""}
              </Text>
            </View>
            <Pressable onPress={() => setModalVisible(true)} style={styles.headerBtn} hitSlop={6}>
              <Text style={styles.headerBtnText}>🕘 History</Text>
            </Pressable>
            <Pressable onPress={newChat} style={styles.headerBtn} hitSlop={6}>
              <Text style={styles.headerBtnText}>➕ New</Text>
            </Pressable>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, index) => String(index)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: true })
          }
          ListFooterComponent={
            !hasConversation && !isSending ? (
              <View style={styles.promptsWrap}>
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Pressable
                    key={prompt}
                    onPress={() => handleSend(prompt)}
                    style={({ pressed }) => [
                      styles.promptChip,
                      pressed && styles.promptChipPressed,
                    ]}
                  >
                    <Text style={styles.promptText}>{prompt}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null
          }
        />

        {/* Input */}
        <View style={styles.inputWrap}>
          <View style={styles.inputBar}>
            <Pressable
              onPress={toggleMic}
              disabled={isSending}
              style={({ pressed }) => [
                styles.micBtn,
                speech.recognizing && styles.micBtnActive,
                pressed && styles.micBtnPressed,
              ]}
            >
              <Text style={speech.recognizing ? styles.micTextActive : styles.micText}>
                🎤
              </Text>
            </Pressable>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={
                speech.recognizing ? "Listening... speak now" : "Write in English..."
              }
              placeholderTextColor={colors.gray[400]}
              style={styles.input}
              multiline
              editable={!isSending}
            />
            <Pressable
              onPress={() => handleSend()}
              disabled={!input.trim() || isSending}
              style={({ pressed }) => [
                styles.sendBtn,
                (!input.trim() || isSending) && styles.sendBtnDisabled,
                pressed && styles.sendBtnPressed,
              ]}
            >
              <Text style={styles.sendText}>➤</Text>
            </Pressable>
          </View>
          <Text style={styles.inputHint}>
            Your tutor checks grammar, spelling &amp; phrasing, then asks a question to keep the conversation going. Chats are saved automatically.
          </Text>
        </View>
      </KeyboardAvoidingView>

      {/* History modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Conversations</Text>
              <Pressable onPress={() => setModalVisible(false)} hitSlop={8}>
                <Text style={styles.modalClose}>✕</Text>
              </Pressable>
            </View>
            <FlatList
              data={conversations}
              keyExtractor={(c) => c.id}
              contentContainerStyle={styles.modalList}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <Text style={styles.modalEmpty}>No conversations yet.</Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  style={({ pressed }) => [
                    styles.convItem,
                    pressed && styles.convItemPressed,
                  ]}
                  onPress={() => {
                    setModalVisible(false);
                    loadConversation(item.id);
                  }}
                >
                  <View style={styles.flex}>
                    <View style={styles.convTitleRow}>
                      <Text style={styles.convTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.convDate}>{formatDate(item.updatedAt)}</Text>
                    </View>
                    {item.lastMessage ? (
                      <Text style={styles.convLast} numberOfLines={1}>
                        {item.lastMessage}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => deleteConversation(item.id)}
                    hitSlop={8}
                    style={styles.convDelete}
                  >
                    <Text style={styles.convDeleteText}>🗑</Text>
                  </Pressable>
                </Pressable>
              )}
            />
            <View style={styles.modalFooter}>
              <Button
                title="New conversation"
                variant="secondary"
                fullWidth
                onPress={() => {
                  setModalVisible(false);
                  newChat();
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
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
  headerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: colors.gray[100],
  },
  headerBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.gray[600],
  },
  errorBanner: {
    backgroundColor: colors.danger[50],
    borderWidth: 1,
    borderColor: colors.danger[100],
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  errorBannerText: {
    color: colors.danger[600],
    fontSize: 13,
  },
  listContent: {
    paddingVertical: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 12,
  },
  rowUser: {
    justifyContent: "flex-end",
  },
  rowTutor: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "78%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: colors.primary[600],
    borderBottomRightRadius: 6,
  },
  bubbleTutor: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderBottomLeftRadius: 6,
  },
  userText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.white,
  },
  tutorText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.gray[800],
  },
  bold: {
    fontWeight: "700",
    color: colors.gray[900],
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatar: {
    backgroundColor: colors.gray[100],
  },
  avatarText: {
    fontSize: 15,
  },
  typingDots: {
    flexDirection: "row",
    gap: 4,
    paddingVertical: 2,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.gray[400],
  },
  dot1: { opacity: 0.4 },
  dot2: { opacity: 0.7 },
  dot3: { opacity: 1 },
  promptsWrap: {
    marginTop: 8,
    gap: 8,
  },
  promptChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    padding: 12,
  },
  promptChipPressed: {
    borderColor: colors.primary[400],
    backgroundColor: colors.primary[50],
  },
  promptText: {
    fontSize: 13,
    color: colors.gray[700],
  },
  inputWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[200],
    paddingTop: 10,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: 14,
    padding: 6,
  },
  micBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gray[50],
  },
  micBtnActive: {
    backgroundColor: colors.danger[50],
  },
  micBtnPressed: {
    opacity: 0.7,
  },
  micText: {
    fontSize: 16,
  },
  micTextActive: {
    fontSize: 16,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.gray[900],
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.primary[600],
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnPressed: {
    backgroundColor: colors.primary[700],
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sendText: {
    color: colors.white,
    fontSize: 16,
  },
  inputHint: {
    marginTop: 6,
    fontSize: 11,
    color: colors.gray[400],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(17, 24, 39, 0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
    maxHeight: "75%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gray[900],
  },
  modalClose: {
    fontSize: 18,
    color: colors.gray[500],
    fontWeight: "600",
  },
  modalList: {
    paddingBottom: 8,
  },
  modalEmpty: {
    textAlign: "center",
    color: colors.gray[400],
    paddingVertical: 24,
    fontSize: 14,
  },
  convItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  convItemPressed: {
    backgroundColor: colors.gray[50],
  },
  convTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  convTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[800],
  },
  convDate: {
    fontSize: 11,
    color: colors.gray[400],
  },
  convLast: {
    marginTop: 2,
    fontSize: 12,
    color: colors.gray[500],
  },
  convDelete: {
    padding: 6,
  },
  convDeleteText: {
    fontSize: 15,
  },
  modalFooter: {
    marginTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[200],
    paddingTop: 14,
  },
});
