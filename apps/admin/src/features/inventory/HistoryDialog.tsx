import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft2, ArrowRight2 } from 'iconsax-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useApiQuery } from '@/hooks/useApiQuery'
import { cn } from '@/lib/utils'
import type { InventoryItem } from '@/types/inventory'
import { formatDateTime } from '@/utils/format'
import { StockDialog } from './StockDialog'
import { inventoryService } from './inventoryService'

const PAGE_SIZE = 10
const MINUS = '\u2212'

function signed(delta: number): string {
  return delta > 0 ? `+${delta}` : `${MINUS}${Math.abs(delta)}`
}

export default function HistoryDialog({ item, onClose }: { item: InventoryItem; onClose: () => void }) {
  const { t, i18n } = useTranslation('inventory')
  const [page, setPage] = useState(0)
  const query = useApiQuery(['inventory', 'history', item.variantId, page], () =>
    inventoryService.history(item.variantId, page, PAGE_SIZE),
  )
  const entries = query.data?.content ?? []
  const totalPages = Math.max(query.data?.totalPages ?? 1, 1)

  return (
    <StockDialog title={t('history.title')} item={item} className="max-w-3xl" onClose={onClose}>
      <p className="text-xs text-stone">{t('history.note')}</p>
      {query.error !== undefined ? (
        <div role="alert" className="flex flex-col items-center gap-3 py-6">
          <p className="text-sm text-graphite">{t('states.errorDescription', { ns: 'common' })}</p>
          <Button variant="outline" size="sm" onClick={query.refetch}>
            {t('actions.retry', { ns: 'common' })}
          </Button>
        </div>
      ) : query.data === undefined ? (
        <Skeleton className="h-40 w-full" />
      ) : entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-stone">{t('history.empty')}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{t('history.date')}</TableHead>
              <TableHead className="text-right">{t('history.change')}</TableHead>
              <TableHead className="text-right">{t('history.after')}</TableHead>
              <TableHead>{t('adjust.reason')}</TableHead>
              <TableHead>{t('history.actor')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id} className={cn(query.isLoading && 'opacity-60')}>
                <TableCell className="whitespace-nowrap">
                  {formatDateTime(entry.createdAt, i18n.resolvedLanguage ?? 'az')}
                </TableCell>
                <TableCell className={cn('text-right font-semibold', entry.delta > 0 ? 'text-success' : 'text-danger')}>
                  {signed(entry.delta)}
                </TableCell>
                <TableCell className="text-right">{entry.stockAfter}</TableCell>
                <TableCell>
                  <p>{t(`reasons.${entry.reason}`)}</p>
                  {entry.note !== null && <p className="break-words text-xs text-stone">{entry.note}</p>}
                </TableCell>
                <TableCell>{entry.actorName ?? t('history.unknown')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-graphite">
          <Button
            variant="outline"
            size="iconSm"
            aria-label={t('table.previous', { ns: 'common' })}
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <ArrowLeft2 size={16} color="currentColor" />
          </Button>
          <span>{t('table.pageOf', { ns: 'common', page: page + 1, total: totalPages })}</span>
          <Button
            variant="outline"
            size="iconSm"
            aria-label={t('table.next', { ns: 'common' })}
            disabled={page + 1 >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            <ArrowRight2 size={16} color="currentColor" />
          </Button>
        </div>
      )}
    </StockDialog>
  )
}
