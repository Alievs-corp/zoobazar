import type { Icon } from 'iconsax-react'
import { ArrowDown, ArrowUp } from 'iconsax-react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string
  icon: Icon
  change?: number
  isLoading?: boolean
}

export default function StatCard({ label, value, icon: IconComponent, change, isLoading }: StatCardProps) {
  const positive = (change ?? 0) >= 0
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <p className="text-sm text-graphite">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-md bg-cream text-orange-600">
          <IconComponent size={20} variant="Bold" color="currentColor" />
        </span>
      </div>
      {isLoading ? (
        <Skeleton className="mt-3 h-8 w-32" />
      ) : (
        <p className="mt-2 text-2xl font-bold text-ink">{value}</p>
      )}
      {change !== undefined && !isLoading && (
        <p className={cn('mt-1 flex items-center gap-1 text-xs font-medium', positive ? 'text-success' : 'text-danger')}>
          {positive ? <ArrowUp size={12} color="currentColor" /> : <ArrowDown size={12} color="currentColor" />}
          {Math.abs(change).toFixed(1)}%
        </p>
      )}
    </Card>
  )
}
