import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useProducts } from '../../api/queries';
import type { PetType, ProductSort } from '../../api/types';
import { Chip } from '../../components/button';
import { FadeIn, FadeUp, Skeleton } from '../../components/motion';
import { ProductTile } from '../../components/product-tile';
import { EmptyState } from '../../components/states';
import { useT } from '../../lib/i18n';
import { colors, radius, spacing } from '../../theme';

type PetFilter = PetType | 'ALL';

const FILTERS: readonly PetFilter[] = ['ALL', 'CAT', 'DOG', 'BIRD', 'FISH', 'SMALL', 'ACCESSORY'];
const SORTS: readonly ProductSort[] = ['popular', 'price_asc', 'price_desc'];
const SKELETON_COUNT = 4;
const FIRST_SCREEN_TILES = 4;
const COLUMN_GAP = spacing[3];
const TILE_ASPECT = 0.8;

function isPetFilter(value: unknown): value is PetFilter {
  return typeof value === 'string' && (FILTERS as readonly string[]).includes(value);
}

export default function ShopScreen() {
  const t = useT('shop');
  const params = useLocalSearchParams<{ pet?: string }>();
  const { width } = useWindowDimensions();
  const [pet, setPet] = useState<PetFilter>(isPetFilter(params.pet) ? params.pet : 'ALL');
  const [sort, setSort] = useState<ProductSort>('popular');

  useEffect(() => {
    if (isPetFilter(params.pet)) setPet(params.pet);
  }, [params.pet]);

  const query = useMemo(() => ({ petType: pet === 'ALL' ? undefined : pet, sort }), [pet, sort]);
  const { products, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage, refresh, isRefreshing } = useProducts(query);

  const tileWidth = Math.floor((width - spacing[4] * 2 - COLUMN_GAP) / 2);

  const header = (
    <View style={styles.header}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((filter) => (
          <Chip key={filter} label={t(`pet.${filter}`)} selected={pet === filter} onPress={() => setPet(filter)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {SORTS.map((option) => (
          <Chip key={option} tone="soft" label={t(`sort.${option}`)} selected={sort === option} onPress={() => setSort(option)} />
        ))}
      </ScrollView>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.skeletons}>
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <Skeleton key={index} width={tileWidth} height={tileWidth / TILE_ASPECT} radius={radius.xl} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      data={products}
      keyExtractor={(product) => product.id}
      numColumns={2}
      columnWrapperStyle={styles.column}
      contentContainerStyle={styles.list}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState title={t('empty')} detail={t('emptyDetail')} />}
      ListFooterComponent={isFetchingNextPage ? <ActivityIndicator color={colors.orange500} /> : null}
      onEndReached={() => {
        if (hasNextPage) fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      refreshing={isRefreshing}
      onRefresh={refresh}
      renderItem={({ item, index }) =>
        index < FIRST_SCREEN_TILES ? (
          <FadeUp index={index}>
            <ProductTile product={item} width={tileWidth} variant="grid" />
          </FadeUp>
        ) : (
          <FadeIn>
            <ProductTile product={item} width={tileWidth} variant="grid" />
          </FadeIn>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { gap: spacing[3], paddingVertical: spacing[3] },
  chips: { gap: spacing[2], paddingHorizontal: spacing[4] },
  column: { gap: COLUMN_GAP, paddingHorizontal: spacing[4], marginBottom: COLUMN_GAP },
  list: { paddingBottom: spacing[8] },
  skeletons: { flexDirection: 'row', flexWrap: 'wrap', gap: COLUMN_GAP, paddingHorizontal: spacing[4] },
});
