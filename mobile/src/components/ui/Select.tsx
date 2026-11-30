import { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { colors } from "../../theme/colors";

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  options: readonly Option[];
  value: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  error?: string;
}

export default function Select({
  label,
  options,
  value,
  onSelect,
  placeholder = "Select an option",
  error,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.field, error ? styles.fieldError : styles.fieldNormal]}
      >
        <Text
          style={[
            styles.fieldText,
            !selected && { color: colors.gray[400] },
          ]}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        {/* Backdrop is a sibling of the sheet so taps inside the sheet never
            bubble up and accidentally close the modal. */}
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                <Text style={styles.closeText}>Done</Text>
              </Pressable>
            </View>
            <FlatList
              data={[...options]}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    style={[
                      styles.option,
                      isSelected && styles.optionSelected,
                    ]}
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && { color: colors.primary[700], fontWeight: "600" },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {isSelected && <Text style={styles.check}>✓</Text>}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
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
  field: {
    height: 46,
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
  },
  fieldNormal: {
    borderWidth: 1,
    borderColor: colors.gray[300],
  },
  fieldError: {
    borderWidth: 1,
    borderColor: colors.danger[500],
  },
  fieldText: {
    fontSize: 15,
    color: colors.gray[900],
  },
  chevron: {
    fontSize: 14,
    color: colors.gray[400],
  },
  errorText: {
    fontSize: 12,
    color: colors.danger[500],
    marginTop: 4,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingBottom: 32,
    maxHeight: "70%",
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.gray[200],
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.gray[900],
  },
  closeText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary[600],
  },
  option: {
    paddingHorizontal: 18,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionSelected: {
    backgroundColor: colors.primary[50],
  },
  optionText: {
    fontSize: 15,
    color: colors.gray[800],
  },
  check: {
    fontSize: 15,
    color: colors.primary[600],
    fontWeight: "700",
  },
});
