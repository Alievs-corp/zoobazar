import { useState } from 'react'
import { toast } from 'sonner'
import { useApiQuery } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/services/apiClient'

export function useEditableList<T extends { id: string }>(key: string, load: () => Promise<T[]>) {
  const query = useApiQuery([key], load)
  const [local, setLocal] = useState<T[] | null>(null)
  const [busy, setBusy] = useState(false)
  const items = local ?? query.data ?? null

  const reorder = async (next: T[], save: () => Promise<T[]>, failure: string) => {
    const previous = items
    setLocal(next)
    setBusy(true)
    try {
      setLocal(await save())
    } catch (error) {
      setLocal(previous)
      toast.error(extractErrorMessage(error, failure))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string, request: () => Promise<void>, describe: (error: unknown) => string) => {
    setBusy(true)
    try {
      await request()
      setLocal((items ?? []).filter((item) => item.id !== id))
      return true
    } catch (error) {
      toast.error(describe(error))
      return false
    } finally {
      setBusy(false)
    }
  }

  const put = (saved: T) => {
    const current = items ?? []
    const known = current.some((item) => item.id === saved.id)
    setLocal(known ? current.map((item) => (item.id === saved.id ? saved : item)) : [...current, saved])
  }

  return { items, busy, query, reorder, remove, put }
}
