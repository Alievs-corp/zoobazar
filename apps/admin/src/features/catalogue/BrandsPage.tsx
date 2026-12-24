import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import { toast } from 'sonner'
import { Add } from 'iconsax-react'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import DataTable from '@/components/common/DataTable'
import PageHeader from '@/components/common/PageHeader'
import type { DataTableColumn } from '@/components/common/dataTableUtils'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useTableState } from '@/hooks/useTableState'
import { extractErrorMessage } from '@/services/apiClient'
import type { Brand } from '@/types/catalog'
import BrandDialog from './BrandDialog'
import { Thumbnail } from './ImageAddressField'
import { EditControls, MoveControls } from './RowControls'
import { moveBrand, orderedBrands } from './brandOrder'
import { catalogueService } from './catalogueService'
import { searchKey } from './searchText'
import { useEditableList } from './useEditableList'
import { useRowDrag } from './useRowDrag'

type ProductsFilter = '' | 'with' | 'without'

export default function BrandsPage() {
  const { t, i18n } = useTranslation('catalogue')
  const { items, busy, query, reorder, remove, put } = useEditableList('brands', () => catalogueService.brands())
  const table = useTableState(50)
  const [products, setProducts] = useState<ProductsFilter>('')
  const [editing, setEditing] = useState<{ brand: Brand | null } | null>(null)
  const [deleting, setDeleting] = useState<Brand | null>(null)

  const brands = useMemo(() => orderedBrands(items ?? []), [items])
  const arranged = table.search.trim() === '' && products === '' && table.sort === null

  const matching = useMemo(() => {
    const term = searchKey(table.search)
    const found = brands.filter(
      (brand) =>
        [brand.name, brand.slug].some((text) => searchKey(text).includes(term)) &&
        (products === '' || brand.productCount > 0 === (products === 'with')),
    )
    if (table.sort === null) return found
    const factor = table.sort.direction === 'asc' ? 1 : -1
    const byName = table.sort.id === 'name'
    return found.sort(
      (left, right) =>
        factor *
        (byName ? left.name.localeCompare(right.name, i18n.resolvedLanguage) : left.productCount - right.productCount),
    )
  }, [brands, table.search, table.sort, products, i18n.resolvedLanguage])

  const totalPages = Math.max(Math.ceil(matching.length / table.size), 1)
  const page = Math.min(table.page, totalPages - 1)
  const rows = matching.slice(page * table.size, (page + 1) * table.size)

  const saveOrder = (next: Brand[] | null) => {
    if (next === null) return
    void reorder(next, () => catalogueService.reorderBrands(next.map((brand) => brand.id)), t('reorderFailed'))
  }

  const shift = (index: number, offset: -1 | 1) => {
    const brand = brands[index]
    const neighbour = brands[index + offset]
    if (brand === undefined || neighbour === undefined) return
    saveOrder(moveBrand(brands, brand.id, neighbour.id, offset === -1 ? 'before' : 'after'))
  }

  const move = (id: string, target: { id: string; position: string }) =>
    moveBrand(brands, id, target.id, target.position === 'before' ? 'before' : 'after')

  const dragProps = useRowDrag(
    arranged && !busy,
    (offset, height) => (offset < height / 2 ? 'before' : 'after'),
    (id, target) => move(id, target) !== null,
    (id, target) => saveOrder(move(id, target)),
  )

  const askDelete = (brand: Brand) => {
    if (brand.productCount > 0) toast.error(t('brands.hasProducts', { name: brand.name, count: brand.productCount }))
    else setDeleting(brand)
  }

  const describeDeleteError = (error: unknown) => {
    const message = extractErrorMessage(error, t('deleteFailed'))
    const conflict = axios.isAxiosError(error) && error.response?.status === 409
    return conflict && /has products/i.test(message) ? t('brands.conflictProducts') : message
  }

  const confirmDelete = async () => {
    if (deleting === null) return
    const removed = await remove(deleting.id, () => catalogueService.removeBrand(deleting.id), describeDeleteError)
    if (removed) toast.success(t('deleted'))
    setDeleting(null)
  }

  const nameColumns: DataTableColumn<Brand>[] = [
    {
      id: 'name',
      header: t('brands.columns.name'),
      sortable: true,
      hideable: false,
      cell: (brand) => (
        <div className="flex items-center gap-3">
          <Thumbnail url={brand.logoUrl} />
          <p className="truncate font-semibold">{brand.name}</p>
        </div>
      ),
      csv: (brand) => brand.name,
    },
    { id: 'slug', header: t('form.slug'), cell: (brand) => brand.slug, csv: (brand) => brand.slug },
    {
      id: 'products',
      header: t('brands.columns.products'),
      sortable: true,
      cell: (brand) => brand.productCount,
      csv: (brand) => brand.productCount,
    },
    {
      id: 'actions',
      header: '',
      hideable: false,
      className: 'w-24',
      cell: (brand) => (
        <div className="flex justify-end">
          <EditControls name={brand.name} busy={busy} onEdit={() => setEditing({ brand })} onDelete={() => askDelete(brand)} />
        </div>
      ),
    },
  ]
  const orderColumn: DataTableColumn<Brand> = {
    id: 'order',
    header: t('brands.columns.order'),
    hideable: false,
    className: 'w-28',
    cell: (brand) => {
      const index = brands.indexOf(brand)
      return (
        <MoveControls
          name={brand.name}
          isFirst={index === 0}
          isLast={index === brands.length - 1}
          busy={busy}
          onMove={(offset) => shift(index, offset)}
        />
      )
    },
  }

  return (
    <div>
      <PageHeader
        title={t('brands.title')}
        description={t('brands.subtitle')}
        actions={
          <Button disabled={items === null} onClick={() => setEditing({ brand: null })}>
            <Add size={16} color="currentColor" />
            {t('brands.add')}
          </Button>
        }
      />
      <DataTable
        columns={arranged ? [orderColumn, ...nameColumns] : nameColumns}
        rows={rows}
        getRowId={(brand) => brand.id}
        rowProps={(brand) => ({ 'data-name': brand.name, ...dragProps(brand.id) })}
        isLoading={items === null && query.isLoading}
        error={items === null ? query.error : undefined}
        onRetry={query.refetch}
        page={page}
        size={table.size}
        totalElements={matching.length}
        totalPages={totalPages}
        onPageChange={table.setPage}
        onSizeChange={table.setSize}
        sort={table.sort}
        onSortChange={table.setSort}
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder={t('brands.search')}
        filters={
          <Select
            value={products}
            onChange={(event) => {
              setProducts(event.target.value as ProductsFilter)
              table.resetPage()
            }}
            aria-label={t('brands.columns.products')}
            className="h-9 w-44"
          >
            <option value="">{t('brands.filter.all')}</option>
            <option value="with">{t('brands.filter.with')}</option>
            <option value="without">{t('brands.filter.without')}</option>
          </Select>
        }
        exportFileName="brands"
      />
      <p className="mt-2 text-xs text-stone">{t(arranged ? 'brands.reorderHint' : 'reorderLocked')}</p>

      {editing !== null && (
        <BrandDialog
          brand={editing.brand}
          nextSortOrder={brands.reduce((next, brand) => Math.max(next, brand.sortOrder + 1), 0)}
          onSaved={(saved) => {
            put(saved)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title={t('brands.deleteTitle')}
        description={t('deleteDescription', { name: deleting?.name ?? '' })}
        confirmLabel={t('actions.delete', { ns: 'common' })}
        destructive
        isLoading={busy}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
