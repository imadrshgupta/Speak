import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors } from "../../theme/colors";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "sm" | "md" | "lg";

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<Variant, { bg: string; text: string }> = {
  primary: { bg: colors.primary[600], text: colors.white },
  secondary: { bg: colors.white, text: colors.gray[700] },
  danger: { bg: colors.danger[600], text: colors.white },
  ghost: { bg: "transparent", text: colors.gray[600] },
};

const SIZE_STYLES: Record<Size, { height: number; fontSize: number; px: number }> = {
  sm: { height: 36, fontSize: 13, px: 12 },
  md: { height: 44, fontSize: 14, px: 16 },
  lg: { height: 52, fontSize: 16, px: 24 },
};

export default function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  style,
  fullWidth = false,
}: ButtonProps) {
  const variantStyle = VARIANT_STYLES[variant];
  const sizeStyle = SIZE_STYLES[size];
  const isSecondary = variant === "secondary";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || isLoading}
      style={({ pressed }) => [
        styles.base,
        {
          height: sizeStyle.height,
          paddingHorizontal: sizeStyle.px,
          backgroundColor: variantStyle.bg,
          borderWidth: isSecondary ? 1 : 0,
          borderColor: isSecondary ? colors.gray[300] : "transparent",
          opacity: disabled || isLoading ? 0.5 : pressed ? 0.85 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
      android_ripple={isSecondary ? undefined : { color: "rgba(255,255,255,0.25)" }}
    >
      {isLoading ? (
        <ActivityIndicator
          size="small"
          color={variant === "secondary" || variant === "ghost" ? colors.primary[600] : colors.white}
        />
      ) : (
        <Text
          style={{
            color: variantStyle.text,
            fontSize: sizeStyle.fontSize,
            fontWeight: "600",
          }}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  fullWidth: {
    width: "100%",
  },
});
