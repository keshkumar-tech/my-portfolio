import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { accentAt } from "../../theme/colors";

/** Compact page list with a sliding window, mirroring the web's `pageWindow`. */
function pageWindow(page: number, totalPages: number): (number | "gap")[] {
  const set = new Set<number>([1, totalPages, page]);
  set.add(Math.max(1, page - 1));
  set.add(Math.min(totalPages, page + 1));

  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) out.push("gap");
    out.push(p);
    prev = p;
  }
  return out;
}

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
  const { colors, spacing, typography, radius, isDark } = useTheme();

  if (totalPages <= 1) return null;

  const atStart = page <= 1;
  const atEnd = page >= totalPages;
  const items = pageWindow(page, totalPages);
  let numberIndex = -1;

  return (
    <View style={[styles.wrap, { marginTop: spacing.lg, gap: spacing.sm }]}>
      <View style={[styles.row, { gap: spacing.sm }]}>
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

        {/* Numbered pages — each in its own accent hue, active one filled. */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, alignItems: "center" }}
          style={{ flexGrow: 0 }}
        >
          {items.map((it, i) => {
            if (it === "gap") {
              return (
                <Text
                  key={`gap-${i}`}
                  style={[typography.bodySm, { color: colors.muted }]}
                >
                  …
                </Text>
              );
            }
            numberIndex += 1;
            const accent = accentAt(numberIndex, isDark);
            const active = it === page;
            return (
              <Pressable
                key={it}
                onPress={() => onChange(it)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Page ${it}`}
                style={({ pressed }) => [
                  styles.num,
                  {
                    borderRadius: radius.md,
                    backgroundColor: active ? accent.base : "transparent",
                    borderColor: active ? accent.base : colors.border,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.bodySm,
                    {
                      color: active ? colors.white : colors.muted,
                      fontWeight: active ? "700" : "500",
                    },
                  ]}
                >
                  {it}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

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

      <Text
        style={[
          typography.bodySm,
          { color: colors.muted, fontVariant: ["tabular-nums"] },
        ]}
      >
        Page {page} of {totalPages}
      </Text>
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
  wrap: { alignItems: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  num: {
    minWidth: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
