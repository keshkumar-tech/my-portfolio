/** Spacing scale (4pt grid) — matches the Tailwind gap/padding rhythm on web. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

/** Border radii — the web uses rounded-lg / rounded-xl / rounded-2xl / rounded-full. */
export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  xxl: 20,
  pill: 999,
} as const;

/** Elevation / shadows (Android uses elevation; iOS uses shadow*). */
export const shadows = {
  none: {},
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 9,
  },
} as const;

/** Minimum touch target sizes for comfortable mobile taps. */
export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 };
export const MIN_TOUCH = 44;
