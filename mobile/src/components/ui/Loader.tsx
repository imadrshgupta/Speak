import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

interface LoaderProps {
  size?: "small" | "large";
  text?: string;
  fullPage?: boolean;
}

export default function Loader({
  size = "large",
  text,
  fullPage = false,
}: LoaderProps) {
  const content = (
    <View style={styles.container}>
      <ActivityIndicator size={size} color={colors.primary[600]} />
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </View>
  );

  if (fullPage) {
    return <View style={[styles.container, styles.fullPage]}>{content}</View>;
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
  },
  fullPage: {
    flex: 1,
  },
  text: {
    fontSize: 14,
    color: colors.gray[500],
  },
});
