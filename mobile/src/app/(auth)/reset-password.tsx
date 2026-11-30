import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { authApi } from "../../api/auth.api";
import { getErrorMessage } from "../../lib/error";
import Screen from "../../components/ui/Screen";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { colors } from "../../theme/colors";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();

  const [formToken, setFormToken] = useState(token ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formToken.trim()) newErrors.token = "Reset token is required";
    if (!password) newErrors.password = "New password is required";
    else if (password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
    if (password !== confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    setServerError("");
    try {
      await authApi.resetPassword({
        token: formToken.trim(),
        password,
      });
      setIsSuccess(true);
      setTimeout(() => router.replace("/login"), 2000);
    } catch (err) {
      setServerError(
        getErrorMessage(err, "Password reset failed. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <Screen contentContainerStyle={styles.content}>
        <View style={styles.form}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Password Reset Successful!</Text>
          <Text style={styles.successText}>Redirecting you to login...</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>🔒</Text>
        </View>
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>Enter your new password</Text>
      </View>

      <View style={styles.form}>
        {serverError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{serverError}</Text>
          </View>
        ) : null}

        <Input
          label="Reset Token"
          value={formToken}
          onChangeText={(t) => {
            setFormToken(t);
            setErrors((e) => ({ ...e, token: "" }));
            setServerError("");
          }}
          autoCapitalize="none"
          error={errors.token}
        />

        <Input
          label="New Password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setErrors((e) => ({ ...e, password: "" }));
          }}
          placeholder="At least 6 characters"
          secureTextEntry
          error={errors.password}
        />

        <Input
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={(t) => {
            setConfirmPassword(t);
            setErrors((e) => ({ ...e, confirmPassword: "" }));
          }}
          placeholder="Repeat your password"
          secureTextEntry
          error={errors.confirmPassword}
        />

        <Button
          title={isLoading ? "Resetting…" : "Reset Password"}
          onPress={handleSubmit}
          isLoading={isLoading}
          size="lg"
          fullWidth
        />
      </View>

      <Text style={styles.footerText}>
        <Link href="/login" style={styles.link}>
          Back to Sign In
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
  successIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.success[100],
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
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
    textAlign: "center",
  },
  successText: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: "center",
    marginTop: 8,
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
