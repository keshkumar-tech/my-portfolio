import React, { forwardRef, useState } from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";

interface Props extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  required?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

/** Text field with label, error and hint — the mobile form workhorse. */
export const Input = forwardRef<TextInput, Props>(function Input(
  { label, error, hint, icon, required, containerStyle, style, ...rest },
  ref,
) {
  const { colors, radius, spacing, typography, accentAt } = useTheme();
  const [focused, setFocused] = useState(false);

  // Fields tint themselves with the rotating accent so a long form reads as
  // colourful rather than a wall of grey — the label + icon take the hue.
  const accent = accentAt(0);

  const borderColor = error
    ? colors.danger
    : focused
      ? accent.base
      : colors.border;

  return (
    <View style={[{ gap: spacing.xs }, containerStyle]}>
      {label ? (
        <Text
          style={[
            typography.label,
            { color: focused ? accent.base : colors.muted },
          ]}
        >
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.inputBg,
            borderColor,
            borderRadius: radius.lg,
            paddingHorizontal: spacing.md,
            // Glow ring while focused, matching the web's `.input-vivid`.
            ...(focused
              ? { shadowColor: accent.base, shadowOpacity: 0.35, shadowRadius: 6, elevation: 3 }
              : null),
          },
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? accent.base : colors.muted}
          />
        ) : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, typography.body, { color: colors.text }, style]}
          {...rest}
        />
      </View>

      {error ? (
        <Text style={[typography.caption, { color: colors.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.muted }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

/** Password field with a show/hide eye (mirrors web `PasswordInput`). */
export const PasswordInput = forwardRef<TextInput, Props>(
  function PasswordInput(props, ref) {
    const { colors } = useTheme();
    const [visible, setVisible] = useState(false);

    return (
      <View>
        <Input
          ref={ref}
          {...props}
          icon="lock-closed-outline"
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          style={{ paddingRight: 36 }}
        />
        <Pressable
          onPress={() => setVisible((v) => !v)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          style={styles.eye}
        >
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={20}
            color={colors.muted}
          />
        </Pressable>
      </View>
    );
  },
);

/** Multi-line text field (descriptions, note content). */
export const TextArea = forwardRef<TextInput, Props>(function TextArea(
  { label, error, hint, required, containerStyle, style, ...rest },
  ref,
) {
  const { colors, radius, spacing, typography, accentAt } = useTheme();
  const [focused, setFocused] = useState(false);
  const accent = accentAt(1);

  return (
    <View style={[{ gap: spacing.xs }, containerStyle]}>
      {label ? (
        <Text
          style={[
            typography.label,
            { color: focused ? accent.base : colors.muted },
          ]}
        >
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        ref={ref}
        multiline
        textAlignVertical="top"
        placeholderTextColor={colors.muted}
        selectionColor={colors.accent}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          typography.body,
          {
            color: colors.text,
            backgroundColor: colors.inputBg,
            borderColor: error
              ? colors.danger
              : focused
                ? accent.base
                : colors.border,
            borderWidth: StyleSheet.hairlineWidth,
            borderRadius: radius.lg,
            padding: spacing.md,
            minHeight: 110,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text style={[typography.caption, { color: colors.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.muted }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
  },
  input: { flex: 1, paddingVertical: 12 },
  eye: {
    position: "absolute",
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
});
