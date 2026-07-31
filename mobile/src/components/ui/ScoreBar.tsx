import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { getScoreTier } from "../../lib/helpers";

const TIER_COLORS: Record<string, string> = {
  high: colors.success[500],
  mid: colors.warning[500],
  low: "#f97316",
  "very-low": colors.danger[500],
};

interface ScoreBarProps {
  label: string;
  score: number;
}

export default function ScoreBar({ label, score }: ScoreBarProps) {
  const tier = getScoreTier(score);
  const color = TIER_COLORS[tier];

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.score, { color }]}>{score}/100</Text>
      </View>
      <View style={styles.track}>
        <View
          style={[styles.fill, { width: `${Math.min(100, Math.max(0, score))}%`, backgroundColor: color }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.gray[700],
  },
  score: {
    fontSize: 14,
    fontWeight: "700",
  },
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.gray[200],
    overflow: "hidden",
  },
  fill: {
    height: 8,
    borderRadius: 999,
  },
});
