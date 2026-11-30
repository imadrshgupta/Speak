import { Redirect, Stack } from "expo-router";
import Loader from "../../components/ui/Loader";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme/colors";

export default function AuthLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <Loader fullPage text="Loading..." />;
  }

  // Already signed in — send them to the app
  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.gray[50] },
      }}
    />
  );
}
