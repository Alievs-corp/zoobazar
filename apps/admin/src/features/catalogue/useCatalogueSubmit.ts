import { useTranslation } from 'react-i18next'
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { extractErrorMessage } from '@/services/apiClient'
import { mapServerErrors } from '@/services/serverErrors'
import { SLUG_CONFLICTS } from './catalogueForm'

export function useCatalogueSubmit<V extends FieldValues, T>(
  form: UseFormReturn<V>,
  save: (values: V) => Promise<T>,
  onSaved: (saved: T) => void,
) {
  const { t } = useTranslation('catalogue')
  return form.handleSubmit(async (values) => {
    try {
      const saved = await save(values)
      toast.success(t('saved'))
      onSaved(saved)
    } catch (error) {
      const resolvePath = (path: string) => ((path.split('.')[0] ?? '') in values ? path : null)
      const mapped = mapServerErrors(error, resolvePath, SLUG_CONFLICTS)
      mapped.fields.forEach((field, index) =>
        form.setError(field.path as FieldPath<V>, { type: 'server', message: field.message }, { shouldFocus: index === 0 }),
      )
      if (mapped.fields.length === 0 || mapped.unmatched.length > 0) {
        toast.error(mapped.unmatched[0] ?? extractErrorMessage(error, t('saveFailed')))
      }
    }
  })
}
