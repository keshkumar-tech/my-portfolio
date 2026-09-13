    import React, { useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { useTheme } from "../../theme";

/**
 * Native equivalents of the Recharts visualisations on the web dashboard
 * (`frontend/src/pages/admin/Dashboard.jsx`).
 *
 * Pure `react-native-svg` shapes — no charting dependency — so the four charts
 * carry the same information as the desktop versions:
 *
 *   CompletionRing  <- the donut "Completion Rate" card
 *   DonutChart      <- "Projects by Status"  (Pie + labels + tooltip)
 *   BarChart        <- "Status Breakdown"    (CartesianGrid + Bar)
 *   HBarChart       <- "Skills by Category"  (horizontal Bar)
 *   ProgressList    <- the tech-stack progress bars
 *
 * The web palette is reused verbatim so colours match the website.
 */

/** Same array as `COLORS` in Dashboard.jsx. */
export const CHART_COLORS = [
  "#6D28D9",
  "#EC4899",
  "#8B5CF6",
  "#22D3EE",
  "#F59E0B",
  "#10B981",
];

const RAD = Math.PI / 180;

/** Builds an SVG arc ("donut slice") between two angles. */
function arcPath(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  startAngle: number,
  endAngle: number,
): string {
  const large = endAngle - startAngle > 180 ? 1 : 0;
  const x1 = cx + outer * Math.cos(startAngle * RAD);
  const y1 = cy + outer * Math.sin(startAngle * RAD);
  const x2 = cx + outer * Math.cos(endAngle * RAD);
  const y2 = cy + outer * Math.sin(endAngle * RAD);
  const x3 = cx + inner * Math.cos(endAngle * RAD);
  const y3 = cy + inner * Math.sin(endAngle * RAD);
  const x4 = cx + inner * Math.cos(startAngle * RAD);
  const y4 = cy + inner * Math.sin(startAngle * RAD);

  return [
    `M ${x1} ${y1}`,
    `A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2}`,
    `L ${x3} ${y3}`,
    `A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4}`,
    "Z",
  ].join(" ");
}

/* ------------------------------------------------------------------ */
/* Completion ring — the web's "Completion Rate" donut                 */
/* ------------------------------------------------------------------ */

export function CompletionRing({
  percent,
  size = 158,
  caption,
}: {
  percent: number;
  size?: number;
  caption?: string;
}) {
  const { colors, typography } = useTheme();
  const safe = Math.min(100, Math.max(0, percent));
  const stroke = 16;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;

  return (
    <View style={{ alignItems: "center", gap: 8 }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          {/* Track */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.surfaceStrong}
            strokeWidth={stroke}
            fill="none"
          />
          {/* Progress — starts at 12 o'clock, same as startAngle=90 / -270 */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={CHART_COLORS[2]}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${(safe / 100) * circumference} ${circumference}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={[typography.h1, { color: colors.text }]}>{safe}%</Text>
          <Text style={[typography.caption, { color: colors.muted }]}>
            completed
          </Text>
        </View>
      </View>
      {caption ? (
        <Text
          style={[
            typography.caption,
            { color: colors.muted, textAlign: "center" },
          ]}
        >
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Donut with labelled legend — the web's "Projects by Status" pie     */
/* ------------------------------------------------------------------ */

export function DonutChart({
  data,
  size = 172,
  showPercent = true,
}: {
  data: { label: string; value: number }[];
  size?: number;
  showPercent?: boolean;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  const [active, setActive] = useState<number | null>(null);

  const total = data.reduce((sum, d) => sum + d.value, 0);
  const slices = useMemo(() => {
    if (total <= 0) return [];
    let cursor = -90; // start at 12 o'clock
    return data.map((d, i) => {
      const sweep = (d.value / total) * 360;
      const slice = {
        ...d,
        index: i,
        start: cursor,
        end: cursor + sweep,
        color: CHART_COLORS[i % CHART_COLORS.length],
        percent: Math.round((d.value / total) * 100),
      };
      cursor += sweep;
      return slice;
    });
  }, [data, total]);

  if (total <= 0) {
    return (
      <Text style={[typography.bodySm, { color: colors.muted }]}>
        No data yet.
      </Text>
    );
  }

  const outer = size / 2;
  const inner = outer * 0.58;
  const activeSlice = active !== null ? slices[active] : null;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ alignItems: "center" }}>
        <Svg width={size} height={size}>
          <G>
            {slices.map((s) => (
              <Path
                key={s.label}
                d={arcPath(outer, outer, outer, inner, s.start, s.end)}
                fill={s.color}
                opacity={active === null || active === s.index ? 1 : 0.45}
                onPress={() => setActive(active === s.index ? null : s.index)}
              />
            ))}
          </G>
        </Svg>

        {/* Reads like the web tooltip: the slice under the tap. */}
        <View style={[styles.donutOverlay, { width: size, height: size }]}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>
            {activeSlice ? activeSlice.label : `${total}`}
          </Text>
          <Text style={[typography.caption, { color: colors.muted }]}>
            {activeSlice
              ? showPercent
                ? `${activeSlice.value} · ${activeSlice.percent}%`
                : String(activeSlice.value)
              : "total"}
          </Text>
        </View>
      </View>

      {/* Legend doubles as the pie's labels + tap target. */}
      <View style={{ gap: 6 }}>
        {slices.map((s) => (
          <Pressable
            key={s.label}
            onPress={() => setActive(active === s.index ? null : s.index)}
            style={[
              styles.legendRow,
              {
                backgroundColor:
                  active === s.index ? colors.surface : "transparent",
                borderRadius: radius.sm,
                paddingVertical: 4,
                paddingHorizontal: 6,
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <Text
              style={[typography.bodySm, { color: colors.text, flex: 1 }]}
              numberOfLines={1}
            >
              {s.label}
            </Text>
            <Text style={[typography.monoSm, { color: colors.muted }]}>
              {s.value}
              {showPercent ? ` · ${s.percent}%` : ""}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Vertical bar chart — the web's "Status Breakdown"                   */
/* ------------------------------------------------------------------ */

export function BarChart({
  data,
  height = 200,
  color,
}: {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  const [width, setWidth] = useState(0);
  const barColor = color ?? CHART_COLORS[2];

  const max = Math.max(...data.map((d) => d.value), 1);
  // Four gridlines, the same tick density Recharts picks here.
  const ticks = [max, Math.round((max * 2) / 3), Math.round(max / 3), 0];

  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);

  if (!data.length) {
    return (
      <Text style={[typography.bodySm, { color: colors.muted }]}>
        No data yet.
      </Text>
    );
  }

  // Fixed axis gutter so the gridlines stay straight while bars flex.
  const axisWidth = 26;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", height }}>
        {/* Y axis + horizontal gridlines (CartesianGrid equivalent) */}
        <View
          style={{ width: axisWidth, height, justifyContent: "space-between" }}
        >
          {ticks.map((t, i) => (
            <Text
              key={`t-${i}`}
              style={[
                typography.monoXs,
                { color: colors.muted, textAlign: "right" },
              ]}
            >
              {t}
            </Text>
          ))}
        </View>

        {/* Plot area */}
        <View
          onLayout={onLayout}
          style={{ flex: 1, height, justifyContent: "space-between" }}
        >
          {ticks.map((_, i) => (
            <View
              key={`g-${i}`}
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: colors.border,
              }}
            />
          ))}

          <View style={[styles.barRow, StyleSheet.absoluteFill]}>
            {data.map((d, i) => (
              <View key={d.label} style={styles.barCol}>
                <Text style={[typography.monoXs, { color: colors.text }]}>
                  {d.value}
                </Text>
                <View
                  style={{
                    width: "62%",
                    maxWidth: 46,
                    height: Math.max(3, (d.value / max) * (height - 44)),
                    backgroundColor:
                      color ?? CHART_COLORS[i % CHART_COLORS.length],
                    borderTopLeftRadius: radius.sm,
                    borderTopRightRadius: radius.sm,
                  }}
                />
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* X axis labels */}
      <View style={{ flexDirection: "row", paddingLeft: axisWidth }}>
        {data.map((d) => (
          <Text
            key={`x-${d.label}`}
            style={[
              typography.caption,
              { color: colors.muted, flex: 1, textAlign: "center" },
            ]}
            numberOfLines={1}
          >
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal bars — "Skills by Category" + "Top Technologies"         */
/* ------------------------------------------------------------------ */

export function ProgressList({
  data,
  color,
  showAll,
}: {
  data: { label: string; value: number }[];
  color?: string;
  showAll?: boolean;
}) {
  const { colors, spacing, typography, radius } = useTheme();

  if (!data.length) {
    return (
      <Text style={[typography.bodySm, { color: colors.muted }]}>
        No data yet.
      </Text>
    );
  }

  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <View style={{ gap: spacing.md }}>
      {data.map((d, i) => (
        <View key={d.label} style={{ gap: 6 }}>
          <View style={styles.rowBetween}>
            <Text
              style={[typography.bodySm, { color: colors.text, flex: 1 }]}
              numberOfLines={1}
            >
              {d.label}
            </Text>
            <Text style={[typography.monoSm, { color: colors.muted }]}>
              {showAll ? d.value : String(d.value)}
            </Text>
          </View>
          <View
            style={[
              styles.track,
              { backgroundColor: colors.surface, borderRadius: radius.pill },
            ]}
          >
            <View
              style={[
                styles.fill,
                {
                  // The web leaves a sliver for zero-count entries so the
                  // category is still visible; mirror that.
                  width: `${Math.max(d.value === 0 ? 0 : 4, (d.value / max) * 100)}%`,
                  backgroundColor:
                    color ?? CHART_COLORS[i % CHART_COLORS.length],
                  borderRadius: radius.pill,
                },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Web's vertical `layout="vertical"` BarChart (Skills by Category).
 * Bars grow left→right with the category labels in a left gutter.
 */
export function HBarChart({
  data,
  color,
}: {
  data: { label: string; value: number }[];
  color?: string;
}) {
  const { colors, spacing, typography, radius } = useTheme();

  if (!data.length) {
    return (
      <Text style={[typography.bodySm, { color: colors.muted }]}>
        No data yet.
      </Text>
    );
  }

  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <View style={{ gap: spacing.sm }}>
      {data.map((d) => (
        <View key={d.label} style={styles.hBarRow}>
          <Text
            style={[
              typography.caption,
              { color: colors.muted, width: 92, textAlign: "right" },
            ]}
            numberOfLines={1}
          >
            {d.label}
          </Text>

          <View style={styles.hBarTrack}>
            <View
              style={{
                height: 15,
                width: `${(d.value / max) * 100}%`,
                backgroundColor: color ?? "#22D3EE",
                borderTopRightRadius: radius.sm,
                borderBottomRightRadius: radius.sm,
              }}
            />
          </View>

          <Text style={[typography.monoXs, { color: colors.text, width: 24 }]}>
            {d.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Thin wrapper so `Rect` import is used and available for future charts. */
export function ChartSwatch({
  x,
  y,
  w,
  h,
  color,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}) {
  return <Rect x={x} y={y} width={w} height={h} fill={color} />;
}

const styles = StyleSheet.create({
  ringCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  donutOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  barRow: { flexDirection: "row", alignItems: "flex-end" },
  barCol: { flex: 1, alignItems: "center", gap: 4 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  track: { height: 8, overflow: "hidden" },
  fill: { height: "100%" },
  hBarRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  hBarTrack: { flex: 1, height: 15, justifyContent: "center" },
});
