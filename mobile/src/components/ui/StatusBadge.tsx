import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

type Status = "COMPLETED" | "PROCESSING" | "FAILED";

const STATUS_STYLES: Record<
  Status,
  { bg: string; text: string; label: string }
> = {
  COMPLETED: { bg: colors.success[100], text: colors.success[700], label: "Completed" },
  PROCESSING: { bg: colors.warning[100], text: colors.warning[700], label: "Processing" },
  FAILED: { bg: colors.danger[100], text: colors.danger[700], label: "Failed" },
};

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status as Status] ?? {
    bg: colors.gray[100],
    text: colors.gray[700],
    label: status,
  };

  return (
    <View style={[styles.badge, { backgroundColor: style.bg }]}>
      <Text style={[styles.text, { color: style.text }]}>{style.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
});
