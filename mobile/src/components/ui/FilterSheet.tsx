import React, { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTheme } from "../../theme";
import { BottomSheet } from "./BottomSheet";
import { DatePicker } from "./Fields";

/** A single filter definition rendered inside the sheet. */
export type FilterField =
  | {
      key: string;
      label: string;
      type: "options";
      options: { label: string; value: string }[];
      allowClear?: boolean;
    }
  | { key: string; label: string; type: "date" }
  | { key: string; label: string; type: "text"; placeholder?: string };

export type FilterValues = Record<string, string | null>;

interface Props {
  visible: boolean;
  onClose: () => void;
  fields: FilterField[];
  values: FilterValues;
  onApply: (values: FilterValues) => void;
  title?: string;
}

/**
 * Mobile filter UI.
 *
 * The web app puts filters in a sidebar row; on mobile the idiomatic
 * equivalent is a "Filters" button opening this bottom sheet. The chosen
 * values are handed back to the screen which maps them onto the SAME API
 * query parameters the website uses.
 */
export function FilterSheet({
  visible,
  onClose,
  fields,
  values,
  onApply,
  title = "Filters",
}: Props) {
  const { colors, radius, spacing, typography } = useTheme();
  const [draft, setDraft] = useState<FilterValues>(values);

  // Re-sync whenever the sheet is re-opened with fresh values.
  React.useEffect(() => {
    if (visible) setDraft(values);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const activeCount = useMemo(
    () => Object.values(draft).filter((v) => v !== null && v !== "").length,
    [draft],
  );

  const set = (key: string, value: string | null) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      footer={
        <View style={[styles.footer, { gap: spacing.md }]}>
          <Pressable
            onPress={() =>
              setDraft(Object.fromEntries(fields.map((f) => [f.key, null])))
            }
            style={({ pressed }) => [
              styles.footerBtn,
              {
                borderColor: colors.borderStrong,
                borderRadius: radius.pill,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              Reset
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              onApply(draft);
              onClose();
            }}
            style={({ pressed }) => [
              styles.footerBtn,
              {
                backgroundColor: colors.accent,
                borderColor: colors.accent,
                borderRadius: radius.pill,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[typography.bodyStrong, { color: colors.white }]}>
              Apply{activeCount > 0 ? ` (${activeCount})` : ""}
            </Text>
          </Pressable>
        </View>
      }
    >
      {fields.map((field) => (
        <View key={field.key} style={{ gap: spacing.xs }}>
          <Text style={[typography.label, { color: colors.muted }]}>
            {field.label}
          </Text>

          {field.type === "options" ? (
            <View style={styles.chips}>
              {field.options.map((opt) => {
                const selected = draft[field.key] === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => set(field.key, selected ? null : opt.value)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: radius.pill,
                      backgroundColor: selected
                        ? colors.accent
                        : colors.surface,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: selected ? colors.accent : colors.border,
                    }}
                  >
                    <Text
                      style={[
                        typography.bodySm,
                        { color: selected ? colors.white : colors.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {field.type === "date" ? (
            <DatePicker
              value={draft[field.key] ?? null}
              onChange={(v) => set(field.key, v)}
            />
          ) : null}

          {field.type === "text" ? (
            <View
              style={{
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.border,
                borderRadius: radius.lg,
                paddingHorizontal: spacing.md,
                backgroundColor: colors.inputBg,
              }}
            >
              <TextInput
                value={draft[field.key] ?? ""}
                onChangeText={(t) => set(field.key, t)}
                placeholder={field.placeholder ?? "Type…"}
                placeholderTextColor={colors.muted}
                selectionColor={colors.accent}
                style={[
                  typography.body,
                  { color: colors.text, paddingVertical: 12 },
                ]}
              />
            </View>
          ) : null}
        </View>
      ))}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: "row" },
  footerBtn: {
    flex: 1,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
