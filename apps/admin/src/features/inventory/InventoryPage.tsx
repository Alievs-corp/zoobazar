import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Clock, Edit2, Notification, Warning2 } from 'iconsax-react'
import DataTable from '@/components/common/DataTable'
import PageHeader from '@/components/common/PageHeader'
import StatusBadge from '@/components/common/StatusBadge'
import type { DataTableColumn } from '@/components/common/dataTableUtils'
import type { BadgeTone } from '@/components/common/statusTones'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useTableState } from '@/hooks/useTableState'
import { STOCK_LEVELS, type InventoryItem, type StockLevel } from '@/types/inventory'
import AdjustDialog from './AdjustDialog'
import HistoryDialog from './HistoryDialog'
import ThresholdDialog from './ThresholdDialog'
import { inventoryService } from './inventoryService'

const LEVEL_TONES: Record<StockLevel, BadgeTone> = { OK: 'success', LOW: 'warning', OUT: 'danger' }

interface OpenDialog {
  kind: 'adjust' | 'threshold' | 'history'
  item: InventoryItem
}

export default function InventoryPage() {
  const { t } = useTranslation('inventory')
  const table = useTableState(20, { id: 'stock', direction: 'asc' })
  const [level, setLevel] = useState<StockLevel | ''>('')
  const [dialog, setDialog] = useState<OpenDialog | null>(null)

  const query = useApiQuery(['inventory', table.page, table.size, table.sortParam, table.debouncedSearch, level], () =>
    inventoryService.list({
      page: table.page,
      size: table.size,
      sort: table.sortParam,
      q: table.debouncedSearch || undefined,
      level: level || undefined,
    }),
  )
  const summary = useApiQuery(['inventory', 'summary'], () => inventoryService.summary())
  const low = summary.data?.low ?? 0
  const out = summary.data?.out ?? 0

  const showLevel = (next: StockLevel | '') => {
    setLevel(next)
    table.resetPage()
  }

  const closeAndReload = () => {
    setDialog(null)
    query.refetch()
    summary.refetch()
  }

  const columns: DataTableColumn<InventoryItem>[] = [
    {
      id: 'product',
      header: t('columns.product'),
      sortable: true,
      hideable: false,
      cell: (item) => (
        <div className="min-w-0">
          <Link to={`/products/${item.productId}`} className="font-semibold hover:underline">
            {item.productName}
          </Link>
          {item.variantName !== null && <p className="text-xs text-stone">{item.variantName}</p>}
        </div>
      ),
      csv: (item) => [item.productName, item.variantName].filter(Boolean).join(' / '),
    },
    { id: 'sku', header: t('columns.sku'), sortable: true, cell: (item) => item.sku, csv: (item) => item.sku },
    { id: 'vendor', header: t('columns.vendor'), cell: (item) => item.vendorName, csv: (item) => item.vendorName },
    {
      id: 'stock',
      header: t('columns.stock'),
      sortable: true,
      cell: (item) => item.stock,
      csv: (item) => item.stock,
      className: 'text-right font-semibold',
    },
    {
      id: 'threshold',
      header: t('columns.threshold'),
      sortable: true,
      cell: (item) => item.lowStockThreshold,
      csv: (item) => item.lowStockThreshold,
      className: 'text-right',
    },
    {
      id: 'level',
      header: t('columns.level'),
      cell: (item) => <StatusBadge status={item.level} tone={LEVEL_TONES[item.level]} label={t(`levels.${item.level}`)} />,
      csv: (item) => item.level,
    },
    {
      id: 'actions',
      header: '',
      hideable: false,
      cell: (item) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={t('actions.adjust', { sku: item.sku })}
            onClick={() => setDialog({ kind: 'adjust', item })}
          >
            <Edit2 size={16} color="currentColor" />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={t('actions.threshold', { sku: item.sku })}
            onClick={() => setDialog({ kind: 'threshold', item })}
          >
            <Notification size={16} color="currentColor" />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={t('actions.history', { sku: item.sku })}
            onClick={() => setDialog({ kind: 'history', item })}
          >
            <Clock size={16} color="currentColor" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader title={t('title')} description={t('subtitle')} />
      {low + out > 0 && (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-border bg-cream p-3">
          <Warning2 size={20} color="currentColor" className="text-orange-600" />
          <p className="text-sm font-medium text-ink">{t('alert')}</p>
          {low > 0 && (
            <Button variant="outline" size="sm" onClick={() => showLevel('LOW')}>
              {t('lowCount', { count: low })}
            </Button>
          )}
          {out > 0 && (
            <Button variant="outline" size="sm" onClick={() => showLevel('OUT')}>
              {t('outCount', { count: out })}
            </Button>
          )}
        </div>
      )}
      <DataTable
        columns={columns}
        rows={query.data?.content ?? []}
        getRowId={(item) => item.variantId}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        page={table.page}
        size={table.size}
        totalElements={query.data?.totalElements ?? 0}
        totalPages={query.data?.totalPages ?? 1}
        onPageChange={table.setPage}
        onSizeChange={table.setSize}
        sort={table.sort}
        onSortChange={table.setSort}
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder={t('searchPlaceholder')}
        exportFileName="inventory"
        filters={
          <Select
            value={level}
            onChange={(event) => showLevel(event.target.value as StockLevel | '')}
            aria-label={t('levels.label')}
            className="h-9 w-44"
          >
            <option value="">{t('levels.all')}</option>
            {STOCK_LEVELS.map((value) => (
              <option key={value} value={value}>
                {t(`levels.${value}`)}
              </option>
            ))}
          </Select>
        }
      />

      {dialog?.kind === 'adjust' && (
        <AdjustDialog item={dialog.item} onSaved={closeAndReload} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === 'threshold' && (
        <ThresholdDialog item={dialog.item} onSaved={closeAndReload} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === 'history' && <HistoryDialog item={dialog.item} onClose={() => setDialog(null)} />}
    </div>
  )
}
