import React, { createContext, useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../src/theme';
import { useAuth } from '../../../src/context/AuthProvider';
import { Badge, Button } from '../../../src/components/ui';

/** Lets the drawer trigger the layout's logout confirmation dialog. */
const LogoutContext = createContext<() => void>(() => {});
export const LogoutRequestProvider = LogoutContext.Provider;
export const useLogoutRequest = () => useContext(LogoutContext);

/**
 * Admin drawer content.
 *
 * Faithful mobile version of the website's admin sidebar: the same brand
 * header, the same navigation items, the same view-only notice for viewers,
 * and the same logout confirmation flow. "Manage Access" only appears for
 * admins — exactly like /admin/access is admin-gated on the web.
 */
export function AdminDrawerContent(props: DrawerContentComponentProps) {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { isViewer, user } = useAuth();
  const requestLogout = useLogoutRequest();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={{ paddingTop: insets.top + spacing.md }}
      >
        <View style={[styles.brand, { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }]}>
          <View
            style={[
              styles.logo,
              { backgroundColor: colors.gradientFrom, borderRadius: radius.lg },
            ]}
          >
            <Ionicons name="code-slash" size={20} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h4, { color: colors.text }]}>Admin Panel</Text>
            <Text style={[typography.caption, { color: colors.muted }]} numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
          </View>
        </View>

        {isViewer ? (
          <View
            style={[
              styles.viewerNotice,
              {
                backgroundColor: colors.warningSoft,
                borderRadius: radius.lg,
                marginHorizontal: spacing.md,
                padding: spacing.md,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Ionicons name="eye-outline" size={16} color={colors.warning} />
            <Text style={[typography.caption, { color: colors.warning, flex: 1 }]}>
              View-only mode — you can browse everything, but adding, editing,
              deleting and uploading are disabled.
            </Text>
          </View>
        ) : (
          <View style={{ marginHorizontal: spacing.md, marginBottom: spacing.md }}>
            <Badge label="Admin · full access" tone="success" />
          </View>
        )}

        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View style={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.lg }}>
        <Button
          label="Logout"
          variant="danger"
          icon="log-out"
          onPress={requestLogout}
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  viewerNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
});
