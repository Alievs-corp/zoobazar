import { useTranslation } from 'react-i18next'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { TextField } from '@/components/common/FormFields'
import type { Brand } from '@/types/catalog'
import EditDialog from './EditDialog'
import ImageAddressField from './ImageAddressField'
import { brandFormSchema, brandToForm, brandToInput, type BrandFormValues } from './catalogueForm'
import { catalogueService } from './catalogueService'
import { useCatalogueSubmit } from './useCatalogueSubmit'

interface BrandDialogProps {
  brand: Brand | null
  nextSortOrder: number
  onSaved: (saved: Brand) => void
  onClose: () => void
}

export default function BrandDialog({ brand, nextSortOrder, onSaved, onClose }: BrandDialogProps) {
  const { t } = useTranslation('catalogue')
  const form = useForm<BrandFormValues>({ resolver: zodResolver(brandFormSchema), defaultValues: brandToForm(brand) })

  const submit = useCatalogueSubmit(
    form,
    (values) =>
      brand === null
        ? catalogueService.createBrand(brandToInput(values, nextSortOrder))
        : catalogueService.updateBrand(brand.id, brandToInput(values, brand.sortOrder)),
    onSaved,
  )

  return (
    <FormProvider {...form}>
      <EditDialog
        title={t(brand === null ? 'brands.new' : 'brands.edit')}
        description={t('brands.formHint')}
        saving={form.formState.isSubmitting}
        onSubmit={submit}
        onClose={onClose}
      >
        <TextField name="name" label={t('form.name')} required />
        <TextField name="slug" label={t('form.slug')} hint={brand === null ? t('form.slugHint') : undefined} />
        <ImageAddressField name="logoUrl" label={t('form.logo')} hint={t('form.imageHint')} />
      </EditDialog>
    </FormProvider>
  )
}
