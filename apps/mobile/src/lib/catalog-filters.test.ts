import { buildUrl } from '../api/http';
import type { BrandRef, ProductSummary } from '../api/types';
import {
  activeFilterCount,
  collectBrands,
  DEFAULT_PAGE_SIZE,
  EMPTY_FILTERS,
  matchesQuery,
  productSearchParams,
  toProductQuery,
} from './catalog-filters';

const PAWS: BrandRef = { id: '1', name: 'Paws', slug: 'paws' };
const BITE: BrandRef = { id: '2', name: 'Bite', slug: 'bite' };

function product(slug: string, price: string, brand: BrandRef | null): ProductSummary {
  return {
    id: slug,
    slug,
    name: slug,
    imageUrl: null,
    backdrop: 'pink',
    petType: 'CAT',
    categoryId: null,
    defaultVariantId: slug,
    defaultVariantName: slug,
    price,
    compareAtPrice: null,
    rating: null,
    brand,
  };
}

const always = () => true;

describe('toProductQuery', () => {
  it('leaves filters out when none are set', () => {
    expect(toProductQuery(undefined, 'popular', EMPTY_FILTERS)).toEqual({
      petType: undefined,
      sort: 'popular',
      brand: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      inStock: undefined,
    });
  });

  it('maps a price band to money string bounds', () => {
    const query = toProductQuery('DOG', 'price_asc', { brand: 'paws', priceBand: 'from10to25', inStock: true });
    expect(query).toMatchObject({ petType: 'DOG', brand: 'paws', minPrice: '10.00', maxPrice: '25.00', inStock: true });
  });

  it('has no upper bound for the top band and no lower bound for the bottom band', () => {
    expect(toProductQuery(undefined, 'popular', { ...EMPTY_FILTERS, priceBand: 'over50' })).toMatchObject({
      minPrice: '50.00',
      maxPrice: undefined,
    });
    expect(toProductQuery(undefined, 'popular', { ...EMPTY_FILTERS, priceBand: 'under10' })).toMatchObject({
      minPrice: undefined,
      maxPrice: '10.00',
    });
  });
});

describe('productSearchParams', () => {
  it('puts every filter into the API query string', () => {
    const query = toProductQuery('CAT', 'price_desc', { brand: 'paws', priceBand: 'from25to50', inStock: true });
    const url = buildUrl('/products', productSearchParams(query, 2));
    const search = new URL(url).searchParams;
    expect(search.get('petType')).toBe('CAT');
    expect(search.get('brand')).toBe('paws');
    expect(search.get('minPrice')).toBe('25.00');
    expect(search.get('maxPrice')).toBe('50.00');
    expect(search.get('inStock')).toBe('true');
    expect(search.get('sort')).toBe('price_desc');
    expect(search.get('page')).toBe('2');
    expect(search.get('size')).toBe(String(DEFAULT_PAGE_SIZE));
  });

  it('omits unset filters from the query string', () => {
    const url = buildUrl('/products', productSearchParams(toProductQuery(undefined, 'popular', EMPTY_FILTERS), 0));
    const search = new URL(url).searchParams;
    expect(['brand', 'minPrice', 'maxPrice', 'inStock', 'petType'].filter((key) => search.has(key))).toEqual([]);
  });
});

describe('activeFilterCount', () => {
  it('counts each set filter once', () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(activeFilterCount({ brand: 'paws', priceBand: 'over50', inStock: true })).toBe(3);
  });
});

describe('matchesQuery', () => {
  it('filters by brand', () => {
    expect(matchesQuery(product('a', '5.00', PAWS), { brand: 'paws' }, always)).toBe(true);
    expect(matchesQuery(product('a', '5.00', BITE), { brand: 'paws' }, always)).toBe(false);
    expect(matchesQuery(product('a', '5.00', null), { brand: 'paws' }, always)).toBe(false);
  });

  it('includes both price bounds', () => {
    const query = { minPrice: '10.00', maxPrice: '25.00' };
    expect(matchesQuery(product('a', '10.00', null), query, always)).toBe(true);
    expect(matchesQuery(product('a', '25.00', null), query, always)).toBe(true);
    expect(matchesQuery(product('a', '9.99', null), query, always)).toBe(false);
    expect(matchesQuery(product('a', '25.01', null), query, always)).toBe(false);
  });

  it('drops out-of-stock products only when asked', () => {
    const never = () => false;
    expect(matchesQuery(product('a', '5.00', null), { inStock: true }, never)).toBe(false);
    expect(matchesQuery(product('a', '5.00', null), {}, never)).toBe(true);
  });
});

describe('collectBrands', () => {
  it('adds new brands sorted by name and keeps known ones', () => {
    const result = collectBrands([PAWS], [product('a', '1.00', BITE), product('b', '1.00', PAWS)]);
    expect(result.map((brand) => brand.slug)).toEqual(['bite', 'paws']);
  });

  it('returns the same list when nothing is new', () => {
    const known = [PAWS];
    expect(collectBrands(known, [product('a', '1.00', PAWS), product('b', '1.00', null)])).toBe(known);
  });
});
