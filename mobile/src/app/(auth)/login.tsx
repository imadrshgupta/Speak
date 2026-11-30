import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/error";
import Screen from "../../components/ui/Screen";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import GoogleLoginButton from "../../components/GoogleLoginButton";
import { colors } from "../../theme/colors";

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      newErrors.email = "Enter a valid email address";
    if (!password) newErrors.password = "Password is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    setServerError("");
    try {
      await login({ email: email.trim(), password });
      router.replace("/(tabs)");
    } catch (err) {
      setServerError(getErrorMessage(err, "Login failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>🎙️</Text>
        </View>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to continue practicing</Text>
      </View>

      {serverError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{serverError}</Text>
        </View>
      ) : null}

      <View style={styles.form}>
        <Input
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setErrors((e) => ({ ...e, email: undefined }));
            setServerError("");
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />

        <Input
          label="Password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setErrors((e) => ({ ...e, password: undefined }));
            setServerError("");
          }}
          placeholder="Enter your password"
          secureTextEntry
          error={errors.password}
          onSubmitEditing={handleSubmit}
        />

        <View style={styles.forgotRow}>
          <Link href="/forgot-password" style={styles.forgotLink}>
            Forgot password?
          </Link>
        </View>

        <Button
          title={isLoading ? "Signing in…" : "Sign In"}
          onPress={handleSubmit}
          isLoading={isLoading}
          size="lg"
          fullWidth
        />

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.divider} />
        </View>

        <GoogleLoginButton />

        <Text style={styles.footerText}>
          Don&apos;t have an account?{" "}
          <Link href="/register" style={styles.link}>
            Sign up free
          </Link>
        </Text>
      </View>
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
    fontSize: 32,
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
  form: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  forgotRow: {
    alignItems: "flex-end",
    marginBottom: 16,
    marginTop: -6,
  },
  forgotLink: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.primary[600],
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 20,
  },
  divider: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray[200],
  },
  dividerText: {
    fontSize: 12,
    color: colors.gray[400],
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
