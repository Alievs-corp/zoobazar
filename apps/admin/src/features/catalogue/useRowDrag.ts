import { useState, type DragEvent } from 'react'
import type { DropPosition } from './categoryTree'

interface DropHint {
  id: string
  position: DropPosition
}

const HINT_CLASSES: Record<DropPosition, string> = {
  before: 'shadow-[inset_0_2px_0_0_var(--color-orange-500)]',
  after: 'shadow-[inset_0_-2px_0_0_var(--color-orange-500)]',
  inside: 'bg-cream',
}

export function useRowDrag(
  enabled: boolean,
  locate: (offset: number, height: number) => DropPosition,
  canDrop: (id: string, target: DropHint) => boolean,
  onDrop: (id: string, target: DropHint) => void,
) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [hint, setHint] = useState<DropHint | null>(null)

  const targetAt = (id: string, event: DragEvent<HTMLElement>): DropHint => {
    const box = event.currentTarget.getBoundingClientRect()
    return { id, position: locate(event.clientY - box.top, box.height) }
  }

  const finish = () => {
    setDraggedId(null)
    setHint(null)
  }

  return (id: string) => ({
    draggable: enabled,
    className: [draggedId === id ? 'opacity-50' : '', hint?.id === id ? HINT_CLASSES[hint.position] : ''].join(' '),
    onDragStart: (event: DragEvent<HTMLElement>) => {
      if (!enabled) return
      event.dataTransfer.setData('text/plain', id)
      event.dataTransfer.effectAllowed = 'move'
      setDraggedId(id)
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (draggedId === null) return
      const target = targetAt(id, event)
      if (!canDrop(draggedId, target)) {
        setHint(null)
        return
      }
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      if (hint?.id !== target.id || hint.position !== target.position) setHint(target)
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      if (draggedId === null) return
      event.preventDefault()
      const target = targetAt(id, event)
      finish()
      if (canDrop(draggedId, target)) onDrop(draggedId, target)
    },
    onDragEnd: finish,
  })
}
