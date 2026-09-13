import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { BottomSheet } from "./BottomSheet";

/* ------------------------------------------------------------------ */
/* Switch row                                                          */
/* ------------------------------------------------------------------ */

export function SwitchField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={[
        styles.row,
        {
          backgroundColor: colors.inputBg,
          borderRadius: radius.lg,
          borderColor: colors.border,
          padding: spacing.md,
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { color: colors.text }]}>{label}</Text>
        {hint ? (
          <Text style={[typography.caption, { color: colors.muted }]}>
            {hint}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.surfaceStrong, true: colors.accent }}
        thumbColor={colors.white}
      />
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Date picker (no native module needed)                               */
/* ------------------------------------------------------------------ */

interface DatePickerProps {
  label?: string;
  /** ISO `YYYY-MM-DD` (the DRF date format) or null. */
  value: string | null;
  onChange: (value: string | null) => void;
  error?: string | null;
  required?: boolean;
  allowClear?: boolean;
  /** Restrict selectable years around today. */
  yearsBack?: number;
  yearsForward?: number;
}

/**
 * A dependency-free calendar sheet.
 *
 * Android's native date dialog needs an extra native module; this renders the
 * same interaction with plain Views so the build stays simple and still posts
 * the exact `YYYY-MM-DD` string the Django DateField expects.
 */
export function DatePicker({
  label,
  value,
  onChange,
  error,
  required,
  allowClear = true,
  yearsBack = 60,
  yearsForward = 10,
}: DatePickerProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);

  const initial = value ? new Date(`${value}T00:00:00`) : new Date();
  const [cursor, setCursor] = useState({
    year: initial.getFullYear(),
    month: initial.getMonth(),
  });

  const today = new Date();
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const firstWeekday = new Date(cursor.year, cursor.month, 1).getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const daysInPrev = new Date(cursor.year, cursor.month, 0).getDate();

  // 6 rows * 7 columns so the grid height never jumps between months.
  const cells: { day: number; offset: -1 | 0 | 1 }[] = [];
  for (let i = firstWeekday - 1; i >= 0; i -= 1) {
    cells.push({ day: daysInPrev - i, offset: -1 });
  }
  for (let d = 1; d <= daysInMonth; d += 1) cells.push({ day: d, offset: 0 });
  while (cells.length < 42) {
    cells.push({
      day: cells.length - firstWeekday - daysInMonth + 1,
      offset: 1,
    });
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const toIso = (y: number, m: number, d: number) =>
    `${y}-${pad(m + 1)}-${pad(d)}`;

  const shiftMonth = (delta: number) => {
    setCursor((c) => {
      const next = new Date(c.year, c.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const yearRange: number[] = [];
  for (
    let y = today.getFullYear() + yearsForward;
    y >= today.getFullYear() - yearsBack;
    y -= 1
  ) {
    yearRange.push(y);
  }

  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <Text style={[typography.label, { color: colors.muted }]}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={[
          styles.row,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.lg,
            paddingHorizontal: spacing.md,
            minHeight: 48,
          },
        ]}
      >
        <Text
          style={[
            typography.body,
            { color: value ? colors.text : colors.muted, flex: 1 },
          ]}
        >
          {value || "Select a date…"}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={colors.muted} />
      </Pressable>

      {error ? (
        <Text style={[typography.caption, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? "Pick a date"}
        maxHeightRatio={0.85}
      >
        {/* Year strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 40 }}
        >
          <View style={{ flexDirection: "row", gap: 6 }}>
            {yearRange.map((y) => (
              <Pressable
                key={y}
                onPress={() => setCursor((c) => ({ ...c, year: y }))}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: radius.pill,
                  backgroundColor:
                    y === cursor.year ? colors.accent : colors.surface,
                }}
              >
                <Text
                  style={[
                    typography.monoSm,
                    { color: y === cursor.year ? colors.white : colors.muted },
                  ]}
                >
                  {y}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Month navigation */}
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <Pressable
            onPress={() => shiftMonth(-1)}
            hitSlop={10}
            accessibilityLabel="Previous month"
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={[typography.h4, { color: colors.text }]}>
            {monthNames[cursor.month]} {cursor.year}
          </Text>
          <Pressable
            onPress={() => shiftMonth(1)}
            hitSlop={10}
            accessibilityLabel="Next month"
          >
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>

        {/* Weekday header */}
        <View style={{ flexDirection: "row" }}>
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <View key={`${d}-${i}`} style={styles.cell}>
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {d}
              </Text>
            </View>
          ))}
        </View>

        {/* Day grid */}
        {Array.from({ length: 6 }).map((_, row) => (
          <View key={row} style={{ flexDirection: "row" }}>
            {cells.slice(row * 7, row * 7 + 7).map((cell, col) => {
              const iso =
                cell.offset === 0
                  ? toIso(cursor.year, cursor.month, cell.day)
                  : null;
              const isSelected = iso !== null && iso === value;
              const isToday =
                cell.offset === 0 &&
                today.getFullYear() === cursor.year &&
                today.getMonth() === cursor.month &&
                today.getDate() === cell.day;

              return (
                <Pressable
                  key={`${row}-${col}`}
                  disabled={cell.offset !== 0}
                  onPress={() => {
                    if (!iso) return;
                    onChange(iso);
                    setOpen(false);
                  }}
                  style={styles.cell}
                >
                  <View
                    style={[
                      styles.dayBubble,
                      {
                        backgroundColor: isSelected
                          ? colors.accent
                          : "transparent",
                        borderRadius: radius.pill,
                        borderWidth: isToday && !isSelected ? 1 : 0,
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.bodySm,
                        {
                          color: isSelected
                            ? colors.white
                            : cell.offset === 0
                              ? colors.text
                              : colors.muted + "66",
                        },
                      ]}
                    >
                      {cell.offset === 0 ? cell.day : ""}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}

        {allowClear ? (
          <Pressable
            onPress={() => {
              onChange(null);
              setOpen(false);
            }}
            style={{ alignSelf: "center", paddingVertical: 10 }}
          >
            <Text style={[typography.bodySm, { color: colors.danger }]}>
              Clear date
            </Text>
          </Pressable>
        ) : null}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 3,
  },
  dayBubble: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
});
