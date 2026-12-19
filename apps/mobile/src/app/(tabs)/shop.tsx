import { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useProducts } from '../../api/queries';
import type { BrandRef, PetType, ProductSort } from '../../api/types';
import { Chip, PillButton } from '../../components/button';
import { FadeUp, Skeleton } from '../../components/motion';
import { ProductTile } from '../../components/product-tile';
import { ShopFilterSheet } from '../../components/shop-filter-sheet';
import { EmptyState, OfflineNotice } from '../../components/states';
import {
  activeFilterCount,
  collectBrands,
  EMPTY_FILTERS,
  toProductQuery,
  type ShopFilters,
} from '../../lib/catalog-filters';
import { useT } from '../../lib/i18n';
import { colors, radius, spacing } from '../../theme';

type PetFilter = PetType | 'ALL';

const FILTERS: readonly PetFilter[] = ['ALL', 'CAT', 'DOG', 'BIRD', 'FISH', 'SMALL', 'ACCESSORY'];
const SORTS: readonly ProductSort[] = ['popular', 'price_asc', 'price_desc'];
const SKELETON_COUNT = 4;
const NEXT_PAGE_SKELETONS = 2;
const FIRST_SCREEN_TILES = 4;
const COLUMN_GAP = spacing[3];
const TILE_ASPECT = 0.8;

function isPetFilter(value: unknown): value is PetFilter {
  return typeof value === 'string' && (FILTERS as readonly string[]).includes(value);
}

function TileSkeletons({ count, width }: { readonly count: number; readonly width: number }) {
  return (
    <View style={styles.skeletons}>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} width={width} height={width / TILE_ASPECT} radius={radius.xl} />
      ))}
    </View>
  );
}

export default function ShopScreen() {
  const t = useT('shop');
  const common = useT('common');
  const params = useLocalSearchParams<{ pet?: string }>();
  const { width } = useWindowDimensions();
  const [pet, setPet] = useState<PetFilter>(isPetFilter(params.pet) ? params.pet : 'ALL');
  const [sort, setSort] = useState<ProductSort>('popular');
  const [filters, setFilters] = useState<ShopFilters>(EMPTY_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [brands, setBrands] = useState<readonly BrandRef[]>([]);

  useEffect(() => {
    if (isPetFilter(params.pet)) setPet(params.pet);
  }, [params.pet]);

  const query = useMemo(() => toProductQuery(pet === 'ALL' ? undefined : pet, sort, filters), [pet, sort, filters]);
  const { products, isLoading, isFallback, hasNextPage, isFetchingNextPage, fetchNextPage, refresh, isRefreshing } =
    useProducts(query);

  useEffect(() => {
    setBrands((known) => collectBrands(known, products));
  }, [products]);

  const tileWidth = Math.floor((width - spacing[4] * 2 - COLUMN_GAP) / 2);
  const activeCount = activeFilterCount(filters);
  const clear = () => setFilters(EMPTY_FILTERS);

  const header = (
    <View style={styles.header}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((filter) => (
          <Chip key={filter} label={t(`pet.${filter}`)} selected={pet === filter} onPress={() => setPet(filter)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip
          label={activeCount > 0 ? t('filtersCount', { count: activeCount }) : t('filters')}
          selected={activeCount > 0}
          onPress={() => setSheetOpen(true)}
        />
        {SORTS.map((option) => (
          <Chip key={option} tone="soft" label={t(`sort.${option}`)} selected={sort === option} onPress={() => setSort(option)} />
        ))}
      </ScrollView>
      {isFallback ? (
        <View style={styles.notice}>
          <OfflineNotice detail={common('offline')} />
        </View>
      ) : null}
    </View>
  );

  const sheet = (
    <ShopFilterSheet
      visible={sheetOpen}
      filters={filters}
      brands={brands}
      onChange={setFilters}
      onClose={() => setSheetOpen(false)}
    />
  );

  if (isLoading) {
    return (
      <View style={styles.screen}>
        {header}
        <TileSkeletons count={SKELETON_COUNT} width={tileWidth} />
        {sheet}
      </View>
    );
  }

  const empty =
    activeCount > 0 ? (
      <EmptyState
        title={t('emptyFiltered')}
        detail={t('emptyFilteredDetail')}
        action={<PillButton label={t('clearFilters')} variant="outline" onPress={clear} />}
      />
    ) : (
      <EmptyState title={t('empty')} detail={t('emptyDetail')} />
    );

  return (
    <View style={styles.screen}>
      <FlatList
        style={styles.screen}
        data={products}
        keyExtractor={(product) => product.id}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={isFetchingNextPage ? <TileSkeletons count={NEXT_PAGE_SKELETONS} width={tileWidth} /> : null}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) fetchNextPage();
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
            <ProductTile product={item} width={tileWidth} variant="grid" />
          )
        }
      />
      {sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { gap: spacing[3], paddingVertical: spacing[3] },
  chips: { gap: spacing[2], paddingHorizontal: spacing[4] },
  notice: { paddingHorizontal: spacing[4] },
  column: { gap: COLUMN_GAP, paddingHorizontal: spacing[4], marginBottom: COLUMN_GAP },
  list: { paddingBottom: spacing[8] },
  skeletons: { flexDirection: 'row', flexWrap: 'wrap', gap: COLUMN_GAP, paddingHorizontal: spacing[4] },
});
