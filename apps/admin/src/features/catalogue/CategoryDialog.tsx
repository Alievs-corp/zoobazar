import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LocalizedField, SelectField, TextField } from '@/components/common/FormFields'
import type { Locale } from '@/components/common/formUtils'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { resolveText } from '@/features/content/contentText'
import { CATEGORY_PET_TYPES, type Category } from '@/types/catalog'
import EditDialog from './EditDialog'
import ImageAddressField from './ImageAddressField'
import { categoryFormSchema, categoryToForm, categoryToInput, type CategoryFormValues } from './catalogueForm'
import { catalogueService } from './catalogueService'
import { descendantIds, flattenTree, nextSortOrder } from './categoryTree'
import { useCatalogueSubmit } from './useCatalogueSubmit'

interface CategoryDialogProps {
  category: Category | null
  parentId: string | null
  categories: Category[]
  locale: Locale
  onSaved: (saved: Category) => void
  onClose: () => void
}

const INDENT = '\u00a0\u00a0\u00a0'

export default function CategoryDialog({ category, parentId, categories, locale, onSaved, onClose }: CategoryDialogProps) {
  const { t } = useTranslation('catalogue')
  const activeId = useId()
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: categoryToForm(category, parentId),
  })

  const save = (values: CategoryFormValues) => {
    const parent = values.parentId === '' ? null : values.parentId
    if (category === null) {
      return catalogueService.createCategory(categoryToInput(values, nextSortOrder(categories, parent)))
    }
    const sortOrder = parent === category.parentId ? category.sortOrder : nextSortOrder(categories, parent)
    return catalogueService.updateCategory(category.id, categoryToInput(values, sortOrder))
  }

  const submit = useCatalogueSubmit(form, save, onSaved)
  const blocked = category === null ? new Set<string>() : descendantIds(categories, category.id).add(category.id)
  const parents = flattenTree(categories)
    .filter((row) => !blocked.has(row.category.id))
    .map((row) => ({
      value: row.category.id,
      label: INDENT.repeat(row.depth) + (resolveText(row.category.name, locale) ?? row.category.slug),
    }))

  return (
    <FormProvider {...form}>
      <EditDialog
        title={t(category === null ? 'categories.new' : 'categories.edit')}
        description={t('categories.formHint')}
        saving={form.formState.isSubmitting}
        onSubmit={submit}
        onClose={onClose}
      >
        <LocalizedField name="name" label={t('form.name')} required />
        <TextField name="slug" label={t('form.slug')} hint={category === null ? t('form.slugHint') : undefined} />
        <SelectField name="parentId" label={t('form.parent')} placeholder={t('form.topLevel')} options={parents} />
        <SelectField
          name="petType"
          label={t('form.petType')}
          placeholder={t('form.anyPet')}
          options={CATEGORY_PET_TYPES.map((value) => ({ value, label: t(`petTypes.${value}`) }))}
        />
        <ImageAddressField name="imageUrl" label={t('form.image')} hint={t('form.imageHint')} />
        <div className="flex items-center gap-2">
          <Controller
            control={form.control}
            name="active"
            render={({ field }) => (
              <Checkbox id={activeId} checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
            )}
          />
          <Label htmlFor={activeId}>{t('form.active')}</Label>
        </div>
      </EditDialog>
    </FormProvider>
  )
}
