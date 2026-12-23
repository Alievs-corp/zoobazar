import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { DateRange } from '@/types/dashboard'

interface DateRangePickerProps {
  value: DateRange
  onChange: (value: DateRange) => void
}

export default function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const { t } = useTranslation()
  const fromId = useId()
  const toId = useId()

  return (
    <div className="flex items-end gap-2">
      <div className="flex flex-col gap-1">
        <Label htmlFor={fromId} className="text-xs text-stone">
          {t('dateRange.from')}
        </Label>
        <Input
          id={fromId}
          type="date"
          value={value.from}
          max={value.to}
          onChange={(event) => event.target.value && onChange({ ...value, from: event.target.value })}
          className="h-9 w-40"
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={toId} className="text-xs text-stone">
          {t('dateRange.to')}
        </Label>
        <Input
          id={toId}
          type="date"
          value={value.to}
          min={value.from}
          onChange={(event) => event.target.value && onChange({ ...value, to: event.target.value })}
          className="h-9 w-40"
        />
      </div>
    </div>
  )
}
