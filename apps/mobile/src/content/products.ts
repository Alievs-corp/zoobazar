import type {
  BrandRef,
  Category,
  Page,
  PetType,
  ProductDetail,
  ProductQuery,
  ProductSummary,
  ProductVariant,
} from '../api/types';
import type { BackdropKey } from '../theme/backdrops';
import { matchesQuery } from '../lib/catalog-filters';
import { compareMoney } from '../lib/money';

function uuid(group: string, index: number): string {
  return `${group.repeat(8)}-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

interface Seed {
  readonly slug: string;
  readonly name: string;
  readonly petType: PetType;
  readonly backdrop: BackdropKey;
  readonly description: string;
  readonly variants: readonly {
    readonly name: string;
    readonly price: string;
    readonly compareAt: string | null;
    readonly stock?: number;
  }[];
}

const DEFAULT_MOCK_STOCK = 25;

const MOCK_BRANDS: readonly BrandRef[] = [
  { id: uuid('d', 1), name: 'Happy Paws', slug: 'happy-paws' },
  { id: uuid('d', 2), name: 'Wild Bite', slug: 'wild-bite' },
  { id: uuid('d', 3), name: 'Zoo Kitchen', slug: 'zoo-kitchen' },
];

const SEEDS: readonly Seed[] = [
  {
    slug: 'salmon-feast',
    name: 'Salmon Feast',
    petType: 'CAT',
    backdrop: 'pink',
    description: 'Freeze dried salmon chunks for cats. One ingredient, plenty of flavour.',
    variants: [
      { name: '100 g', price: '6.90', compareAt: '8.50' },
      { name: '400 g', price: '21.50', compareAt: '26.00', stock: 0 },
    ],
  },
  {
    slug: 'duck-liver-bites',
    name: 'Duck Liver Bites',
    petType: 'CAT',
    backdrop: 'sky',
    description: 'Soft duck liver bites that work as treats or a topper.',
    variants: [
      { name: '80 g', price: '5.90', compareAt: null },
      { name: '250 g', price: '14.90', compareAt: '17.90' },
    ],
  },
  {
    slug: 'chicken-heart-crunch',
    name: 'Chicken Heart Crunch',
    petType: 'DOG',
    backdrop: 'yellow',
    description: 'Crunchy chicken heart snacks for training and rewards.',
    variants: [
      { name: '150 g', price: '9.90', compareAt: null },
      { name: '500 g', price: '27.00', compareAt: '31.00' },
    ],
  },
  {
    slug: 'tuna-splash',
    name: 'Tuna Splash',
    petType: 'CAT',
    backdrop: 'purple',
    description: 'Wet tuna in its own broth. Zero fillers.',
    variants: [{ name: '85 g', price: '2.40', compareAt: null }],
  },
  {
    slug: 'beef-bowl',
    name: 'Beef Bowl',
    petType: 'DOG',
    backdrop: 'pink',
    description: 'Slow cooked beef with rice and carrots for adult dogs.',
    variants: [
      { name: '1 kg', price: '18.90', compareAt: '22.00' },
      { name: '3 kg', price: '49.00', compareAt: '58.00' },
    ],
  },
  {
    slug: 'seed-mix-deluxe',
    name: 'Seed Mix Deluxe',
    petType: 'BIRD',
    backdrop: 'cream',
    description: 'A balanced seed blend for parrots and finches.',
    variants: [{ name: '800 g', price: '8.50', compareAt: null }],
  },
  {
    slug: 'aqua-flakes',
    name: 'Aqua Flakes',
    petType: 'FISH',
    backdrop: 'sky',
    description: 'Colour boosting flakes for tropical fish.',
    variants: [{ name: '100 ml', price: '4.20', compareAt: null }],
  },
  {
    slug: 'chew-rope-toy',
    name: 'Chew Rope Toy',
    petType: 'ACCESSORY',
    backdrop: 'yellow',
    description: 'Cotton rope toy that cleans teeth while they play.',
    variants: [{ name: 'Medium', price: '7.50', compareAt: '9.00' }],
  },
  {
    slug: 'hay-crunch',
    name: 'Hay Crunch',
    petType: 'SMALL',
    backdrop: 'cream',
    description: 'Sweet meadow hay for rabbits and guinea pigs.',
    variants: [{ name: '1 kg', price: '6.00', compareAt: null }],
  },
];

function buildVariants(seedIndex: number, seed: Seed): readonly ProductVariant[] {
  return seed.variants.map((variant, variantIndex) => ({
    id: uuid('b', seedIndex * 10 + variantIndex + 1),
    sku: `${seed.slug}-${variantIndex + 1}`.toUpperCase(),
    name: variant.name,
    price: variant.price,
    compareAtPrice: variant.compareAt,
    stock: variant.stock ?? DEFAULT_MOCK_STOCK,
  }));
}

export const MOCK_PRODUCTS: readonly ProductDetail[] = SEEDS.map((seed, index) => {
  const variants = buildVariants(index + 1, seed);
  const first = variants[0] as ProductVariant;
  return {
    id: uuid('a', index + 1),
    slug: seed.slug,
    name: seed.name,
    imageUrl: null,
    backdrop: seed.backdrop,
    petType: seed.petType,
    categoryId: null,
    defaultVariantId: first.id,
    defaultVariantName: first.name,
    price: first.price,
    compareAtPrice: first.compareAtPrice,
    rating: 4.6,
    brand: MOCK_BRANDS[index % MOCK_BRANDS.length] ?? null,
    description: seed.description,
    images: [],
    variants,
  };
});

export function toSummary(detail: ProductDetail): ProductSummary {
  return {
    id: detail.id,
    slug: detail.slug,
    name: detail.name,
    imageUrl: detail.imageUrl,
    backdrop: detail.backdrop,
    petType: detail.petType,
    categoryId: detail.categoryId,
    defaultVariantId: detail.defaultVariantId,
    defaultVariantName: detail.defaultVariantName,
    price: detail.price,
    compareAtPrice: detail.compareAtPrice,
    rating: detail.rating,
    brand: detail.brand ?? null,
  };
}

export const MOCK_SUMMARIES: readonly ProductSummary[] = MOCK_PRODUCTS.map(toSummary);

export function findMockProduct(slug: string): ProductDetail | null {
  return MOCK_PRODUCTS.find((product) => product.slug === slug) ?? null;
}

function mockInStock(product: ProductSummary): boolean {
  const detail = MOCK_PRODUCTS.find((candidate) => candidate.id === product.id);
  return detail?.variants.some((variant) => variant.stock > 0) ?? false;
}

export function filterMockProducts(query: ProductQuery): Page<ProductSummary> {
  let result = MOCK_SUMMARIES.filter((product) => matchesQuery(product, query, mockInStock));
  if (query.sort === 'price_asc') result = [...result].sort((a, b) => compareMoney(a.price, b.price));
  if (query.sort === 'price_desc') result = [...result].sort((a, b) => compareMoney(b.price, a.price));
  return { content: result, page: 0, size: result.length, totalElements: result.length, totalPages: 1 };
}

export const PET_TYPES: readonly PetType[] = ['CAT', 'DOG', 'BIRD', 'FISH', 'SMALL', 'ACCESSORY'];

export function mockCategories(label: (petType: PetType) => string): readonly Category[] {
  return PET_TYPES.map((petType, index) => ({
    id: uuid('c', index + 1),
    slug: petType.toLowerCase(),
    name: label(petType),
    imageUrl: null,
    petType,
    sortOrder: index,
  }));
}
