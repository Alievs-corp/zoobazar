import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Add, DocumentUpload, Trash } from 'iconsax-react'
import DataTable from '@/components/common/DataTable'
import type { DataTableColumn } from '@/components/common/dataTableUtils'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import PageHeader from '@/components/common/PageHeader'
import StatusBadge from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useTableState } from '@/hooks/useTableState'
import { extractErrorMessage } from '@/services/apiClient'
import { formatDate } from '@/utils/format'
import { compareMoney, formatMoney } from '@/utils/money'
import { PRODUCT_STATUSES, type Product, type ProductStatus } from '@/types/catalog'
import { productsService } from './productsService'

function lowestPrice(product: Product): string | null {
  const [first, ...rest] = product.variants
  if (!first) return null
  return rest.reduce((lowest, variant) => (compareMoney(variant.price, lowest) < 0 ? variant.price : lowest), first.price)
}

function totalStock(product: Product): number {
  return product.variants.reduce((sum, variant) => sum + variant.stock, 0)
}

export default function ProductsPage() {
  const { t, i18n } = useTranslation('products')
  const locale = i18n.resolvedLanguage ?? 'az'
  const language = (['az', 'en', 'ru'] as const).find((code) => code === locale) ?? 'az'
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const table = useTableState(20, { id: 'createdAt', direction: 'desc' }, params.get('q') ?? '')
  const [status, setStatus] = useState<ProductStatus | ''>('')
  const [categoryId, setCategoryId] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [toDelete, setToDelete] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)

  const categories = useApiQuery(['categories'], () => productsService.categories())
  const query = useApiQuery(
    ['products', table.page, table.size, table.sortParam, table.debouncedSearch, status, categoryId],
    () =>
      productsService.list({
        page: table.page,
        size: table.size,
        sort: table.sortParam,
        q: table.debouncedSearch || undefined,
        status,
        categoryId: categoryId || undefined,
      }),
  )

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await productsService.remove(toDelete.id)
      toast.success(t('deleted'))
      setToDelete(null)
      query.refetch()
    } catch (error) {
      toast.error(extractErrorMessage(error, t('deleteFailed')))
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo<DataTableColumn<Product>[]>(
    () => [
      {
        id: 'name',
        header: t('columns.name'),
        sortable: true,
        hideable: false,
        cell: (product) => (
          <div className="flex items-center gap-3">
            <div className="size-10 shrink-0 overflow-hidden rounded-md bg-surface-alt">
              {product.images[0] && <img src={product.images[0].url} alt="" className="size-full object-cover" />}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{product.name[language]}</p>
              <p className="truncate text-xs text-stone">{product.slug}</p>
            </div>
          </div>
        ),
        csv: (product) => product.name.en,
      },
      { id: 'category', header: t('columns.category'), cell: (product) => product.categoryName, csv: (product) => product.categoryName },
      { id: 'brand', header: t('columns.brand'), cell: (product) => product.brandName ?? '', csv: (product) => product.brandName },
      {
        id: 'status',
        header: t('columns.status'),
        sortable: true,
        cell: (product) => <StatusBadge status={product.status} group="productStatus" />,
        csv: (product) => product.status,
      },
      {
        id: 'price',
        header: t('columns.price'),
        cell: (product) => {
          const price = lowestPrice(product)
          return price ? formatMoney(price) : ''
        },
        csv: (product) => lowestPrice(product),
        className: 'text-right',
      },
      {
        id: 'stock',
        header: t('columns.stock'),
        cell: (product) => totalStock(product),
        csv: (product) => totalStock(product),
        className: 'text-right',
      },
      {
        id: 'rating',
        header: t('columns.rating'),
        sortable: true,
        cell: (product) => product.rating.toFixed(1),
        csv: (product) => product.rating.toFixed(1),
        defaultHidden: true,
      },
      {
        id: 'createdAt',
        header: t('columns.createdAt'),
        sortable: true,
        cell: (product) => formatDate(product.createdAt, locale),
        csv: (product) => product.createdAt,
      },
      {
        id: 'actions',
        header: '',
        hideable: false,
        className: 'w-12 text-right',
        cell: (product) => (
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={t('delete')}
            onClick={(event) => {
              event.stopPropagation()
              setToDelete(product)
            }}
          >
            <Trash size={16} color="currentColor" />
          </Button>
        ),
      },
    ],
    [t, language, locale],
  )

  const page = query.data

  return (
    <div>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/products/import">
                <DocumentUpload size={18} color="currentColor" />
                {t('import.open')}
              </Link>
            </Button>
            <Button asChild>
              <Link to="/products/new">
                <Add size={18} color="currentColor" />
                {t('create')}
              </Link>
            </Button>
          </>
        }
      />
      <DataTable
        columns={columns}
        rows={page?.content ?? []}
        getRowId={(product) => product.id}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        page={table.page}
        size={table.size}
        totalElements={page?.totalElements ?? 0}
        totalPages={page?.totalPages ?? 1}
        onPageChange={table.setPage}
        onSizeChange={table.setSize}
        sort={table.sort}
        onSortChange={table.setSort}
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder={t('searchPlaceholder')}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        onRowClick={(product) => navigate(`/products/${product.id}`)}
        exportFileName="products"
        emptyTitle={t('emptyTitle')}
        emptyDescription={t('emptyDescription')}
        filters={
          <>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as ProductStatus | '')
                table.resetPage()
              }}
              aria-label={t('columns.status')}
              className="h-9 w-40"
            >
              <option value="">{t('allStatuses')}</option>
              {PRODUCT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(`productStatus.${value}`, { ns: 'common' })}
                </option>
              ))}
            </Select>
            <Select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value)
                table.resetPage()
              }}
              aria-label={t('columns.category')}
              className="h-9 w-44"
            >
              <option value="">{t('allCategories')}</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name[language]}
                </option>
              ))}
            </Select>
          </>
        }
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t('deleteTitle')}
        description={t('deleteDescription', { name: toDelete?.name[language] ?? '' })}
        confirmLabel={t('delete')}
        destructive
        isLoading={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
