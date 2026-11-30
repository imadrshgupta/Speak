import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { authApi } from "../../api/auth.api";
import { getErrorMessage } from "../../lib/error";
import Screen from "../../components/ui/Screen";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { colors } from "../../theme/colors";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [resetToken, setResetToken] = useState("");

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const { data } = await authApi.forgotPassword({ email: email.trim() });
      setResetToken(data.data.resetToken);
      setIsSuccess(true);
    } catch (err) {
      setError(getErrorMessage(err, "Something went wrong. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>🔑</Text>
        </View>
        <Text style={styles.title}>Forgot Password</Text>
        <Text style={styles.subtitle}>Enter your email to reset your password</Text>
      </View>

      <View style={styles.form}>
        {isSuccess ? (
          <View style={styles.successWrap}>
            <View style={styles.successIcon}>
              <Text style={styles.successIconText}>✓</Text>
            </View>
            <Text style={styles.successTitle}>Reset Token Generated</Text>
            <Text style={styles.successText}>
              Use this token to reset your password (valid for 15 minutes):
            </Text>
            <View style={styles.tokenBox}>
              <Text selectable style={styles.tokenText}>
                {resetToken}
              </Text>
            </View>
            <Button
              title="Reset My Password →"
              onPress={() =>
                router.push({ pathname: "/reset-password", params: { token: resetToken } })
              }
              size="lg"
              fullWidth
            />
          </View>
        ) : (
          <>
            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}
            <Input
              label="Email"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setError("");
              }}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={error}
            />
            <Button
              title={isLoading ? "Sending…" : "Send Reset Token"}
              onPress={handleSubmit}
              isLoading={isLoading}
              size="lg"
              fullWidth
            />
          </>
        )}
      </View>

      <Text style={styles.footerText}>
        Remember your password?{" "}
        <Link href="/login" style={styles.link}>
          Sign in
        </Link>
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    maxWidth: 420,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 28,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.primary[600],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoText: {
    fontSize: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.gray[900],
  },
  subtitle: {
    marginTop: 6,
    fontSize: 15,
    color: colors.gray[500],
  },
  form: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.gray[200],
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
    fontSize: 14,
  },
  successWrap: {
    alignItems: "center",
  },
  successIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.success[100],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  successIconText: {
    fontSize: 24,
    color: colors.success[600],
    fontWeight: "700",
  },
  successTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 8,
  },
  successText: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: "center",
    marginBottom: 14,
  },
  tokenBox: {
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    padding: 12,
    marginBottom: 18,
    width: "100%",
  },
  tokenText: {
    fontSize: 12,
    color: colors.gray[800],
    fontFamily: "monospace",
  },
  footerText: {
    marginTop: 20,
    textAlign: "center",
    fontSize: 14,
    color: colors.gray[500],
  },
  link: {
    color: colors.primary[600],
    fontWeight: "600",
  },
});
