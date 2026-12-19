export const IMPORT_COLUMNS = [
  'slug',
  'name_az',
  'name_en',
  'name_ru',
  'description_az',
  'description_en',
  'description_ru',
  'category',
  'brand',
  'pet_type',
  'status',
  'images',
  'sku',
  'variant_az',
  'variant_en',
  'variant_ru',
  'price',
  'compare_at_price',
  'stock',
  'weight',
  'barcode',
] as const

export const REQUIRED_IMPORT_COLUMNS = ['slug', 'name_az', 'category', 'sku', 'price', 'stock'] as const

export const IMPORT_CODES = [
  'REQUIRED',
  'TOO_LONG',
  'TOO_SMALL',
  'INVALID',
  'NOT_FOUND',
  'TAKEN',
  'DUPLICATE',
  'MISSING_COLUMN',
  'UNKNOWN_COLUMN',
  'EMPTY_FILE',
  'TOO_MANY_ROWS',
  'VENDOR_REQUIRED',
] as const

export type ImportCode = (typeof IMPORT_CODES)[number]

export interface ImportError {
  row: number
  column: string | null
  code: string
  message: string
}

export interface ImportReport {
  dryRun: boolean
  imported: boolean
  rows: number
  products: number
  variants: number
  errors: ImportError[]
}

export const IMPORT_MAX_BYTES = 1024 * 1024

const TEMPLATE_ROWS: string[][] = [
  ['royal-kibble', 'Quru yem', 'Dry food', 'Сухой корм', '', '', '', 'dog-food', 'wild', 'DOG', 'ACTIVE', 'https://cdn.example.az/kibble.webp', 'RK-2', '2 kq', '2 kg', '2 кг', '12.50', '', '10', '2', ''],
  ['royal-kibble', '', '', '', '', '', '', '', '', '', '', '', 'RK-10', '10 kq', '10 kg', '10 кг', '49.90', '59.90', '4', '10', ''],
]

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function importTemplate(): string {
  return [[...IMPORT_COLUMNS], ...TEMPLATE_ROWS].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function importCodeKey(code: string): string {
  return (IMPORT_CODES as readonly string[]).includes(code) ? `import.codes.${code}` : 'import.codes.OTHER'
}

export function isImportReport(value: unknown): value is ImportReport {
  return typeof value === 'object' && value !== null && 'errors' in value && Array.isArray((value as ImportReport).errors)
}
