import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../theme";
import { useAsync, AsyncState } from "../hooks/useAsync";
import { useDebouncedValue } from "../hooks/useCommon";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  SearchBar,
  SectionTitle,
} from "./ui";

export interface CrudListProps<T> {
  title: string;
  subtitle?: string;
  /** Fetches the full collection (the DRF viewsets are not paginated here). */
  fetcher: () => Promise<T[]>;
  renderItem: (item: T, index: number) => React.ReactElement;
  keyExtractor: (item: T) => string;
  /** Client-side search predicate — mirrors the web's table search box. */
  match?: (item: T, query: string) => boolean;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyMessage?: string;
  /** Extra header content (tabs, action buttons, helper text). */
  header?: React.ReactNode;
  /** Rendered between the header and the list (e.g. a view-only banner). */
  notice?: React.ReactNode;
  /** Called once after a successful load, e.g. to seed local state. */
  onLoaded?: (items: T[]) => void;
  /** Lets a screen mutate the cached list after create/update/delete. */
  stateRef?: (state: AsyncState<T[]>) => void;
  loadingCount?: number;
  skeletonHeight?: number;
  /** Optional custom skeleton placeholder to match a specific list's card layout. */
  loadingSkeleton?: React.ReactNode;
}

/**
 * Shared list scaffold for every admin collection screen.
 *
 * Because the DRF viewsets here return plain arrays (not paginated objects),
 * search/sort/filter run client-side over the fetched collection — the same
 * behaviour the website's admin tables provide. Every screen automatically
 * gets: loading skeleton, error + retry, offline detection, empty state,
 * pull-to-refresh and debounced search.
 */
export function CrudList<T>({
  title,
  subtitle,
  fetcher,
  renderItem,
  keyExtractor,
  match,
  searchPlaceholder = "Search…",
  emptyTitle,
  emptyMessage,
  header,
  notice,
  onLoaded,
  stateRef,
  loadingCount = 4,
  skeletonHeight = 110,
  loadingSkeleton,
}: CrudListProps<T>) {
  const { colors, spacing } = useTheme();
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query);

  const state = useAsync(fetcher, [], {
    fallbackMessage: `We could not load ${title.toLowerCase()}.`,
  });
  const { data, loading, error, isNetworkError, refresh, loaded } = state;

  // Expose the state to the parent so mutations can update the list in place.
  React.useEffect(() => {
    stateRef?.(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.data, state.loading, state.error]);

  const loadedRef = React.useRef(false);
  React.useEffect(() => {
    if (loaded && !loadedRef.current && data) {
      loadedRef.current = true;
      onLoaded?.(data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, data]);

  const items = useMemo(() => {
    const all = data ?? [];
    const q = debounced.trim().toLowerCase();
    if (!q || !match) return all;
    return all.filter((item) => match(item, q));
  }, [data, debounced, match]);

  const onRefresh = useCallback(() => refresh({ silent: true }), [refresh]);

  if (loading && !loaded) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
        }}
        scrollEnabled={false}
      >
        {loadingSkeleton ?? (
          <ListSkeleton count={loadingCount} height={skeletonHeight} />
        )}
      </ScrollView>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState
          message={error}
          isNetworkError={isNetworkError}
          onRetry={() => refresh()}
        />
      </View>
    );
  }

  const total = data?.length ?? 0;

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={items}
      keyExtractor={keyExtractor}
      renderItem={({ item, index }) => renderItem(item, index)}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingBottom: spacing.huge,
      }}
      ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
          <SectionTitle
            title={title}
            subtitle={subtitle}
            right={
              total > 0 ? (
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {items.length}/{total}
                </Text>
              ) : undefined
            }
          />
          {notice}
          {header}
          {match ? (
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
            />
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icon="folder-open-outline"
          title={
            total === 0
              ? (emptyTitle ?? "Nothing here yet")
              : "No matches found"
          }
          message={
            total === 0
              ? (emptyMessage ?? "Create the first entry to see it here.")
              : "Try a different search term."
          }
          actionLabel={query ? "Clear search" : undefined}
          onAction={query ? () => setQuery("") : undefined}
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={loading && loaded}
          onRefresh={onRefresh}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
