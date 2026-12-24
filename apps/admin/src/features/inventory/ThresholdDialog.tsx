import { useTranslation } from 'react-i18next'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { NumberField } from '@/components/common/FormFields'
import { extractErrorMessage } from '@/services/apiClient'
import type { InventoryItem } from '@/types/inventory'
import { StockDialog, StockDialogActions } from './StockDialog'
import { thresholdSchema, type ThresholdFormValues } from './inventoryForm'
import { inventoryService } from './inventoryService'

interface ThresholdDialogProps {
  item: InventoryItem
  onSaved: () => void
  onClose: () => void
}

export default function ThresholdDialog({ item, onSaved, onClose }: ThresholdDialogProps) {
  const { t } = useTranslation('inventory')
  const form = useForm<ThresholdFormValues>({
    resolver: zodResolver(thresholdSchema),
    defaultValues: { lowStockThreshold: item.lowStockThreshold },
  })

  const submit = form.handleSubmit(async ({ lowStockThreshold }) => {
    try {
      await inventoryService.setThreshold(item.variantId, lowStockThreshold)
      toast.success(t('saved'))
      onSaved()
    } catch (error) {
      toast.error(extractErrorMessage(error, t('saveFailed')))
    }
  })

  return (
    <StockDialog title={t('threshold.title')} item={item} onClose={onClose}>
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <NumberField name="lowStockThreshold" label={t('columns.threshold')} hint={t('threshold.hint')} required />
          <StockDialogActions saving={form.formState.isSubmitting} onClose={onClose} />
        </form>
      </FormProvider>
    </StockDialog>
  )
}
