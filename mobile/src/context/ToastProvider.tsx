import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme";

export type ToastKind = "success" | "error" | "info";

interface ToastState {
  message: string;
  kind: ToastKind;
  id: number;
}

interface ToastContextValue {
  show: (message: string, kind?: ToastKind) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Lightweight in-app toast — replaces the web app's `alert()` calls. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const counter = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((message: string, kind: ToastKind = "info") => {
    counter.current += 1;
    setToast({ message, kind, id: counter.current });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const value: ToastContextValue = {
    show,
    success: useCallback((m: string) => show(m, "success"), [show]),
    error: useCallback((m: string) => show(m, "error"), [show]),
    info: useCallback((m: string) => show(m, "info"), [show]),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? <ToastView key={toast.id} toast={toast} /> : null}
    </ToastContext.Provider>
  );
}

function ToastView({ toast }: { toast: ToastState }) {
  const { colors, radius, spacing, typography, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 8,
    }).start();
  }, [anim]);

  const config: Record<
    ToastKind,
    { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
  > = {
    success: {
      icon: "checkmark-circle",
      color: colors.success,
      bg: colors.successSoft,
    },
    error: {
      icon: "alert-circle",
      color: colors.danger,
      bg: colors.dangerSoft,
    },
    info: {
      icon: "information-circle",
      color: colors.accent,
      bg: colors.infoSoft,
    },
  };
  const c = config[toast.kind];

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          top: insets.top + spacing.md,
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-24, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View
        style={[
          styles.toast,
          {
            backgroundColor: colors.card,
            borderColor: c.color + "55",
            borderRadius: radius.xl,
            padding: spacing.lg,
            ...shadows.lg,
          },
        ]}
      >
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: c.bg, borderRadius: radius.pill },
          ]}
        >
          <Ionicons name={c.icon} size={18} color={c.color} />
        </View>
        <Text
          style={[typography.bodySm, { color: colors.text, flex: 1 }]}
          numberOfLines={4}
        >
          {toast.message}
        </Text>
      </View>
    </Animated.View>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16, zIndex: 9999 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
});
