import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/error";
import { LEVELS, COMMON_GOALS } from "../../lib/constants";
import Screen from "../../components/ui/Screen";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Button from "../../components/ui/Button";
import GoogleLoginButton from "../../components/GoogleLoginButton";
import { colors } from "../../theme/colors";

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [level, setLevel] = useState("BEGINNER");
  const [goal, setGoal] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Name is required";
    if (!email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      newErrors.email = "Enter a valid email address";
    if (!password) newErrors.password = "Password is required";
    else if (password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
    if (password !== confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";
    if (!goal) newErrors.goal = "Please select a goal";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    setServerError("");
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        level: level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
        goal,
      });
      router.replace("/(tabs)");
    } catch (err) {
      setServerError(
        getErrorMessage(err, "Registration failed. Please try again.")
      );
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
        <Text style={styles.title}>Get Started</Text>
        <Text style={styles.subtitle}>Create your account to begin</Text>
      </View>

      {serverError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{serverError}</Text>
        </View>
      ) : null}

      <View style={styles.form}>
        <Input
          label="Full Name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setErrors((e) => ({ ...e, name: "" }));
            setServerError("");
          }}
          placeholder="John Doe"
          autoCapitalize="words"
          error={errors.name}
        />

        <Input
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setErrors((e) => ({ ...e, email: "" }));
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

        <Select
          label="Your Level"
          options={LEVELS}
          value={level}
          onSelect={(v) => {
            setLevel(v);
            setErrors((e) => ({ ...e, level: "" }));
          }}
        />

        <Select
          label="Learning Goal"
          options={COMMON_GOALS.map((g) => ({ value: g, label: g }))}
          value={goal}
          onSelect={(v) => {
            setGoal(v);
            setErrors((e) => ({ ...e, goal: "" }));
          }}
          placeholder="Select your goal"
          error={errors.goal}
        />

        <View style={styles.buttonWrap}>
          <Button
            title={isLoading ? "Creating account…" : "Create Account"}
            onPress={handleSubmit}
            isLoading={isLoading}
            size="lg"
            fullWidth
          />
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.divider} />
        </View>

        <GoogleLoginButton />

        <Text style={styles.footerText}>
          Already have an account?{" "}
          <Link href="/login" style={styles.link}>
            Sign in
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
    paddingVertical: 32,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.primary[600],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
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
  buttonWrap: {
    marginTop: 4,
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
    marginTop: 4,
    textAlign: "center",
    fontSize: 14,
    color: colors.gray[500],
  },
  link: {
    color: colors.primary[600],
    fontWeight: "600",
  },
});
