import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowLeft } from 'iconsax-react'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import PageHeader from '@/components/common/PageHeader'
import StatusBadge from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useApiQuery } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/services/apiClient'
import { formatDateTime } from '@/utils/format'
import { formatMoney, multiplyMoney } from '@/utils/money'
import { nextStatuses } from '@/utils/orderFlow'
import type { OrderDetail, OrderStatus } from '@/types/orders'
import { ordersService } from './ordersService'
import StatusTimeline from './StatusTimeline'

function OrderDetailView({ order, onChanged }: { order: OrderDetail; onChanged: () => void }) {
  const { t, i18n } = useTranslation('orders')
  const locale = i18n.resolvedLanguage ?? 'az'
  const allowed = nextStatuses(order.status)
  const [target, setTarget] = useState<OrderStatus | ''>('')
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)

  const applyStatus = async () => {
    if (!target) return
    setSaving(true)
    try {
      await ordersService.updateStatus(order.id, target)
      toast.success(t('statusUpdated'))
      setConfirming(false)
      setTarget('')
      onChanged()
    } catch (error) {
      toast.error(extractErrorMessage(error, t('statusUpdateFailed')))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div className="flex flex-col gap-4 xl:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('detail.items')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t('detail.product')}</TableHead>
                  <TableHead>{t('detail.vendor')}</TableHead>
                  <TableHead className="text-right">{t('detail.unitPrice')}</TableHead>
                  <TableHead className="text-right">{t('detail.quantity')}</TableHead>
                  <TableHead className="text-right">{t('detail.lineTotal')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="font-semibold">{item.productName}</p>
                      <p className="text-xs text-stone">
                        {item.variantName} / {item.sku}
                      </p>
                    </TableCell>
                    <TableCell>{item.vendorName}</TableCell>
                    <TableCell className="text-right">{formatMoney(item.unitPrice)}</TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">{formatMoney(multiplyMoney(item.unitPrice, item.quantity))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <dl className="ml-auto mt-4 grid max-w-xs grid-cols-2 gap-y-1 text-sm">
              <dt className="text-graphite">{t('detail.subtotal')}</dt>
              <dd className="text-right">{formatMoney(order.subtotal)}</dd>
              <dt className="text-graphite">
                {t('detail.discount')}
                {order.couponCode ? ` (${order.couponCode})` : ''}
              </dt>
              <dd className="text-right">-{formatMoney(order.discount)}</dd>
              <dt className="text-graphite">{t('detail.deliveryFee')}</dt>
              <dd className="text-right">{formatMoney(order.deliveryFee)}</dd>
              <dt className="border-t border-border pt-1 font-semibold">{t('detail.total')}</dt>
              <dd className="border-t border-border pt-1 text-right font-semibold">{formatMoney(order.total)}</dd>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('detail.customer')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-1 text-sm">
            <p className="font-semibold">{order.customerName}</p>
            <p className="text-graphite">{order.customerPhone}</p>
            <p className="text-graphite">
              {order.address.city}, {order.address.district}, {order.address.street}
              {order.address.apartment ? `, ${order.address.apartment}` : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{t('detail.status')}</CardTitle>
            <StatusBadge status={order.paymentStatus} group="paymentStatus" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {allowed.length > 0 ? (
              <div className="flex gap-2">
                <Select
                  value={target}
                  onChange={(event) => setTarget(event.target.value as OrderStatus | '')}
                  aria-label={t('detail.changeStatus')}
                >
                  <option value="">{t('detail.changeStatus')}</option>
                  {allowed.map((status) => (
                    <option key={status} value={status}>
                      {t(`orderStatus.${status}`, { ns: 'common' })}
                    </option>
                  ))}
                </Select>
                <Button disabled={!target} onClick={() => setConfirming(true)}>
                  {t('detail.apply')}
                </Button>
              </div>
            ) : (
              <p className="text-sm text-stone">{t('detail.finalStatus')}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('detail.timeline')}</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusTimeline events={order.timeline} current={order.status} />
          </CardContent>
        </Card>
        <p className="text-xs text-stone">{formatDateTime(order.createdAt, locale)}</p>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('detail.confirmTitle')}
        description={t('detail.confirmDescription', {
          status: target ? t(`orderStatus.${target}`, { ns: 'common' }) : '',
        })}
        destructive={target === 'CANCELLED'}
        isLoading={saving}
        onConfirm={() => void applyStatus()}
      />
    </div>
  )
}

export default function OrderDetailPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation('orders')
  const query = useApiQuery(['order', id], () => ordersService.get(id))

  return (
    <div>
      <PageHeader
        title={query.data ? query.data.number : t('detail.title')}
        actions={
          <Button asChild variant="outline">
            <Link to="/orders">
              <ArrowLeft size={16} color="currentColor" />
              {t('detail.back')}
            </Link>
          </Button>
        }
      />
      {query.isLoading && !query.data && <Skeleton className="h-96 w-full" />}
      {query.error !== undefined && query.error !== null && !query.data && (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-danger">{t('detail.loadFailed')}</p>
          <Button variant="outline" onClick={query.refetch}>
            {t('actions.retry', { ns: 'common' })}
          </Button>
        </div>
      )}
      {query.data && <OrderDetailView order={query.data} onChanged={query.refetch} />}
    </div>
  )
}
