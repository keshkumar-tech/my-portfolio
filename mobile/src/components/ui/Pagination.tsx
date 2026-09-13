import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";

/**
 * Mobile twin of `frontend/src/components/Pagination.jsx`.
 *
 * Same contract: renders nothing when there is a single page, otherwise a
 * Prev / "Page X of Y" / Next control. The web version uses the identical
 * wording so both products read the same.
 */
export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();

  if (totalPages <= 1) return null;

  const atStart = page <= 1;
  const atEnd = page >= totalPages;

  return (
    <View style={[styles.row, { marginTop: spacing.lg }]}>
      <Pressable
        onPress={() => !atStart && onChange(page - 1)}
        disabled={atStart}
        accessibilityRole="button"
        accessibilityLabel="Previous page"
        style={({ pressed }) => [
          styles.btn,
          {
            borderColor: colors.border,
            borderRadius: radius.md,
            opacity: atStart ? 0.3 : pressed ? 0.6 : 1,
          },
        ]}
      >
        <Ionicons name="chevron-back" size={15} color={colors.text} />
        <Text style={[typography.bodySm, { color: colors.text }]}>Prev</Text>
      </Pressable>

      <Text
        style={[
          typography.bodySm,
          { color: colors.muted, fontVariant: ["tabular-nums"] },
        ]}
      >
        Page {page} of {totalPages}
      </Text>

      <Pressable
        onPress={() => !atEnd && onChange(page + 1)}
        disabled={atEnd}
        accessibilityRole="button"
        accessibilityLabel="Next page"
        style={({ pressed }) => [
          styles.btn,
          {
            borderColor: colors.border,
            borderRadius: radius.md,
            opacity: atEnd ? 0.3 : pressed ? 0.6 : 1,
          },
        ]}
      >
        <Text style={[typography.bodySm, { color: colors.text }]}>Next</Text>
        <Ionicons name="chevron-forward" size={15} color={colors.text} />
      </Pressable>
    </View>
  );
}

/**
 * Paginate an already-filtered array. Mirrors the web's
 * `slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)` pattern so page counts
 * line up with the site.
 */
export function usePagination<T>(
  items: T[],
  pageSize: number,
  resetKey?: unknown,
) {
  const [page, setPage] = React.useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  // Web behaviour: any filter/search change jumps back to page 1
  // (`setPage(1)` inside each screen's onFilter handler).
  React.useEffect(() => {
    setPage(1);
  }, [resetKey]);

  // Keep the cursor in range when the underlying list shrinks (e.g. a
  // delete or a narrowing filter) — otherwise the user sees a blank page.
  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageItems = React.useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );

  return { page, setPage, totalPages, pageItems };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
