import type { BrandRef, Money, PetType, ProductQuery, ProductSort, ProductSummary } from '../api/types';
import type { QueryValue } from '../api/http';
import { compareMoney } from './money';

export const DEFAULT_PAGE_SIZE = 20;

export type PriceBandId = 'under10' | 'from10to25' | 'from25to50' | 'over50';

export interface PriceBand {
  readonly id: PriceBandId;
  readonly min?: Money;
  readonly max?: Money;
}

export const PRICE_BANDS: readonly PriceBand[] = [
  { id: 'under10', max: '10.00' },
  { id: 'from10to25', min: '10.00', max: '25.00' },
  { id: 'from25to50', min: '25.00', max: '50.00' },
  { id: 'over50', min: '50.00' },
];

export interface ShopFilters {
  readonly brand: string | null;
  readonly priceBand: PriceBandId | null;
  readonly inStock: boolean;
}

export const EMPTY_FILTERS: ShopFilters = { brand: null, priceBand: null, inStock: false };

export function activeFilterCount(filters: ShopFilters): number {
  return (filters.brand === null ? 0 : 1) + (filters.priceBand === null ? 0 : 1) + (filters.inStock ? 1 : 0);
}

export function priceBand(id: PriceBandId | null): PriceBand | undefined {
  return PRICE_BANDS.find((band) => band.id === id);
}

export function toProductQuery(petType: PetType | undefined, sort: ProductSort, filters: ShopFilters): ProductQuery {
  const band = priceBand(filters.priceBand);
  return {
    petType,
    sort,
    brand: filters.brand ?? undefined,
    minPrice: band?.min,
    maxPrice: band?.max,
    inStock: filters.inStock ? true : undefined,
  };
}

export function productSearchParams(query: ProductQuery, page: number): Readonly<Record<string, QueryValue>> {
  return {
    q: query.q,
    category: query.category,
    petType: query.petType,
    brand: query.brand,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    inStock: query.inStock,
    sort: query.sort,
    size: query.size ?? DEFAULT_PAGE_SIZE,
    page,
  };
}

export function matchesQuery(product: ProductSummary, query: ProductQuery, inStock: (product: ProductSummary) => boolean): boolean {
  const needle = query.q?.trim().toLowerCase() ?? '';
  if (query.petType !== undefined && product.petType !== query.petType) return false;
  if (needle !== '' && !product.name.toLowerCase().includes(needle)) return false;
  if (query.brand !== undefined && product.brand?.slug !== query.brand) return false;
  if (query.minPrice !== undefined && compareMoney(product.price, query.minPrice) < 0) return false;
  if (query.maxPrice !== undefined && compareMoney(product.price, query.maxPrice) > 0) return false;
  if (query.inStock === true && !inStock(product)) return false;
  return true;
}

export function collectBrands(known: readonly BrandRef[], products: readonly ProductSummary[]): readonly BrandRef[] {
  const bySlug = new Map<string, BrandRef>(known.map((brand) => [brand.slug, brand]));
  for (const product of products) {
    if (product.brand != null && !bySlug.has(product.brand.slug)) bySlug.set(product.brand.slug, product.brand);
  }
  if (bySlug.size === known.length) return known;
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name));
}
