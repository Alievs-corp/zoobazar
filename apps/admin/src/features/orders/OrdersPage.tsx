import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import DataTable from '@/components/common/DataTable'
import type { DataTableColumn } from '@/components/common/dataTableUtils'
import PageHeader from '@/components/common/PageHeader'
import StatusBadge from '@/components/common/StatusBadge'
import { Select } from '@/components/ui/select'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useTableState } from '@/hooks/useTableState'
import { formatDateTime } from '@/utils/format'
import { formatMoney } from '@/utils/money'
import { ORDER_STATUSES, type OrderStatus, type OrderSummary } from '@/types/orders'
import { ordersService } from './ordersService'

export default function OrdersPage() {
  const { t, i18n } = useTranslation('orders')
  const locale = i18n.resolvedLanguage ?? 'az'
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const table = useTableState(20, { id: 'createdAt', direction: 'desc' }, params.get('q') ?? '')
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [selected, setSelected] = useState<string[]>([])

  const query = useApiQuery(['orders', table.page, table.size, table.sortParam, table.debouncedSearch, status], () =>
    ordersService.list({
      page: table.page,
      size: table.size,
      sort: table.sortParam,
      q: table.debouncedSearch || undefined,
      status,
    }),
  )

  const columns = useMemo<DataTableColumn<OrderSummary>[]>(
    () => [
      {
        id: 'number',
        header: t('columns.number'),
        sortable: true,
        hideable: false,
        cell: (order) => <span className="font-semibold text-orange-600">{order.number}</span>,
        csv: (order) => order.number,
      },
      { id: 'customer', header: t('columns.customer'), cell: (order) => order.customerName, csv: (order) => order.customerName },
      {
        id: 'status',
        header: t('columns.status'),
        sortable: true,
        cell: (order) => <StatusBadge status={order.status} />,
        csv: (order) => order.status,
      },
      {
        id: 'payment',
        header: t('columns.payment'),
        cell: (order) => <StatusBadge status={order.paymentStatus} group="paymentStatus" />,
        csv: (order) => order.paymentStatus,
      },
      {
        id: 'items',
        header: t('columns.items'),
        cell: (order) => order.itemCount,
        csv: (order) => order.itemCount,
        className: 'text-right',
      },
      {
        id: 'total',
        header: t('columns.total'),
        sortable: true,
        cell: (order) => formatMoney(order.total),
        csv: (order) => order.total,
        className: 'text-right',
      },
      {
        id: 'createdAt',
        header: t('columns.createdAt'),
        sortable: true,
        cell: (order) => formatDateTime(order.createdAt, locale),
        csv: (order) => order.createdAt,
      },
    ],
    [t, locale],
  )

  const page = query.data

  return (
    <div>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <DataTable
        columns={columns}
        rows={page?.content ?? []}
        getRowId={(order) => order.id}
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
        onRowClick={(order) => navigate(`/orders/${order.id}`)}
        exportFileName="orders"
        emptyTitle={t('emptyTitle')}
        emptyDescription={t('emptyDescription')}
        filters={
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | '')
              table.resetPage()
            }}
            aria-label={t('columns.status')}
            className="h-9 w-48"
          >
            <option value="">{t('allStatuses')}</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`orderStatus.${value}`, { ns: 'common' })}
              </option>
            ))}
          </Select>
        }
      />
    </div>
  )
}
