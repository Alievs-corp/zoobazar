import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { HAPPY_PATH } from '@/utils/orderFlow'
import { formatDateTime } from '@/utils/format'
import type { OrderStatus, OrderStatusEvent } from '@/types/orders'

interface StatusTimelineProps {
  events: OrderStatusEvent[]
  current: OrderStatus
}

interface Step {
  status: OrderStatus
  at: string | null
  actor: string | null
  reached: boolean
}

function buildSteps(events: OrderStatusEvent[], current: OrderStatus): Step[] {
  const steps: Step[] = events.map((event) => ({
    status: event.status,
    at: event.at,
    actor: event.actor,
    reached: true,
  }))
  const onHappyPath = HAPPY_PATH.includes(current)
  if (onHappyPath) {
    const next = HAPPY_PATH.slice(HAPPY_PATH.indexOf(current) + 1)
    next.forEach((status) => steps.push({ status, at: null, actor: null, reached: false }))
  }
  return steps
}

export default function StatusTimeline({ events, current }: StatusTimelineProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? 'az'
  const steps = buildSteps(events, current)

  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li key={`${step.status}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={cn('absolute left-[7px] top-4 h-full w-0.5', step.reached ? 'bg-orange-500' : 'bg-border')}
            />
          )}
          <span
            className={cn(
              'relative mt-1 size-4 shrink-0 rounded-full border-2',
              step.reached ? 'border-orange-500 bg-orange-500' : 'border-border-strong bg-surface',
            )}
          />
          <div>
            <p className={cn('text-sm font-semibold', step.reached ? 'text-ink' : 'text-stone')}>
              {t(`orderStatus.${step.status}`)}
            </p>
            {step.at && (
              <p className="text-xs text-stone">
                {formatDateTime(step.at, locale)}
                {step.actor ? ` / ${step.actor}` : ''}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
