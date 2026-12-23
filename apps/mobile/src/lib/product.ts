import type { ProductDetail, ProductSummary, ProductVariant } from '../api/types';

export const MAX_LINE_QUANTITY = 99;
export const RATING_SCALE = 5;
export const RELATED_LIMIT = 6;

export function isInStock(variant: ProductVariant): boolean {
  return variant.stock > 0;
}

export function initialVariant(product: ProductDetail): ProductVariant | undefined {
  const preferred = product.variants.find((variant) => variant.id === product.defaultVariantId);
  if (preferred !== undefined && isInStock(preferred)) return preferred;
  return product.variants.find(isInStock) ?? preferred ?? product.variants[0];
}

export function maxQuantity(variant: ProductVariant): number {
  return Math.max(1, Math.min(variant.stock, MAX_LINE_QUANTITY));
}

export function clampQuantity(quantity: number, variant: ProductVariant): number {
  return Math.min(Math.max(1, Math.floor(quantity)), maxQuantity(variant));
}

export function filledStars(rating: number | null): number {
  if (rating === null || !Number.isFinite(rating)) return 0;
  return Math.min(RATING_SCALE, Math.max(0, Math.round(rating)));
}

export function formatRating(rating: number): string {
  return (Math.round(rating * 10) / 10).toFixed(1);
}

export function relatedProducts(
  candidates: readonly ProductSummary[],
  product: Pick<ProductSummary, 'slug'>,
  limit: number = RELATED_LIMIT,
): readonly ProductSummary[] {
  return candidates.filter((candidate) => candidate.slug !== product.slug).slice(0, limit);
}
