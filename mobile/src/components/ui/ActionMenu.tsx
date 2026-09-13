import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { BottomSheet } from "./BottomSheet";

export interface MenuAction {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
  /** Hide/disable when the user lacks permission (e.g. viewer role). */
  disabled?: boolean;
}

/**
 * Row/card action menu.
 *
 * The web app shows Edit/Delete buttons in a table's "Actions" column. On
 * mobile those collapse into a "⋮" button that opens this sheet — all of the
 * same actions stay available, just with a touch-friendly trigger.
 */
export function ActionMenu({
  actions,
  label = "More actions",
}: {
  actions: MenuAction[];
  label?: string;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);

  const usable = actions.filter(Boolean);
  if (usable.length === 0) return null;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => ({
          width: 40,
          height: 40,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius.md,
          backgroundColor: pressed ? colors.surfaceStrong : "transparent",
        })}
      >
        <Ionicons name="ellipsis-vertical" size={18} color={colors.muted} />
      </Pressable>

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        maxHeightRatio={0.6}
      >
        {usable.map((action) => (
          <Pressable
            key={action.label}
            disabled={action.disabled}
            onPress={() => {
              setOpen(false);
              // Let the sheet close before the action runs (avoids a stuck modal).
              setTimeout(action.onPress, 180);
            }}
            style={({ pressed }) => [
              {
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: spacing.md,
                borderRadius: radius.lg,
                backgroundColor: pressed ? colors.surface : "transparent",
                opacity: action.disabled ? 0.4 : 1,
              },
            ]}
          >
            {action.icon ? (
              <Ionicons
                name={action.icon}
                size={20}
                color={action.destructive ? colors.danger : colors.accent}
              />
            ) : null}
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  typography.body,
                  { color: action.destructive ? colors.danger : colors.text },
                ]}
              >
                {action.label}
              </Text>
              {action.disabled ? (
                <Text style={[typography.caption, { color: colors.muted }]}>
                  Not available in view-only mode
                </Text>
              ) : null}
            </View>
          </Pressable>
        ))}
      </BottomSheet>
    </>
  );
}
