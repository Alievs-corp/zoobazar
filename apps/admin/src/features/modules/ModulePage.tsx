import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import DataTable from '@/components/common/DataTable'
import type { DataTableColumn } from '@/components/common/dataTableUtils'
import PageHeader from '@/components/common/PageHeader'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useTableState } from '@/hooks/useTableState'
import apiClient from '@/services/apiClient'
import { formatDateTime } from '@/utils/format'
import type { Page } from '@/types/api'
import type { ModuleDefinition } from './modules'

export interface ModuleRow {
  id: string
  name?: string
  status?: string
  createdAt?: string
}

function isPage(value: unknown): value is Page<ModuleRow> {
  return typeof value === 'object' && value !== null && 'content' in value && Array.isArray((value as Page<ModuleRow>).content)
}

const EMPTY_PAGE: Page<ModuleRow> = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 1 }

export default function ModulePage({ module }: { module: ModuleDefinition }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? 'az'
  const table = useTableState(20)

  const query = useApiQuery(['module', module.key, table.page, table.size, table.sortParam, table.debouncedSearch], async () => {
    const response = await apiClient.get<unknown>(module.endpoint, {
      params: { page: table.page, size: table.size, sort: table.sortParam, q: table.debouncedSearch || undefined },
    })
    return isPage(response.data) ? response.data : EMPTY_PAGE
  })

  const columns = useMemo<DataTableColumn<ModuleRow>[]>(
    () => [
      { id: 'id', header: t('modules.columns.id'), cell: (row) => row.id, csv: (row) => row.id, sortable: true },
      { id: 'name', header: t('modules.columns.name'), cell: (row) => row.name ?? '', csv: (row) => row.name, sortable: true },
      { id: 'status', header: t('modules.columns.status'), cell: (row) => row.status ?? '', csv: (row) => row.status },
      {
        id: 'createdAt',
        header: t('modules.columns.createdAt'),
        sortable: true,
        cell: (row) => (row.createdAt ? formatDateTime(row.createdAt, locale) : ''),
        csv: (row) => row.createdAt,
      },
    ],
    [t, locale],
  )

  const page = query.data

  return (
    <div>
      <PageHeader title={t(module.titleKey)} description={t('modules.scaffoldNote', { endpoint: module.endpoint })} />
      <DataTable
        columns={columns}
        rows={page?.content ?? []}
        getRowId={(row) => row.id}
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
        exportFileName={module.key}
      />
    </div>
  )
}
