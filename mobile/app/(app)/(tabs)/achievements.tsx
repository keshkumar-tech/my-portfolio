import React, { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { certificatesApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useTheme } from "../../../src/theme";
import {
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  SearchBar,
  SectionTitle,
} from "../../../src/components/ui";
import type { Certificate } from "../../../src/types";

const ACHIEVEMENTS_DEFAULTS = {
  heading: "Certificates & Achievements",
  subheading: "Certifications, courses and milestones.",
};

/**
 * Achievements page — mobile equivalent of `/achievements`.
 *
 * The web page is a grid of certificate cards with an image lightbox; here it
 * is a searchable list with a full-screen pinch-free image viewer, keeping the
 * same content and the same enlarge-image interaction.
 */
export default function AchievementsScreen() {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const content = useSiteContent("achievements", ACHIEVEMENTS_DEFAULTS);

  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<Certificate | null>(null);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => certificatesApi.list(),
    [],
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = data ?? [];
    if (!q) return all;
    return all.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.date || "").includes(q),
    );
  }, [data, query]);

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <View style={{ height: insets.top + spacing.lg }} />
        <ListSkeleton count={3} height={150} />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, justifyContent: "center" },
        ]}
      >
        <ErrorState
          message={error}
          isNetworkError={isNetworkError}
          onRetry={() => refresh()}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        key={isTablet ? "certs-grid-2" : "certs-grid-1"}
        numColumns={isTablet ? 2 : 1}
        columnWrapperStyle={isTablet ? { gap: spacing.md } : undefined}
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: spacing.huge,
          width: "100%",
          maxWidth: isTablet ? 960 : undefined,
          alignSelf: "center",
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            <SectionTitle
              title={content.heading}
              subtitle={content.subheading}
            />
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search certificates…"
            />
          </View>
        }
        renderItem={({ item, index }) => {
          const uri = mediaUrl(item.image);
          return (
            <View style={isTablet ? { flex: 1 } : undefined}>
              <Card variant="vivid" accentIndex={index} padded={false}>
                {uri ? (
                  <Pressable onPress={() => setPreview(item)}>
                    <Image
                      source={{ uri }}
                      style={[styles.image, { backgroundColor: colors.surface }]}
                      resizeMode="cover"
                    />
                    <View style={styles.zoomHint}>
                      <Ionicons
                        name="expand-outline"
                        size={14}
                        color={colors.white}
                      />
                      <Text style={[typography.monoXs, { color: colors.white }]}>
                        Tap to enlarge
                      </Text>
                    </View>
                  </Pressable>
                ) : null}

                <View style={{ padding: spacing.lg, gap: spacing.xs }}>
                  <Text style={[typography.h4, { color: colors.text }]}>
                    {item.title}
                  </Text>
                  <View style={styles.dateRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={colors.accent}
                    />
                    <Text style={[typography.monoXs, { color: colors.accent }]}>
                      {item.date}
                    </Text>
                  </View>
                  {item.description ? (
                    <Text
                      style={[
                        typography.bodySm,
                        { color: colors.muted, lineHeight: 21 },
                      ]}
                    >
                      {item.description}
                    </Text>
                  ) : null}
                </View>
              </Card>
            </View>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="ribbon-outline"
            title={
              data?.length ? "No matching certificates" : "No certificates yet"
            }
            message={
              data?.length
                ? "Try a different search term."
                : "Certificates added from the admin panel will appear here."
            }
            actionLabel={query ? "Clear search" : undefined}
            onAction={query ? () => setQuery("") : undefined}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => refresh({ silent: true })}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />

      {/* Full-screen viewer (the web lightbox equivalent) */}
      <Modal
        visible={!!preview}
        transparent
        animationType="fade"
        onRequestClose={() => setPreview(null)}
        statusBarTranslucent
      >
        <View style={[styles.viewer, { backgroundColor: "rgba(0,0,0,0.94)" }]}>
          <Pressable
            style={[styles.viewerClose, { top: insets.top + 12 }]}
            onPress={() => setPreview(null)}
            accessibilityLabel="Close preview"
          >
            <Ionicons name="close" size={26} color={colors.white} />
          </Pressable>

          {preview ? (
            <Image
              source={{ uri: mediaUrl(preview.image)! }}
              style={styles.viewerImage}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  image: { width: "100%", aspectRatio: 16 / 10 },
  zoomHint: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  viewer: { flex: 1, alignItems: "center", justifyContent: "center" },
  viewerClose: { position: "absolute", right: 20, zIndex: 2 },
  viewerImage: { width: "100%", height: "80%" },
});
