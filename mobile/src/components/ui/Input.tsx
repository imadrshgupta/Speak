import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { colors } from "../../theme/colors";

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  /** Show a show/hide toggle for password fields */
  secureTextEntry?: boolean;
}

export default function Input({
  label,
  error,
  secureTextEntry = false,
  style,
  ...props
}: InputProps) {
  const [hidden, setHidden] = useState(secureTextEntry);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={[
            styles.input,
            error ? styles.inputError : styles.inputNormal,
            secureTextEntry && styles.inputWithToggle,
            style,
          ]}
          placeholderTextColor={colors.gray[400]}
          secureTextEntry={secureTextEntry && hidden}
          {...props}
        />
        {secureTextEntry && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.gray[700],
    marginBottom: 6,
  },
  inputRow: {
    position: "relative",
  },
  input: {
    height: 46,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.gray[900],
    backgroundColor: colors.white,
  },
  inputNormal: {
    borderWidth: 1,
    borderColor: colors.gray[300],
  },
  inputError: {
    borderWidth: 1,
    borderColor: colors.danger[500],
  },
  inputWithToggle: {
    paddingRight: 64,
  },
  toggle: {
    position: "absolute",
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  toggleText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary[600],
  },
  errorText: {
    fontSize: 12,
    color: colors.danger[500],
    marginTop: 4,
  },
});
