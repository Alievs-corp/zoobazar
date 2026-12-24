import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { NumberField, SelectField, TextareaField } from '@/components/common/FormFields'
import { extractErrorMessage } from '@/services/apiClient'
import { mapServerErrors } from '@/services/serverErrors'
import type { InventoryItem } from '@/types/inventory'
import { StockDialog, StockDialogActions } from './StockDialog'
import {
  DIRECTIONS,
  STOCK_CONFLICTS,
  adjustmentSchema,
  reasonsFor,
  stockAfter,
  toAdjustment,
  type AdjustmentFormValues,
} from './inventoryForm'
import { inventoryService } from './inventoryService'

interface AdjustDialogProps {
  item: InventoryItem
  onSaved: () => void
  onClose: () => void
}

function formPath(serverPath: string): 'quantity' | 'reason' | 'note' | null {
  if (serverPath === 'delta') return 'quantity'
  return serverPath === 'reason' || serverPath === 'note' ? serverPath : null
}

export default function AdjustDialog({ item, onSaved, onClose }: AdjustDialogProps) {
  const { t } = useTranslation('inventory')
  const form = useForm<AdjustmentFormValues>({
    resolver: zodResolver(adjustmentSchema(item.stock)),
    defaultValues: { direction: 'add', quantity: Number.NaN, reason: '', note: '' },
  })
  const { control, getValues, setValue } = form
  const direction = useWatch({ control, name: 'direction' })
  const quantity = useWatch({ control, name: 'quantity' })
  const after = stockAfter(item.stock, direction, quantity)

  useEffect(() => {
    const reason = getValues('reason')
    if (reason !== '' && !reasonsFor(direction).includes(reason)) setValue('reason', '')
  }, [direction, getValues, setValue])

  const submit = form.handleSubmit(async (values) => {
    try {
      await inventoryService.adjust(item.variantId, toAdjustment(values))
      toast.success(t('saved'))
      onSaved()
    } catch (error) {
      const { fields } = mapServerErrors(error, formPath, STOCK_CONFLICTS)
      for (const field of fields) {
        const path = formPath(field.path) ?? 'quantity'
        form.setError(path, { type: 'server', message: field.message })
      }
      if (fields.length === 0) toast.error(extractErrorMessage(error, t('saveFailed')))
    }
  })

  return (
    <StockDialog title={t('adjust.title')} item={item} onClose={onClose}>
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              name="direction"
              label={t('adjust.direction')}
              options={DIRECTIONS.map((value) => ({ value, label: t(`adjust.${value}`) }))}
            />
            <NumberField name="quantity" label={t('adjust.quantity')} required />
          </div>
          <p className="flex justify-between rounded-md bg-surface-alt px-3 py-2 text-sm text-graphite" aria-live="polite">
            {t('adjust.result')}
            <span className="font-semibold text-ink">{after === null ? item.stock : `${item.stock} → ${after}`}</span>
          </p>
          <SelectField
            name="reason"
            label={t('adjust.reason')}
            required
            placeholder={t('adjust.chooseReason')}
            options={reasonsFor(direction).map((value) => ({ value, label: t(`reasons.${value}`) }))}
          />
          <TextareaField name="note" label={t('adjust.note')} hint={t('adjust.noteHint')} />
          <StockDialogActions saving={form.formState.isSubmitting} onClose={onClose} />
        </form>
      </FormProvider>
    </StockDialog>
  )
}
