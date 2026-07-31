import { useCallback, useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { speakingApi } from "../../api/speaking.api";
import { aiApi } from "../../api/ai.api";
import { getErrorMessage } from "../../lib/error";
import { SUGGESTED_TOPICS } from "../../lib/constants";
import { useSpeechRecognition } from "../../hooks/useSpeechRecognition";
import { useTimer } from "../../hooks/useTimer";
import { formatDuration } from "../../lib/helpers";
import Screen from "../../components/ui/Screen";
import Button from "../../components/ui/Button";
import Loader from "../../components/ui/Loader";
import type { Topic } from "../../types/ai.types";
import { colors } from "../../theme/colors";

type Step = "topic" | "recording" | "processing" | "done";

export default function PracticeScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("topic");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [aiTopics, setAiTopics] = useState<Topic[]>([]);
  const [transcript, setTranscript] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [manualRecording, setManualRecording] = useState(false);

  const speech = useSpeechRecognition();
  const timer = useTimer();

  // Manual mode when speech recognition isn't available (e.g. Expo Go)
  const checkingSpeech = speech.available === null;
  const manualMode = speech.available === false;
  const isRecording = manualMode ? manualRecording : speech.recognizing;

  // Load AI-generated topics
  useEffect(() => {
    aiApi
      .generateTopics()
      .then((res) => {
        if (res.data.data) setAiTopics(res.data.data);
      })
      .catch(() => {
        // Non-critical feature
      });
  }, []);

  const userEditedRef = useRef(false);

  // Keep the visible transcript in sync with speech results, but never clobber
  // manual edits the user makes in the (editable) transcript box.
  useEffect(() => {
    if (speech.transcript && !userEditedRef.current) {
      setTranscript(speech.transcript);
    }
  }, [speech.transcript]);

  const startRecording = useCallback(async () => {
    setError("");
    // Don't start until we know whether speech recognition is available,
    // otherwise users can land on a recording screen that can't capture audio.
    if (checkingSpeech) {
      setError("Checking speech recognition availability…");
      return;
    }
    // A fresh recording starts with a clean transcript and re-enables the
    // speech→transcript sync (it was disabled after the user manually edited).
    userEditedRef.current = false;
    setTranscript("");

    if (manualMode) {
      // Manual mode: no native recording — start the timer so users can
      // "practice" while typing their response.
      setManualRecording(true);
      timer.start();
      setStep("recording");
      return;
    }
    const startError = await speech.start();
    // If permission was denied, stay on the topic step instead of advancing
    // to a recording screen that can't record.
    if (startError) {
      setError(startError);
      return;
    }
    timer.start();
    setStep("recording");
  }, [checkingSpeech, manualMode, speech, timer]);

  const stopRecording = useCallback(() => {
    if (manualMode) {
      setManualRecording(false);
    } else {
      speech.stop();
    }
    timer.stop();
    // Note: interim text is flushed inside the speech hook's stop() so we don't
    // double-append here.
  }, [speech, timer]);

  const changeTopic = useCallback(() => {
    stopRecording();
    timer.reset();
    setStep("topic");
    setTranscript("");
    setError("");
  }, [stopRecording, timer]);

  const handleSubmitSession = async () => {
    const topic = selectedTopic === "custom" ? customTopic : selectedTopic;
    if (!topic) {
      setError("Please select or enter a topic");
      return;
    }
    const text = transcript.trim();
    if (!text) {
      setError("Please speak or type something before submitting");
      return;
    }

    const elapsedSeconds = timer.seconds;
    if (!manualMode && elapsedSeconds < 60) {
      setError("Please speak for at least 1 minute");
      return;
    }
    // Manual mode: count duration as at least 1 minute
    const minutes = Math.max(1, Math.floor(elapsedSeconds / 60) || 1);

    setStep("processing");
    setError("");

    try {
      // Create the session
      const { data } = await speakingApi.createSession({
        topic,
        transcript: text,
        duration: minutes,
      });

      setSessionId(data.data.id);

      // Analyze with AI
      setIsAnalyzing(true);
      await aiApi.analyzeSession(data.data.id);
      setIsAnalyzing(false);

      setStep("done");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save session. Please try again."));
      setStep("recording");
    }
  };

  const resetPractice = () => {
    speech.reset();
    timer.reset();
    userEditedRef.current = false;
    setManualRecording(false);
    setStep("topic");
    setSelectedTopic("");
    setCustomTopic("");
    setTranscript("");
    setError("");
    setIsAnalyzing(false);
  };

  // ── Topic selection ─────────────────────────────────────────────────────────
  if (step === "topic") {
    return (
      <Screen>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Practice Speaking</Text>
          <Text style={styles.pageSubtitle}>
            Choose a topic and start speaking. Your speech will be transcribed and analyzed.
          </Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Choose a Topic</Text>
          <View style={styles.topicGrid}>
            {SUGGESTED_TOPICS.map((topic) => (
              <Pressable
                key={topic}
                onPress={() => {
                  if (checkingSpeech) return;
                  setSelectedTopic(topic);
                  startRecording();
                }}
                style={styles.topicItem}
              >
                <Text style={styles.topicText}>{topic}</Text>
              </Pressable>
            ))}
          </View>

          {aiTopics.length > 0 && (
            <>
              <Text style={styles.aiLabel}>AI Recommended Topics</Text>
              <View style={styles.topicGrid}>
                {aiTopics.map((t, i) => (
                  <Pressable
                    key={i}
                    onPress={() => {
                      if (checkingSpeech) return;
                      setSelectedTopic(t.topic);
                      startRecording();
                    }}
                    style={styles.topicItem}
                  >
                    <Text style={styles.topicText}>{t.topic}</Text>
                    {!!t.description && (
                      <Text style={styles.topicDesc} numberOfLines={2}>
                        {t.description}
                      </Text>
                    )}
                  </Pressable>
                ))}
              </View>
            </>
          )}

          <View style={styles.customWrap}>
            <Text style={styles.customLabel}>Or type a custom topic</Text>
            <View style={styles.customRow}>
              <TextInput
                value={customTopic}
                onChangeText={setCustomTopic}
                placeholder="Enter your own topic..."
                placeholderTextColor={colors.gray[400]}
                style={styles.customInput}
              />
              <Button
                title="Start"
                disabled={!customTopic.trim() || checkingSpeech}
                onPress={() => {
                  if (customTopic.trim() && !checkingSpeech) {
                    setSelectedTopic("custom");
                    startRecording();
                  }
                }}
              />
            </View>
          </View>

          {manualMode && (
            <View style={styles.manualNotice}>
              <Text style={styles.manualNoticeText}>
                ℹ️ Speech recognition isn't available in this build — you'll type
                your response instead. Build with `npx expo run:android` /
                `run:ios` to enable voice recording.
              </Text>
            </View>
          )}
        </View>
      </Screen>
    );
  }

  // ── Processing ──────────────────────────────────────────────────────────────
  if (step === "processing") {
    return (
      <Screen>
        <View style={styles.centerWrap}>
          <Loader
            size="large"
            text={
              isAnalyzing
                ? "AI is analyzing your speech..."
                : "Saving your session..."
            }
          />
          <Text style={styles.processingHint}>
            {isAnalyzing
              ? "Evaluating your grammar, vocabulary, and fluency."
              : "Please wait while we process your recording."}
          </Text>
        </View>
      </Screen>
    );
  }

  // ── Done ────────────────────────────────────────────────────────────────────
  if (step === "done") {
    return (
      <Screen>
        <View style={styles.centerWrap}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Session Complete!</Text>
          <Text style={styles.successSubtitle}>
            Your session has been analyzed. View your detailed feedback now.
          </Text>
          <View style={styles.doneButtons}>
            <Button title="Practice Again" variant="secondary" onPress={resetPractice} />
            <Button
              title="View Feedback"
              onPress={() => router.push(`/session/${sessionId}`)}
            />
          </View>
        </View>
      </Screen>
    );
  }

  // ── Recording ───────────────────────────────────────────────────────────────
  const topicLabel = selectedTopic === "custom" ? customTopic : selectedTopic;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.recHeaderRow}>
            <View style={styles.recHeaderText}>
              <Text style={styles.pageTitle}>Recording</Text>
              <Text style={styles.pageSubtitle}>
                Topic: <Text style={styles.topicInline}>{topicLabel}</Text>
              </Text>
            </View>
            <View style={styles.timerBox}>
              {isRecording && (
                <View style={styles.recordingPill}>
                  <View style={styles.recordingDot} />
                  <Text style={styles.recordingText}>REC</Text>
                </View>
              )}
              <Text style={styles.timerText}>{formatDuration(timer.seconds)}</Text>
            </View>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.controls}>
            {!manualMode && (
              <>
                {!isRecording ? (
                  <Button title="▶ Start Recording" onPress={startRecording} size="lg" />
                ) : (
                  <Button title="⏹ Stop Recording" variant="danger" onPress={stopRecording} size="lg" />
                )}
                <Button
                  title="Change Topic"
                  variant="secondary"
                  onPress={changeTopic}
                  disabled={isRecording}
                />
              </>
            )}
            {manualMode && (
              <>
                <Button
                  title={isRecording ? "Stop (Finished)" : "Start Timer"}
                  variant={isRecording ? "danger" : "primary"}
                  onPress={isRecording ? stopRecording : startRecording}
                  size="lg"
                />
                <Button title="Change Topic" variant="secondary" onPress={changeTopic} />
              </>
            )}
            {checkingSpeech && (
              <Text style={styles.checkingText}>Checking speech recognition…</Text>
            )}
          </View>

          <Text style={styles.transcriptLabel}>Transcript</Text>
          <TextInput
            value={transcript}
            onChangeText={(t) => {
              userEditedRef.current = true;
              setTranscript(t);
            }}
            placeholder={
              manualMode
                ? "Type what you said here..."
                : "Speak now... Your words will appear here."
            }
            placeholderTextColor={colors.gray[400]}
            multiline
            style={styles.transcriptInput}
            editable={!isRecording || manualMode}
          />
          {!manualMode && isRecording && speech.interimTranscript ? (
            <Text style={styles.interimText}>{speech.interimTranscript}</Text>
          ) : null}
          {!manualMode && speech.error ? (
            <Text style={styles.errorText}>{speech.error}</Text>
          ) : null}
          {!isRecording && transcript.trim() && (
            <View style={styles.submitWrap}>
              <Button
                title="Submit & Get AI Analysis"
                onPress={handleSubmitSession}
                size="lg"
                fullWidth
              />
            </View>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.gray[900],
  },
  pageSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: colors.gray[500],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gray[200],
    padding: 18,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 14,
  },
  topicGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 6,
  },
  topicItem: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 10,
    padding: 12,
  },
  topicText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.gray[800],
  },
  topicDesc: {
    fontSize: 11,
    color: colors.gray[500],
    marginTop: 4,
  },
  aiLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 10,
  },
  customWrap: {
    marginTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[200],
    paddingTop: 16,
  },
  customLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.gray[700],
    marginBottom: 8,
  },
  customRow: {
    flexDirection: "row",
    gap: 10,
  },
  customInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.gray[900],
    backgroundColor: colors.white,
  },
  manualNotice: {
    marginTop: 16,
    backgroundColor: colors.primary[50],
    borderWidth: 1,
    borderColor: colors.primary[100],
    borderRadius: 10,
    padding: 12,
  },
  manualNoticeText: {
    fontSize: 12,
    color: colors.primary[800],
    lineHeight: 17,
  },
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  processingHint: {
    marginTop: 12,
    fontSize: 13,
    color: colors.gray[400],
    textAlign: "center",
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.success[100],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  successIconText: {
    fontSize: 30,
    color: colors.success[600],
    fontWeight: "700",
  },
  successTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.gray[900],
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: "center",
    marginBottom: 28,
  },
  doneButtons: {
    flexDirection: "row",
    gap: 12,
  },
  recHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  recHeaderText: {
    flex: 1,
  },
  timerBox: {
    alignItems: "flex-end",
  },
  recordingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.danger[50],
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 4,
  },
  recordingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.danger[500],
  },
  recordingText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.danger[600],
  },
  timerText: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gray[700],
    fontVariant: ["tabular-nums"],
  },
  topicInline: {
    fontWeight: "600",
    color: colors.gray[800],
  },
  errorBanner: {
    backgroundColor: colors.danger[50],
    borderWidth: 1,
    borderColor: colors.danger[100],
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    color: colors.danger[600],
    fontSize: 13,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12,
    color: colors.danger[600],
  },
  checkingText: {
    marginTop: 8,
    fontSize: 12,
    color: colors.gray[500],
  },
  controls: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  transcriptLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  transcriptInput: {
    minHeight: 140,
    maxHeight: 260,
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    padding: 14,
    fontSize: 14,
    color: colors.gray[800],
    textAlignVertical: "top",
    lineHeight: 20,
  },
  interimText: {
    marginTop: 8,
    fontSize: 13,
    fontStyle: "italic",
    color: colors.primary[600],
  },
  submitWrap: {
    marginTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[200],
    paddingTop: 18,
  },
});
