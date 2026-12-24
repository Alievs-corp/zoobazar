import { useTranslation } from 'react-i18next'
import { ArrowDown2, ArrowUp2, Edit2, HambergerMenu, Trash } from 'iconsax-react'
import { Button } from '@/components/ui/button'

interface MoveControlsProps {
  name: string
  isFirst: boolean
  isLast: boolean
  busy: boolean
  onMove: (offset: -1 | 1) => void
}

export function MoveControls({ name, isFirst, isLast, busy, onMove }: MoveControlsProps) {
  const { t } = useTranslation('catalogue')
  return (
    <div className="flex shrink-0 items-center">
      <HambergerMenu size={16} color="currentColor" className="cursor-grab text-stone" />
      <Button
        variant="ghost"
        size="iconSm"
        aria-label={t('actions.moveUp', { name })}
        disabled={isFirst || busy}
        onClick={() => onMove(-1)}
      >
        <ArrowUp2 size={16} color="currentColor" />
      </Button>
      <Button
        variant="ghost"
        size="iconSm"
        aria-label={t('actions.moveDown', { name })}
        disabled={isLast || busy}
        onClick={() => onMove(1)}
      >
        <ArrowDown2 size={16} color="currentColor" />
      </Button>
    </div>
  )
}

interface EditControlsProps {
  name: string
  busy: boolean
  onEdit: () => void
  onDelete: () => void
}

export function EditControls({ name, busy, onEdit, onDelete }: EditControlsProps) {
  const { t } = useTranslation('catalogue')
  return (
    <>
      <Button variant="ghost" size="iconSm" aria-label={t('actions.edit', { name })} disabled={busy} onClick={onEdit}>
        <Edit2 size={16} color="currentColor" />
      </Button>
      <Button variant="ghost" size="iconSm" aria-label={t('actions.delete', { name })} disabled={busy} onClick={onDelete}>
        <Trash size={16} color="currentColor" />
      </Button>
    </>
  )
}
