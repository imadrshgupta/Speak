import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import { LEVELS, COMMON_GOALS } from "../../utils/constants";
import { getLevelLabel } from "../../utils/helpers";
import { authApi } from "../../api/auth.api";

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();

  // Profile form state
  const [form, setForm] = useState({
    name: user?.name || "",
    goal: user?.goal || "",
    level: user?.level || "BEGINNER",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Change password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setMessage("");
    setError("");
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Name is required");
      return;
    }

    setIsLoading(true);
    setError("");
    setMessage("");

    try {
      await updateProfile({
        name: form.name,
        goal: form.goal,
        level: form.level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
      });
      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update profile. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    setPasswordErrors((prev) => ({ ...prev, [name]: "" }));
    setPasswordError("");
    setPasswordMessage("");
  };

  const validatePasswordForm = () => {
    const errors: Record<string, string> = {};
    if (!passwordForm.currentPassword)
      errors.currentPassword = "Current password is required";
    if (!passwordForm.newPassword)
      errors.newPassword = "New password is required";
    else if (passwordForm.newPassword.length < 6)
      errors.newPassword = "Password must be at least 6 characters";
    if (passwordForm.newPassword !== passwordForm.confirmPassword)
      errors.confirmPassword = "Passwords do not match";
    if (
      passwordForm.currentPassword &&
      passwordForm.currentPassword === passwordForm.newPassword
    )
      errors.newPassword = "New password must differ from current password";
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePasswordForm()) return;

    setIsChangingPassword(true);
    setPasswordError("");
    setPasswordMessage("");

    try {
      await authApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordMessage("Password changed successfully!");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setShowPasswordForm(false);
    } catch (err) {
      setPasswordError(getErrorMessage(err, "Failed to change password. Please try again."));
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
        <p className="text-gray-500 mt-1">
          Manage your account information and learning preferences
        </p>
      </div>

      {/* Profile Overview */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-2xl font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-gray-900">
              {user?.name || "User"}
            </h2>
            <p className="text-sm text-gray-500">
              {user?.email} · {getLevelLabel(user?.level || "BEGINNER")}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowPasswordForm(!showPasswordForm)}
          >
            {showPasswordForm ? "Cancel" : "Change Password"}
          </Button>
        </div>
      </div>

      {/* Change Password Section */}
      {showPasswordForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 animate-slide-up">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Change Password
          </h2>

          {passwordMessage && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-600">
              {passwordMessage}
            </div>
          )}

          {passwordError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {passwordError}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <Input
              label="Current Password"
              name="currentPassword"
              type="password"
              placeholder="Enter current password"
              value={passwordForm.currentPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.currentPassword}
            />

            <Input
              label="New Password"
              name="newPassword"
              type="password"
              placeholder="At least 6 characters"
              value={passwordForm.newPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.newPassword}
            />

            <Input
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              placeholder="Repeat new password"
              value={passwordForm.confirmPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.confirmPassword}
            />

            <Button type="submit" isLoading={isChangingPassword}>
              Update Password
            </Button>
          </form>
        </div>
      )}

      {/* Edit Profile Form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Edit Information
        </h2>

        {message && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-600">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <Input
            label="Full Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            error={error}
          />

          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              type="email"
              value={user?.email || ""}
              disabled
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400">Email cannot be changed</p>
          </div>

          <Select
            label="English Level"
            name="level"
            options={LEVELS}
            value={form.level}
            onChange={handleChange}
          />

          <Select
            label="Learning Goal"
            name="goal"
            options={COMMON_GOALS.map((g) => ({ value: g, label: g }))}
            value={form.goal}
            onChange={handleChange}
          />

          <div className="pt-2">
            <Button type="submit" isLoading={isLoading}>
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
