import React, { useCallback, useMemo, useState } from "react";
import { Drawer } from "expo-router/drawer";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import { RequireAuth } from "../../../src/components/RequireAuth";
import { ConfirmDialog } from "../../../src/components/ui";
import { AdminDrawerContent, LogoutRequestProvider } from "./_drawerContent";

/**
 * Admin section layout.
 *
 * Mirrors the website's admin sidebar one-for-one (see
 * `frontend/src/components/AdminLayout.jsx`):
 *
 *   Dashboard · All Projects · Active Projects · In-Progress Projects ·
 *   Completed Projects · Skills · Experience · All Files · Code Viewer ·
 *   All Links · Certificates & Achievements · My Resume · Development Notes ·
 *   My Documents · Profile · Frontend Content Update · [Manage Access]
 *
 * "Manage Access" is included only for the admin role, matching the web guard.
 * The whole group is wrapped in <RequireAuth>, so an unauthenticated visitor is
 * sent to Login just like ProtectedRoute does on the web.
 */
export default function AdminLayout() {
  const { colors, typography, accentAt } = useTheme();
  const { isAdmin, logout } = useAuth();
  const router = useRouter();

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const requestLogout = useCallback(() => setConfirmLogout(true), []);

  const doLogout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await logout();
      setConfirmLogout(false);
      router.replace("/(app)/(tabs)");
    } finally {
      setLoggingOut(false);
    }
  }, [logout, router]);

  // Menu order drives which accent hue each row takes, so the sidebar reads as
  // a colourful rainbow rather than one flat colour — mirroring the web's
  // per-nav `nav-glow accent-*` treatment.
  const screenOptions = useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.card },
      headerTintColor: colors.text,
      headerTitleStyle: { ...typography.h4, color: colors.text },
      drawerStyle: { backgroundColor: colors.background, width: 290 },
      drawerActiveTintColor: colors.white,
      drawerInactiveTintColor: colors.muted,
      drawerActiveBackgroundColor: accentAt(0).base,
      drawerLabelStyle: { ...typography.bodySm, marginLeft: -8 },
      drawerItemStyle: { borderRadius: 10, marginHorizontal: 8 },
      sceneStyle: { backgroundColor: colors.background },
    }),
    [colors, typography, accentAt],
  );

  const icon =
    (name: keyof typeof Ionicons.glyphMap) =>
    ({ color, size }: { color: string; size: number }) => (
      <Ionicons name={name} size={size} color={color} />
    );

  /** Per-screen active colour: each drawer item gets its own accent hue. */
  const activeBg = (i: number) => accentAt(i).base;

  return (
    <RequireAuth>
      <LogoutRequestProvider value={requestLogout}>
        <Drawer
          drawerContent={(props) => <AdminDrawerContent {...props} />}
          screenOptions={screenOptions}
        >
          <Drawer.Screen
            name="index"
            options={{
              title: "Dashboard",
              drawerLabel: "Dashboard",
              drawerIcon: icon("grid-outline"),
              drawerActiveBackgroundColor: activeBg(0),
            }}
          />
          <Drawer.Screen
            name="projects"
            options={{
              title: "All Projects",
              drawerLabel: "All Projects",
              drawerIcon: icon("folder-open-outline"),
              drawerActiveBackgroundColor: activeBg(1),
            }}
          />
          <Drawer.Screen
            name="files"
            options={{
              title: "All Files",
              drawerLabel: "All Files",
              drawerIcon: icon("documents-outline"),
              drawerActiveBackgroundColor: activeBg(2),
            }}
          />
          <Drawer.Screen
            name="code-viewer"
            options={{
              title: "Code Viewer",
              drawerLabel: "Code Viewer",
              drawerIcon: icon("code-slash-outline"),
              drawerActiveBackgroundColor: activeBg(3),
            }}
          />
          <Drawer.Screen
            name="notes"
            options={{
              title: "Development Notes",
              drawerLabel: "Development Notes",
              drawerIcon: icon("book-outline"),
              drawerActiveBackgroundColor: activeBg(4),
            }}
          />
          <Drawer.Screen
            name="documents"
            options={{
              title: "My Documents",
              drawerLabel: "My Documents",
              drawerIcon: icon("lock-closed-outline"),
              drawerActiveBackgroundColor: activeBg(5),
            }}
          />
          <Drawer.Screen
            name="certificates"
            options={{
              title: "Certificates & Achievements",
              drawerLabel: "Certificates & Achievements",
              drawerIcon: icon("ribbon-outline"),
              drawerActiveBackgroundColor: activeBg(0),
            }}
          />
          <Drawer.Screen
            name="resume"
            options={{
              title: "My Resume",
              drawerLabel: "My Resume",
              drawerIcon: icon("document-text-outline"),
              drawerActiveBackgroundColor: activeBg(1),
            }}
          />
          <Drawer.Screen
            name="links"
            options={{
              title: "All Links",
              drawerLabel: "All Links",
              drawerIcon: icon("link-outline"),
              drawerActiveBackgroundColor: activeBg(2),
            }}
          />
          <Drawer.Screen
            name="skills"
            options={{
              title: "Skills",
              drawerLabel: "Skills",
              drawerIcon: icon("sparkles-outline"),
              drawerActiveBackgroundColor: activeBg(3),
            }}
          />
          <Drawer.Screen
            name="experience"
            options={{
              title: "Experience",
              drawerLabel: "Experience",
              drawerIcon: icon("briefcase-outline"),
              drawerActiveBackgroundColor: activeBg(4),
            }}
          />
          <Drawer.Screen
            name="education"
            options={{
              title: "Education",
              drawerLabel: "Education",
              drawerIcon: icon("school-outline"),
              drawerActiveBackgroundColor: activeBg(5),
            }}
          />
          <Drawer.Screen
            name="content"
            options={{
              title: "Frontend Content Update",
              drawerLabel: "Frontend Content Update",
              drawerIcon: icon("create-outline"),
              drawerActiveBackgroundColor: activeBg(5),
            }}
          />
          {/* FAQs sit right after Frontend Content Update, matching the web
              sidebar order (they are part of "what the public site shows"). */}
          <Drawer.Screen
            name="faqs"
            options={{
              title: "FAQs",
              drawerLabel: "FAQs",
              drawerIcon: icon("help-circle-outline"),
              drawerActiveBackgroundColor: activeBg(0),
            }}
          />
          <Drawer.Screen
            name="profile"
            options={{
              title: "Profile",
              drawerLabel: "Profile",
              drawerIcon: icon("person-outline"),
              drawerActiveBackgroundColor: activeBg(1),
            }}
          />

          {/* Admin-only, hidden entirely for the viewer role */}
          <Drawer.Screen
            name="access"
            options={{
              title: "Manage Access",
              drawerLabel: "Manage Access",
              drawerIcon: icon("people-outline"),
              drawerActiveBackgroundColor: activeBg(1),
              drawerItemStyle: isAdmin
                ? { borderRadius: 10, marginHorizontal: 8 }
                : { display: "none" },
            }}
          />
        </Drawer>

        <ConfirmDialog
          visible={confirmLogout}
          title="Are you sure you want to logout?"
          confirmLabel="Logout"
          destructive
          loading={loggingOut}
          onConfirm={doLogout}
          onCancel={() => setConfirmLogout(false)}
        />
      </LogoutRequestProvider>
    </RequireAuth>
  );
}
