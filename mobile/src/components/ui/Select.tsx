import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { BottomSheet } from "./BottomSheet";

export interface SelectOption<T extends string | number | null = string> {
  label: string;
  value: T;
  description?: string;
}

interface Props<T extends string | number | null> {
  label?: string;
  options: SelectOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  placeholder?: string;
  error?: string | null;
  required?: boolean;
  /** Show a "—" option to clear the value. */
  allowClear?: boolean;
}

/**
 * Native-feeling mobile picker.
 *
 * The web uses <select> dropdowns; on Android a bottom sheet of options is the
 * idiomatic equivalent and works far better with the on-screen keyboard.
 */
export function Select<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
  placeholder = "Select…",
  error,
  required,
  allowClear,
}: Props<T>) {
  const { colors, radius, spacing, typography, accentAt } = useTheme();
  const [open, setOpen] = useState(false);
  // The open select takes an accent hue so its pressed state is obvious.
  const accent = accentAt(2);

  const selected = options.find((o) => o.value === value);

  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <Text
          style={[
            typography.label,
            { color: open ? accent.base : colors.muted },
          ]}
        >
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: colors.inputBg,
            borderColor: error
              ? colors.danger
              : open
                ? accent.base
                : colors.border,
            borderRadius: radius.lg,
            paddingHorizontal: spacing.md,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text
          style={[
            typography.body,
            { color: selected ? colors.text : colors.muted, flex: 1 },
          ]}
          numberOfLines={1}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>

      {error ? (
        <Text style={[typography.caption, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? "Choose"}
        maxHeightRatio={0.7}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: 360 }}
        >
          {allowClear ? (
            <OptionRow
              label="— None —"
              selected={value === null}
              onPress={() => {
                onChange(null as unknown as T);
                setOpen(false);
              }}
            />
          ) : null}
          {options.map((o) => (
            <OptionRow
              key={String(o.value)}
              label={o.label}
              description={o.description}
              selected={o.value === value}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
            />
          ))}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}

function OptionRow({
  label,
  description,
  selected,
  onPress,
}: {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: selected
            ? colors.infoSoft
            : pressed
              ? colors.surface
              : "transparent",
          borderRadius: radius.lg,
          padding: spacing.md,
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { color: colors.text }]}>{label}</Text>
        {description ? (
          <Text style={[typography.caption, { color: colors.muted }]}>
            {description}
          </Text>
        ) : null}
      </View>
      {selected ? (
        <Ionicons name="checkmark" size={20} color={colors.accent} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
});
