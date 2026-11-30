import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { authApi } from "../../api/auth.api";
import { getErrorMessage } from "../../lib/error";
import { LEVELS, COMMON_GOALS } from "../../lib/constants";
import { getLevelLabel, resolveMediaUrl } from "../../lib/helpers";
import Screen from "../../components/ui/Screen";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { colors } from "../../theme/colors";

export default function ProfileScreen() {
  const { user, updateProfile, updateProfilePhoto, logout } = useAuth();
  const router = useRouter();

  // Edit profile form
  const [name, setName] = useState(user?.name || "");
  const [goal, setGoal] = useState(user?.goal || "");
  const [level, setLevel] = useState(user?.level || "BEGINNER");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Photo upload
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Change password
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handlePhotoPick = useCallback(async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Allow photo access to set a profile picture.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      // Convert to JPEG so it always passes the server's whitelist
      const processed = await manipulateAsync(asset.uri, [], {
        compress: 0.85,
        format: SaveFormat.JPEG,
      });

      setIsUploadingPhoto(true);
      setError("");
      setMessage("");

      await updateProfilePhoto({
        uri: processed.uri,
        name: "avatar.jpg",
        type: "image/jpeg",
      });
      setMessage("Profile photo updated successfully!");
    } catch (err) {
      setError(
        getErrorMessage(err, "Failed to update profile photo. Please try again.")
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  }, [updateProfilePhoto]);

  const handleProfileSubmit = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      await updateProfile({
        name: name.trim(),
        goal,
        level: level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
      });
      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update profile. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const validatePassword = () => {
    const errors: Record<string, string> = {};
    if (!currentPassword) errors.currentPassword = "Current password is required";
    if (!newPassword) errors.newPassword = "New password is required";
    else if (newPassword.length < 6)
      errors.newPassword = "Password must be at least 6 characters";
    if (newPassword !== confirmPassword)
      errors.confirmPassword = "Passwords do not match";
    if (currentPassword && currentPassword === newPassword)
      errors.newPassword = "New password must differ from current password";
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async () => {
    if (!validatePassword()) return;
    setIsChangingPassword(true);
    setPasswordError("");
    setPasswordMessage("");
    try {
      await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setPasswordMessage("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
    } catch (err) {
      setPasswordError(getErrorMessage(err, "Failed to change password."));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = useCallback(() => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  }, [logout, router]);

  const avatarUrl = resolveMediaUrl(user?.avatar);

  return (
    <Screen scroll={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>Profile Settings</Text>
        <Text style={styles.pageSubtitle}>
          Manage your account information and learning preferences
        </Text>

        {/* Profile overview */}
        <Card style={styles.card}>
          <View style={styles.profileRow}>
            <Pressable onPress={handlePhotoPick} disabled={isUploadingPhoto}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                  </Text>
                </View>
              )}
              <View style={styles.avatarEdit}>
                {isUploadingPhoto ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.avatarEditText}>✎</Text>
                )}
              </View>
            </Pressable>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.name || "User"}
              </Text>
              <Text style={styles.profileMeta} numberOfLines={1}>
                {user?.email} · {getLevelLabel(user?.level || "BEGINNER")}
              </Text>
              {message ? <Text style={styles.successText}>{message}</Text> : null}
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </View>
            <Button
              title={showPasswordForm ? "Cancel" : "Change Password"}
              variant="secondary"
              size="sm"
              onPress={() => setShowPasswordForm((v) => !v)}
            />
          </View>
        </Card>

        {/* Change password */}
        {showPasswordForm && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Change Password</Text>
            {passwordMessage ? (
              <View style={styles.successBanner}>
                <Text style={styles.successBannerText}>{passwordMessage}</Text>
              </View>
            ) : null}
            {passwordError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{passwordError}</Text>
              </View>
            ) : null}
            <Input
              label="Current Password"
              value={currentPassword}
              onChangeText={(t) => {
                setCurrentPassword(t);
                setPasswordErrors((e) => ({ ...e, currentPassword: "" }));
                setPasswordError("");
              }}
              secureTextEntry
              error={passwordErrors.currentPassword}
            />
            <Input
              label="New Password"
              value={newPassword}
              onChangeText={(t) => {
                setNewPassword(t);
                setPasswordErrors((e) => ({ ...e, newPassword: "" }));
              }}
              placeholder="At least 6 characters"
              secureTextEntry
              error={passwordErrors.newPassword}
            />
            <Input
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={(t) => {
                setConfirmPassword(t);
                setPasswordErrors((e) => ({ ...e, confirmPassword: "" }));
              }}
              placeholder="Repeat new password"
              secureTextEntry
              error={passwordErrors.confirmPassword}
            />
            <Button
              title={isChangingPassword ? "Updating..." : "Update Password"}
              onPress={handlePasswordSubmit}
              isLoading={isChangingPassword}
              fullWidth
            />
          </Card>
        )}

        {/* Edit profile */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Edit Information</Text>
          <Input
            label="Full Name"
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError("");
              setMessage("");
            }}
            autoCapitalize="words"
            error={error}
          />
          <View style={styles.emailWrap}>
            <Text style={styles.inputLabel}>Email</Text>
            <View style={styles.emailBox}>
              <Text style={styles.emailText}>{user?.email}</Text>
            </View>
            <Text style={styles.emailHint}>Email cannot be changed</Text>
          </View>
          <Select
            label="English Level"
            options={LEVELS}
            value={level}
            onSelect={(v) =>
              setLevel(v as "BEGINNER" | "INTERMEDIATE" | "ADVANCED")
            }
          />
          <Select
            label="Learning Goal"
            options={COMMON_GOALS.map((g) => ({ value: g, label: g }))}
            value={goal}
            onSelect={setGoal}
          />
          <Button
            title={isSaving ? "Saving..." : "Save Changes"}
            onPress={handleProfileSubmit}
            isLoading={isSaving}
            fullWidth
          />
        </Card>

        <Button title="Sign Out" variant="danger" onPress={handleLogout} fullWidth />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 40,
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
    marginBottom: 20,
  },
  card: {
    marginBottom: 16,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.primary[700],
  },
  avatarEdit: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary[600],
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarEditText: {
    fontSize: 12,
    color: colors.white,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.gray[900],
  },
  profileMeta: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 2,
  },
  successText: {
    marginTop: 6,
    fontSize: 12,
    color: colors.success[600],
  },
  errorText: {
    marginTop: 6,
    fontSize: 12,
    color: colors.danger[500],
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.gray[900],
    marginBottom: 12,
  },
  successBanner: {
    backgroundColor: colors.success[50],
    borderWidth: 1,
    borderColor: colors.success[100],
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  successBannerText: {
    color: colors.success[700],
    fontSize: 13,
  },
  errorBanner: {
    backgroundColor: colors.danger[50],
    borderWidth: 1,
    borderColor: colors.danger[100],
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: {
    color: colors.danger[600],
    fontSize: 13,
  },
  emailWrap: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.gray[700],
    marginBottom: 6,
  },
  emailBox: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gray[300],
    backgroundColor: colors.gray[50],
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  emailText: {
    fontSize: 15,
    color: colors.gray[500],
  },
  emailHint: {
    marginTop: 4,
    fontSize: 11,
    color: colors.gray[400],
  },
});
