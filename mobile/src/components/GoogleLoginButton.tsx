import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import {
  GOOGLE_CLIENT_ID,
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID,
} from "../lib/constants";
import { getErrorMessage } from "../lib/error";
import { colors } from "../theme/colors";

// Required by expo-auth-session on web; harmless on native.
WebBrowser.maybeCompleteAuthSession();

const configured = !!GOOGLE_CLIENT_ID;

/**
 * Google sign-in using an ID token, which the backend verifies on
 * POST /api/v1/auth/google. If no client ID is configured the button renders
 * as a graceful "coming soon" fallback (same behaviour as the web app).
 */
export default function GoogleLoginButton() {
  // Only mount the hook-bearing subcomponent when a client ID exists, so the
  // expo-auth-session hook never runs with `clientId: undefined`.
  if (!configured) {
    return (
      <View>
        <Pressable disabled style={[styles.button, styles.buttonDisabled]}>
          <GoogleIcon />
          <Text style={styles.text}>Continue with Google</Text>
        </Pressable>
        <Text style={styles.note}>
          Google sign-in coming soon — set{" "}
          <Text style={styles.code}>EXPO_PUBLIC_GOOGLE_CLIENT_ID</Text> in
          mobile/.env to enable it.
        </Text>
      </View>
    );
  }
  return <ConfiguredGoogleButton />;
}

function ConfiguredGoogleButton() {
  const { googleLogin } = useAuth();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: GOOGLE_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    selectAccount: true,
  });

  // React to the auth-session result (external system). The IIFE awaits first
  // so state updates run asynchronously, keeping them out of the synchronous
  // effect phase (react-hooks/set-state-in-effect).
  useEffect(() => {
    if (!response) return;
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      if (response?.type === "error") {
        setError("Google sign-in was cancelled or could not complete.");
        return;
      }
      if (response?.type !== "success") return;

      const idToken = response.params?.id_token;
      if (!idToken) {
        setError("Google sign-in failed. No ID token returned.");
        return;
      }
      setIsSubmitting(true);
      setError("");
      try {
        await googleLogin(idToken);
        router.replace("/(tabs)");
      } catch (err) {
        setError(
          getErrorMessage(err, "Google sign-in failed. Please try again.")
        );
      } finally {
        setIsSubmitting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [response, googleLogin, router]);

  const handlePress = useCallback(() => {
    setError("");
    promptAsync().catch((err) => {
      setError(getErrorMessage(err, "Google sign-in could not be opened."));
    });
  }, [promptAsync]);

  return (
    <View>
      <Pressable
        onPress={handlePress}
        disabled={isSubmitting || !request}
        style={({ pressed }) => [
          styles.button,
          (pressed && !isSubmitting && request) && styles.buttonPressed,
          (!request || isSubmitting) && styles.buttonDisabled,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color={colors.gray[600]} />
        ) : (
          <>
            <GoogleIcon />
            <Text style={styles.text}>Continue with Google</Text>
          </>
        )}
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function GoogleIcon() {
  return (
    <View style={styles.iconWrapper}>
      <Text style={styles.iconText}>G</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gray[300],
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    backgroundColor: colors.gray[50],
  },
  iconWrapper: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary[600],
  },
  text: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[700],
  },
  error: {
    marginTop: 10,
    textAlign: "center",
    fontSize: 12,
    color: colors.danger[600],
  },
  note: {
    marginTop: 10,
    textAlign: "center",
    fontSize: 12,
    color: colors.gray[400],
  },
  code: {
    fontFamily: "monospace",
    color: colors.gray[500],
  },
});
