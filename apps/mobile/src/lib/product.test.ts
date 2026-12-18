import type { ProductDetail, ProductSummary, ProductVariant } from '../api/types';
import {
  clampQuantity,
  filledStars,
  formatRating,
  initialVariant,
  isInStock,
  MAX_LINE_QUANTITY,
  maxQuantity,
  relatedProducts,
} from './product';

function variant(id: string, stock: number): ProductVariant {
  return { id, sku: id.toUpperCase(), name: id, price: '10.00', compareAtPrice: null, stock };
}

function product(variants: readonly ProductVariant[], defaultVariantId: string): ProductDetail {
  return {
    id: 'p',
    slug: 'p',
    name: 'P',
    imageUrl: null,
    backdrop: 'pink',
    petType: 'CAT',
    categoryId: null,
    defaultVariantId,
    defaultVariantName: defaultVariantId,
    price: '10.00',
    compareAtPrice: null,
    rating: null,
    description: '',
    images: [],
    variants,
  };
}

function summary(slug: string): ProductSummary {
  return { ...product([], slug), slug };
}

describe('variant stock', () => {
  it('treats zero stock as unavailable', () => {
    expect(isInStock(variant('a', 0))).toBe(false);
    expect(isInStock(variant('a', 1))).toBe(true);
  });

  it('starts on the default variant when it is in stock', () => {
    expect(initialVariant(product([variant('a', 3), variant('b', 3)], 'b'))?.id).toBe('b');
  });

  it('skips an out-of-stock default for the first variant in stock', () => {
    expect(initialVariant(product([variant('a', 0), variant('b', 0), variant('c', 2)], 'a'))?.id).toBe('c');
  });

  it('falls back to the default when nothing is in stock', () => {
    expect(initialVariant(product([variant('a', 0), variant('b', 0)], 'b'))?.id).toBe('b');
  });

  it('has no variant for a product without variants', () => {
    expect(initialVariant(product([], 'a'))).toBeUndefined();
  });
});

describe('quantity', () => {
  it('caps the maximum at stock', () => {
    expect(maxQuantity(variant('a', 4))).toBe(4);
  });

  it('caps the maximum at the line limit', () => {
    expect(maxQuantity(variant('a', 500))).toBe(MAX_LINE_QUANTITY);
  });

  it('never goes below one', () => {
    expect(maxQuantity(variant('a', 0))).toBe(1);
    expect(clampQuantity(0, variant('a', 5))).toBe(1);
  });

  it('clamps a quantity to the new variant stock', () => {
    expect(clampQuantity(8, variant('a', 3))).toBe(3);
    expect(clampQuantity(2.7, variant('a', 3))).toBe(2);
  });
});

describe('rating', () => {
  it('rounds to whole stars within the scale', () => {
    expect(filledStars(4.6)).toBe(5);
    expect(filledStars(4.4)).toBe(4);
    expect(filledStars(9)).toBe(5);
    expect(filledStars(-1)).toBe(0);
  });

  it('shows no stars without a rating', () => {
    expect(filledStars(null)).toBe(0);
    expect(filledStars(Number.NaN)).toBe(0);
  });

  it('formats with one decimal', () => {
    expect(formatRating(4.56)).toBe('4.6');
    expect(formatRating(4)).toBe('4.0');
  });
});

describe('relatedProducts', () => {
  it('excludes the product itself and respects the limit', () => {
    const list = ['a', 'b', 'c', 'd'].map(summary);
    expect(relatedProducts(list, { slug: 'b' }, 2).map((item) => item.slug)).toEqual(['a', 'c']);
  });
});
