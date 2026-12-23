import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { TONE_CLASSES, toneForStatus, type BadgeTone } from './statusTones'

interface StatusBadgeProps {
  status: string
  group?: 'productStatus' | 'orderStatus' | 'paymentStatus' | 'subOrderStatus'
  tone?: BadgeTone
  label?: string
}

export default function StatusBadge({ status, group = 'orderStatus', tone, label }: StatusBadgeProps) {
  const { t } = useTranslation()
  const resolvedTone = tone ?? toneForStatus(status)
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        TONE_CLASSES[resolvedTone],
      )}
    >
      {label ?? t(`${group}.${status}`)}
    </span>
  )
}
