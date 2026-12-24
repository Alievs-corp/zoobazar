import { paginate, sortBy } from './paginate'
import type { Page } from '@/types/api'
import type { Brand, Category, CategoryPetType, PetType, Product, ProductStatus, VendorOption } from '@/types/catalog'
import type { ImportReport } from '@/features/products/productImport'
import type { ProductListQuery } from '@/features/products/productsService'

const CATEGORY_ID = '00000000-0000-4000-8000-00000000030'

export function mockCategories(): Category[] {
  const rows: Array<[string, string, string, string, string | null, CategoryPetType | null, number]> = [
    ['1', 'İt yemi', 'Dog food', 'Корм для собак', null, 'DOG', 3],
    ['2', 'Pişik yemi', 'Cat food', 'Корм для кошек', null, 'CAT', 3],
    ['3', 'Oyuncaqlar', 'Toys', 'Игрушки', null, null, 2],
    ['4', 'Akvarium', 'Aquarium', 'Аквариум', null, 'FISH', 2],
    ['5', 'Aksesuarlar', 'Accessories', 'Аксессуары', null, 'OTHER', 2],
    ['6', 'Quru yem', 'Dry food', 'Сухой корм', '1', 'DOG', 0],
    ['7', 'Konserv', 'Wet food', 'Консервы', '1', 'DOG', 0],
  ]
  return rows.map(([n, az, en, ru, parent, petType, productCount], index) => ({
    id: CATEGORY_ID + n,
    parentId: parent === null ? null : CATEGORY_ID + parent,
    name: { az, en, ru },
    slug: en.toLowerCase().replace(/ /g, '-'),
    imageUrl: null,
    petType,
    sortOrder: index,
    active: n !== '7',
    productCount,
  }))
}

export function mockBrands(): Brand[] {
  return ['Royal Canin', 'Whiskas', 'Pro Plan', 'Kong', 'Tetra', 'Acana'].map((name, index) => ({
    id: `00000000-0000-4000-8000-00000000040${index}`,
    name,
    slug: name.toLowerCase().replace(/ /g, '-'),
    logoUrl: null,
    sortOrder: index,
    productCount: name === 'Acana' ? 0 : 2,
  }))
}

const STATUSES: ProductStatus[] = ['ACTIVE', 'ACTIVE', 'DRAFT', 'ACTIVE', 'ARCHIVED']
const PET_TYPES: PetType[] = ['DOG', 'CAT', 'DOG', 'CAT', 'FISH']

function buildProducts(): Product[] {
  const categories = mockCategories().filter((category) => category.parentId === null)
  const brands = mockBrands().filter((brand) => brand.productCount > 0)
  const names = [
    'Royal Canin Medium Adult',
    'Whiskas Pouch Chicken',
    'Pro Plan Puppy Lamb',
    'Cat Litter Clumping',
    'Kong Classic Dog Toy',
    'Aquarium Filter 300',
    'Tetra Fish Food Flakes',
    'Hamster Cage Deluxe',
    'Dog Leash Reflective',
    'Cat Scratching Post',
    'Bird Seed Mix',
    'Turtle Habitat Kit',
  ]
  return names.map((name, index) => {
    const category = categories[index % categories.length]
    const brand = brands[index % brands.length]
    const id = `00000000-0000-4000-8000-0000000005${String(index).padStart(2, '0')}`
    return {
      id,
      vendorId: '00000000-0000-4000-8000-000000000001',
      vendorName: 'ZooBazar Official',
      categoryId: category?.id ?? '',
      categoryName: category?.name.en ?? '',
      brandId: brand?.id ?? null,
      brandName: brand?.name ?? null,
      name: { az: name, en: name, ru: name },
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: { az: 'Keyfiyyətli məhsul', en: 'Quality product', ru: 'Качественный товар' },
      status: STATUSES[index % STATUSES.length] ?? 'ACTIVE',
      petType: PET_TYPES[index % PET_TYPES.length] ?? 'DOG',
      images: [],
      variants: [
        {
          id: `${id}-v1`,
          sku: `SKU-${index}-S`,
          name: { az: 'Kiçik', en: 'Small', ru: 'Малый' },
          price: (12 + index * 3.5).toFixed(2),
          compareAtPrice: null,
          stock: (index * 7) % 40,
          weight: '1.5',
          barcode: null,
        },
        {
          id: `${id}-v2`,
          sku: `SKU-${index}-L`,
          name: { az: 'Böyük', en: 'Large', ru: 'Большой' },
          price: (24 + index * 5).toFixed(2),
          compareAtPrice: (30 + index * 5).toFixed(2),
          stock: (index * 11) % 60,
          weight: '5',
          barcode: null,
        },
      ],
      rating: 3.5 + (index % 4) * 0.4,
      createdAt: new Date(Date.UTC(2026, 10, 1 + index)).toISOString(),
    }
  })
}

export function mockProductsPage(query: ProductListQuery): Page<Product> {
  const term = (query.q ?? '').trim().toLowerCase()
  const filtered = buildProducts().filter((product) => {
    if (query.status && product.status !== query.status) return false
    if (query.categoryId && product.categoryId !== query.categoryId) return false
    if (term && !product.name.en.toLowerCase().includes(term)) return false
    return true
  })
  const sorted = sortBy(filtered, query.sort, {
    name: (product) => product.name.en,
    status: (product) => product.status,
    createdAt: (product) => product.createdAt,
    rating: (product) => product.rating,
  })
  return paginate(sorted, query)
}

export function mockProduct(id: string): Product {
  const products = buildProducts()
  const found = products.find((product) => product.id === id) ?? products[0]
  if (!found) throw new Error('No mock products')
  return found
}

export function mockVendors(): VendorOption[] {
  return [
    { id: '00000000-0000-4000-8000-000000000001', name: 'ZooBazar Official' },
    { id: '00000000-0000-4000-8000-000000000002', name: 'Pet Planet' },
  ]
}

export function mockImportReport(text: string, dryRun: boolean): ImportReport {
  const rows = text
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => line.trim() !== '')
  const products = new Set(rows.map((line) => line.split(/[,;]/)[0]?.trim() ?? ''))
  return { dryRun, imported: !dryRun, rows: rows.length, products: products.size, variants: rows.length, errors: [] }
}
