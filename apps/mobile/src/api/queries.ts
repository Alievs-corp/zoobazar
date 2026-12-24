import { useCallback, useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { buildHomeFallback } from '../content/home-fallback';
import { MOCK_ORDERS, MOCK_TRENDING, findMockOrder } from '../content/orders';
import { filterMockProducts, findMockProduct, mockCategories } from '../content/products';
import { useT } from '../lib/i18n';
import { productSearchParams } from '../lib/catalog-filters';
import { applyHomeContent, parseAnnouncement, parseHomeBlocks } from '../lib/home-content';
import { useLocale } from '../lib/locale';
import { withBackdrop, withItemBackdrop, withPageBackdrops } from './backdrop';
import { apiRequest } from './client';
import type {
  Category,
  OrderDetail,
  OrderSummary,
  Page,
  PetType,
  ProductDetail,
  ProductQuery,
  ProductSummary,
  ReorderLine,
  ReorderProduct,
  Shelf,
} from './types';

export const queryKeys = {
  home: ['content', 'home'] as const,
  announcement: ['content', 'announcement'] as const,
  shelf: (query: ProductQuery, locale: string) => ['content', 'shelf', locale, query] as const,
  products: (query: ProductQuery, locale: string) => ['products', 'list', locale, query] as const,
  product: (slug: string, locale: string) => ['products', 'detail', locale, slug] as const,
  categories: (locale: string) => ['categories', locale] as const,
  orders: ['orders', 'list'] as const,
  order: (id: string) => ['orders', 'detail', id] as const,
  reorder: (locale: string) => ['orders', 'reorder', locale] as const,
  trending: (locale: string) => ['search', 'trending', locale] as const,
};

export function useHomeContent() {
  const t = useT();
  const locale = useLocale();
  const fallback = useMemo(() => buildHomeFallback(t), [t]);
  const blocksQuery = useQuery({
    queryKey: queryKeys.home,
    queryFn: () => apiRequest<unknown>('/content/home'),
  });
  const announcementQuery = useQuery({
    queryKey: queryKeys.announcement,
    queryFn: () => apiRequest<unknown>('/content/announcement'),
  });
  const blocks = useMemo(() => parseHomeBlocks(blocksQuery.data, locale), [blocksQuery.data, locale]);
  const shelfQueries = useQueries({
    queries: (blocks.shelves ?? []).map((spec) => ({
      queryKey: queryKeys.shelf(spec.query, locale),
      queryFn: () =>
        apiRequest<Page<ProductSummary>>('/products', { query: productSearchParams(spec.query, 0) }).then(withPageBackdrops),
    })),
  });

  const shelves = useMemo<readonly Shelf[] | null>(() => {
    if (blocks.shelves === null) return null;
    const loaded = blocks.shelves.flatMap((spec, index) => {
      const products = shelfQueries[index]?.data?.content ?? [];
      return products.length === 0 ? [] : [{ id: spec.id, title: spec.title, products }];
    });
    return loaded.length === 0 ? null : loaded;
  }, [blocks.shelves, shelfQueries]);

  const content = useMemo(
    () =>
      applyHomeContent(
        fallback,
        blocks,
        shelves,
        announcementQuery.isSuccess ? parseAnnouncement(announcementQuery.data, locale) : null,
      ),
    [fallback, blocks, shelves, announcementQuery.isSuccess, announcementQuery.data, locale],
  );

  return {
    content,
    isFallback: blocksQuery.data === undefined,
    isRefreshing: blocksQuery.isRefetching || announcementQuery.isRefetching,
    refresh: () => {
      void blocksQuery.refetch();
      void announcementQuery.refetch();
      shelfQueries.forEach((shelf) => void shelf.refetch());
    },
  };
}

export function useCategories() {
  const t = useT();
  const locale = useLocale();
  const fallback = useMemo(() => mockCategories((petType: PetType) => t(`shop.pet.${petType}`)), [t]);
  const query = useQuery({
    queryKey: queryKeys.categories(locale),
    queryFn: () => apiRequest<readonly Category[]>('/categories'),
  });
  return { categories: query.data ?? fallback, isFallback: query.data === undefined };
}

export function useProducts(query: ProductQuery, enabled: boolean = true) {
  const locale = useLocale();
  const result = useInfiniteQuery({
    queryKey: queryKeys.products(query, locale),
    enabled,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      apiRequest<Page<ProductSummary>>('/products', { query: productSearchParams(query, pageParam) }).then(withPageBackdrops),
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  });

  const products = useMemo<readonly ProductSummary[]>(() => {
    if (result.data !== undefined) return result.data.pages.flatMap((page) => page.content);
    if (result.isError) return filterMockProducts(query).content;
    return [];
  }, [result.data, result.isError, query]);

  return {
    products,
    isLoading: enabled && result.isPending,
    isFallback: result.data === undefined && result.isError,
    isError: result.isError,
    hasNextPage: result.hasNextPage,
    isFetchingNextPage: result.isFetchingNextPage,
    fetchNextPage: () => void result.fetchNextPage(),
    refresh: () => void result.refetch(),
    isRefreshing: result.isRefetching,
  };
}

export function useProduct(slug: string) {
  const locale = useLocale();
  const query = useQuery({
    queryKey: queryKeys.product(slug, locale),
    queryFn: () => apiRequest<ProductDetail>(`/products/${encodeURIComponent(slug)}`).then(withBackdrop),
  });
  const product: ProductDetail | null = query.data ?? (query.isError ? findMockProduct(slug) : null);
  return { product, isLoading: query.isPending };
}

export function useOrders() {
  const query = useQuery({
    queryKey: queryKeys.orders,
    queryFn: () => apiRequest<Page<OrderSummary>>('/orders'),
  });
  const orders: readonly OrderSummary[] =
    query.data?.content ?? (query.isError ? MOCK_ORDERS : []);
  return {
    orders,
    isFallback: query.data === undefined,
    isLoading: query.isPending,
    isRefreshing: query.isRefetching,
    refresh: useCallback(() => void query.refetch(), [query.refetch]),
  };
}

function withOrderBackdrops(order: OrderDetail): OrderDetail {
  return { ...order, items: order.items.map(withItemBackdrop) };
}

export function useOrder(id: string) {
  const query = useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => apiRequest<OrderDetail>(`/orders/${encodeURIComponent(id)}`).then(withOrderBackdrops),
  });
  const order: OrderDetail | null = query.data ?? (query.isError ? findMockOrder(id) : null);
  return {
    order,
    isFallback: query.data === undefined,
    isLoading: query.isPending,
    refresh: useCallback(() => void query.refetch(), [query.refetch]),
  };
}

export function useCancelOrder(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<OrderDetail>(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' }).then(withOrderBackdrops),
    onSuccess: (order) => {
      client.setQueryData(queryKeys.order(id), order);
      void client.invalidateQueries({ queryKey: queryKeys.orders });
    },
  });
}

export function useReorderProducts() {
  const locale = useLocale();
  const query = useQuery({
    queryKey: queryKeys.reorder(locale),
    queryFn: async () => {
      const products = await apiRequest<readonly ReorderProduct[]>('/reorder/products');
      return products.map((entry) => ({ ...entry, item: withItemBackdrop(entry.item) }));
    },
  });
  return {
    items: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError && query.data === undefined,
    isRefreshing: query.isRefetching,
    refresh: useCallback(() => void query.refetch(), [query.refetch]),
  };
}

export function useReorderOrder(id: string) {
  return useMutation({
    mutationFn: async () => {
      const lines = await apiRequest<readonly ReorderLine[]>(`/orders/${encodeURIComponent(id)}/reorder`, { method: 'POST' });
      return lines.map(withItemBackdrop);
    },
  });
}

export function useTrending() {
  const locale = useLocale();
  const query = useQuery({
    queryKey: queryKeys.trending(locale),
    queryFn: () => apiRequest<readonly string[]>('/search/trending'),
  });
  return query.data ?? MOCK_TRENDING;
}
