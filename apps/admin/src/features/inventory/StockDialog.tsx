import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { InventoryItem } from '@/types/inventory'

interface StockDialogProps {
  title: string
  item: InventoryItem
  className?: string
  onClose: () => void
  children: ReactNode
}

export function StockDialog({ title, item, className, onClose, children }: StockDialogProps) {
  const { t } = useTranslation()
  const details = [item.productName, item.variantName, item.sku].filter(Boolean).join(' · ')
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent closeLabel={t('actions.close')} className={cn('max-h-[90vh] overflow-y-auto', className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{details}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function StockDialogActions({ saving, onClose }: { saving: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <DialogFooter>
      <Button variant="outline" onClick={onClose} disabled={saving}>
        {t('actions.cancel')}
      </Button>
      <Button type="submit" disabled={saving}>
        {t('actions.save')}
      </Button>
    </DialogFooter>
  )
}
