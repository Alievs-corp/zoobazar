import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bag2, Money3, People, Receipt21 } from 'iconsax-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { colors } from '@zoobazar/design-tokens'
import PageHeader from '@/components/common/PageHeader'
import StatCard from '@/components/common/StatCard'
import StatusBadge from '@/components/common/StatusBadge'
import DateRangePicker from '@/components/common/DateRangePicker'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import {
  useDashboardSummary,
  useLowStock,
  useRecentOrders,
  useSalesSeries,
  useTopProducts,
} from '@/features/dashboard/useDashboard'
import { daysAgo, formatDate, formatDateTime, formatNumber, toIsoDate } from '@/utils/format'
import { formatMoney } from '@/utils/money'
import type { DateRange } from '@/types/dashboard'

function defaultRange(): DateRange {
  const today = new Date()
  return { from: toIsoDate(daysAgo(29, today)), to: toIsoDate(today) }
}

function ChartCard({ title, isLoading, error, onRetry, children }: {
  title: string
  isLoading: boolean
  error: unknown
  onRetry: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        {isLoading ? (
          <Skeleton className="size-full" />
        ) : error ? (
          <div role="alert" className="flex h-full flex-col items-center justify-center gap-2">
            <p className="text-sm text-stone">{t('states.errorDescription')}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              {t('actions.retry')}
            </Button>
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation('dashboard')
  const locale = i18n.resolvedLanguage ?? 'az'
  const [range, setRange] = useState<DateRange>(defaultRange)

  const summary = useDashboardSummary(range)
  const sales = useSalesSeries(range)
  const top = useTopProducts(range)
  const lowStock = useLowStock()
  const recent = useRecentOrders()

  const salesData = (sales.data ?? []).map((point) => ({
    date: formatDate(point.date, locale),
    revenue: Number(point.revenue),
  }))
  const topData = (top.data ?? []).map((product) => ({ name: product.name, units: product.units }))

  return (
    <div>
      <PageHeader title={t('title')} description={t('subtitle')} actions={<DateRangePicker value={range} onChange={setRange} />} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('stats.revenue')}
          value={formatMoney(summary.data?.revenue)}
          change={summary.data?.revenueChange}
          icon={Money3}
          isLoading={summary.isLoading}
        />
        <StatCard
          label={t('stats.orders')}
          value={formatNumber(summary.data?.orders ?? 0, locale)}
          change={summary.data?.ordersChange}
          icon={Bag2}
          isLoading={summary.isLoading}
        />
        <StatCard
          label={t('stats.customers')}
          value={formatNumber(summary.data?.customers ?? 0, locale)}
          change={summary.data?.customersChange}
          icon={People}
          isLoading={summary.isLoading}
        />
        <StatCard
          label={t('stats.averageOrder')}
          value={formatMoney(summary.data?.averageOrder)}
          change={summary.data?.averageOrderChange}
          icon={Receipt21}
          isLoading={summary.isLoading}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title={t('charts.sales')} isLoading={sales.isLoading} error={sales.error} onRetry={sales.refetch}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={salesData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={colors.border} strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke={colors.stone} fontSize={12} />
              <YAxis stroke={colors.stone} fontSize={12} width={48} />
              <Tooltip />
              <Line type="monotone" dataKey="revenue" stroke={colors.orange500} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={t('charts.topProducts')} isLoading={top.isLoading} error={top.error} onRetry={top.refetch}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topData} layout="vertical" margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <CartesianGrid stroke={colors.border} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" stroke={colors.stone} fontSize={12} />
              <YAxis type="category" dataKey="name" stroke={colors.stone} fontSize={11} width={150} />
              <Tooltip />
              <Bar dataKey="units" fill={colors.orange500} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('lowStock.title')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t('lowStock.product')}</TableHead>
                  <TableHead>{t('lowStock.sku')}</TableHead>
                  <TableHead className="text-right">{t('lowStock.stock')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lowStock.isLoading && (
                  <TableRow>
                    <TableCell colSpan={3}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                )}
                {(lowStock.data ?? []).map((item) => (
                  <TableRow key={item.variantId}>
                    <TableCell>
                      {item.productName}
                      <span className="ml-1 text-stone">{item.variantName}</span>
                    </TableCell>
                    <TableCell className="text-graphite">{item.sku}</TableCell>
                    <TableCell className="text-right font-semibold text-danger">{item.stock}</TableCell>
                  </TableRow>
                ))}
                {!lowStock.isLoading && (lowStock.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="py-6 text-center text-stone">
                      {t('lowStock.empty')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('recentOrders.title')}</CardTitle>
            <Button asChild variant="link" size="sm">
              <Link to="/orders">{t('recentOrders.viewAll')}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t('recentOrders.number')}</TableHead>
                  <TableHead>{t('recentOrders.customer')}</TableHead>
                  <TableHead>{t('recentOrders.status')}</TableHead>
                  <TableHead className="text-right">{t('recentOrders.total')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.isLoading && (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                )}
                {(recent.data?.content ?? []).map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link to={`/orders/${order.id}`} className="font-semibold text-orange-600 hover:underline">
                        {order.number}
                      </Link>
                      <span className="block text-xs text-stone">{formatDateTime(order.createdAt, locale)}</span>
                    </TableCell>
                    <TableCell>{order.customerName}</TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right">{formatMoney(order.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
