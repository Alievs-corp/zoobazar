import { useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { buildHomeFallback } from '../content/home-fallback';
import { MOCK_ORDERS, MOCK_REORDER, MOCK_TRENDING, findMockOrder } from '../content/orders';
import { filterMockProducts, findMockProduct, mockCategories } from '../content/products';
import { useT } from '../lib/i18n';
import { useLocale } from '../lib/locale';
import { apiRequest } from './client';
import type {
  Category,
  HomeContent,
  OrderDetail,
  OrderSummary,
  Page,
  PetType,
  ProductDetail,
  ProductQuery,
  ProductSummary,
  ReorderProduct,
} from './types';

export const queryKeys = {
  home: (locale: string) => ['content', 'home', locale] as const,
  products: (query: ProductQuery, locale: string) => ['products', 'list', locale, query] as const,
  product: (slug: string, locale: string) => ['products', 'detail', locale, slug] as const,
  categories: (locale: string) => ['categories', locale] as const,
  orders: ['orders', 'list'] as const,
  order: (id: string) => ['orders', 'detail', id] as const,
  reorder: ['orders', 'reorder'] as const,
  trending: (locale: string) => ['search', 'trending', locale] as const,
};

export function useHomeContent() {
  const t = useT();
  const locale = useLocale();
  const fallback = useMemo(() => buildHomeFallback(t), [t]);
  const query = useQuery({
    queryKey: queryKeys.home(locale),
    queryFn: () => apiRequest<HomeContent>('/content/home'),
  });
  return {
    content: query.data ?? fallback,
    isFallback: query.data === undefined,
    isRefreshing: query.isRefetching,
    refresh: () => void query.refetch(),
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
      apiRequest<Page<ProductSummary>>('/products', {
        query: {
          q: query.q,
          category: query.category,
          petType: query.petType,
          sort: query.sort,
          size: query.size ?? 20,
          page: pageParam,
        },
      }),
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
    queryFn: () => apiRequest<ProductDetail>(`/products/${encodeURIComponent(slug)}`),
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
    isLoading: query.isPending,
    isRefreshing: query.isRefetching,
    refresh: () => void query.refetch(),
  };
}

export function useOrder(id: string) {
  const query = useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => apiRequest<OrderDetail>(`/orders/${encodeURIComponent(id)}`),
  });
  const order: OrderDetail | null = query.data ?? (query.isError ? findMockOrder(id) : null);
  return { order, isLoading: query.isPending };
}

export function useCancelOrder(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<OrderDetail>(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
    onSuccess: (order) => {
      client.setQueryData(queryKeys.order(id), order);
      void client.invalidateQueries({ queryKey: queryKeys.orders });
    },
  });
}

export function useReorderProducts() {
  const query = useQuery({
    queryKey: queryKeys.reorder,
    queryFn: () => apiRequest<readonly ReorderProduct[]>('/reorder/products'),
  });
  const items: readonly ReorderProduct[] = query.data ?? (query.isError ? MOCK_REORDER : []);
  return { items, isLoading: query.isPending };
}

export function useTrending() {
  const locale = useLocale();
  const query = useQuery({
    queryKey: queryKeys.trending(locale),
    queryFn: () => apiRequest<readonly string[]>('/search/trending'),
  });
  return query.data ?? MOCK_TRENDING;
}
