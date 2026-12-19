import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Controller, FormProvider, useFieldArray, useForm, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Add, Trash } from 'iconsax-react'
import PageHeader from '@/components/common/PageHeader'
import ImageUploader from '@/components/common/ImageUploader'
import { LocalizedField, SelectField, TextField } from '@/components/common/FormFields'
import { getFieldError } from '@/components/common/formUtils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useApiQuery } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/services/apiClient'
import { mapServerErrors } from '@/services/serverErrors'
import { useAppSelector } from '@/store'
import { slugify } from '@/utils/format'
import { PET_TYPES, PRODUCT_STATUSES, type Brand, type Category, type Product, type VendorOption } from '@/types/catalog'
import { productsService } from './productsService'
import {
  PRODUCT_CONFLICTS,
  emptyProductForm,
  emptyVariant,
  formToInput,
  productErrorPath,
  productFormSchema,
  productToForm,
  type ProductFormValues,
} from './productForm'

interface ProductFormProps {
  product: Product | null
  categories: Category[]
  brands: Brand[]
  vendors: VendorOption[]
  chooseVendor: boolean
}

function ProductForm({ product, categories, brands, vendors, chooseVendor }: ProductFormProps) {
  const { t, i18n } = useTranslation('products')
  const navigate = useNavigate()
  const language = (['az', 'en', 'ru'] as const).find((code) => code === i18n.resolvedLanguage) ?? 'az'

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product ? productToForm(product) : emptyProductForm(),
  })
  const {
    control,
    register,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form
  const variants = useFieldArray({ control, name: 'variants' })

  const submit = form.handleSubmit(async (values) => {
    if (chooseVendor && product === null && values.vendorId === '') {
      form.setError('vendorId', { type: 'required', message: 'validation.vendorRequired' }, { shouldFocus: true })
      return
    }
    try {
      const input = formToInput(values)
      if (product) await productsService.update(product.id, input, product)
      else await productsService.create(input)
      toast.success(t('saved'))
      navigate('/products')
    } catch (error) {
      const mapped = mapServerErrors(error, productErrorPath, PRODUCT_CONFLICTS)
      mapped.fields.forEach((field, index) =>
        form.setError(field.path as FieldPath<ProductFormValues>, { type: 'server', message: field.message }, { shouldFocus: index === 0 }),
      )
      if (mapped.fields.length > 0 && mapped.unmatched.length === 0) toast.error(t('fixErrors'))
      else toast.error(mapped.unmatched[0] ?? extractErrorMessage(error, t('saveFailed')))
    }
  })

  const variantsError = getFieldError(errors, 'variants')

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('form.general')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <LocalizedField name="name" label={t('form.name')} required />
              <div className="flex items-end gap-2">
                <TextField name="slug" label={t('form.slug')} required className="flex-1" />
                <Button
                  variant="outline"
                  onClick={() =>
                    setValue('slug', slugify(getValues('name.en')), { shouldDirty: true, shouldValidate: true })
                  }
                >
                  {t('form.generateSlug')}
                </Button>
              </div>
              <LocalizedField name="description" label={t('form.description')} variant="rich" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('form.images')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Controller
                control={control}
                name="images"
                render={({ field }) => <ImageUploader value={field.value} onChange={field.onChange} />}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('form.variants')}</CardTitle>
              <Button variant="outline" size="sm" onClick={() => variants.append(emptyVariant())}>
                <Add size={16} color="currentColor" />
                {t('form.addVariant')}
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>{t('form.sku')}</TableHead>
                    <TableHead>{t('form.variantName')} AZ</TableHead>
                    <TableHead>{t('form.variantName')} EN</TableHead>
                    <TableHead>{t('form.variantName')} RU</TableHead>
                    <TableHead>{t('form.price')}</TableHead>
                    <TableHead>{t('form.compareAtPrice')}</TableHead>
                    <TableHead>{t('form.stock')}</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variants.fields.map((field, index) => {
                    const cellError = (name: string) => getFieldError(errors, `variants.${index}.${name}`)
                    return (
                      <TableRow key={field.id} className="align-top">
                        <TableCell>
                          <Input
                            aria-label={t('form.sku')}
                            aria-invalid={cellError('sku') ? true : undefined}
                            {...register(`variants.${index}.sku`)}
                          />
                        </TableCell>
                        {(['az', 'en', 'ru'] as const).map((code) => (
                          <TableCell key={code}>
                            <Input
                              aria-label={`${t('form.variantName')} ${code.toUpperCase()}`}
                              aria-invalid={cellError(`name.${code}`) ? true : undefined}
                              {...register(`variants.${index}.name.${code}`)}
                            />
                          </TableCell>
                        ))}
                        <TableCell>
                          <Input
                            inputMode="decimal"
                            aria-label={t('form.price')}
                            aria-invalid={cellError('price') ? true : undefined}
                            className="w-24"
                            {...register(`variants.${index}.price`)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            inputMode="decimal"
                            aria-label={t('form.compareAtPrice')}
                            aria-invalid={cellError('compareAtPrice') ? true : undefined}
                            className="w-24"
                            {...register(`variants.${index}.compareAtPrice`)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            aria-label={t('form.stock')}
                            aria-invalid={cellError('stock') ? true : undefined}
                            className="w-20"
                            {...register(`variants.${index}.stock`, { valueAsNumber: true })}
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="iconSm"
                            aria-label={t('form.removeVariant')}
                            disabled={variants.fields.length === 1}
                            onClick={() => variants.remove(index)}
                          >
                            <Trash size={16} color="currentColor" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {variantsError && (
                <p role="alert" className="mt-2 text-xs text-danger">
                  {t(variantsError, { ns: 'common' })}
                </p>
              )}
              {Object.keys(errors.variants ?? {}).length > 0 && !variantsError && (
                <p role="alert" className="mt-2 text-xs text-danger">
                  {t('form.variantsInvalid')}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('form.organisation')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {chooseVendor && product === null && (
                <SelectField
                  name="vendorId"
                  label={t('form.vendor')}
                  required
                  placeholder={t('form.selectVendor')}
                  options={vendors.map((vendor) => ({ value: vendor.id, label: vendor.name }))}
                />
              )}
              <SelectField
                name="status"
                label={t('form.status')}
                options={PRODUCT_STATUSES.map((value) => ({
                  value,
                  label: t(`productStatus.${value}`, { ns: 'common' }),
                }))}
              />
              <SelectField
                name="petType"
                label={t('form.petType')}
                options={PET_TYPES.map((value) => ({ value, label: t(`petType.${value}`, { ns: 'common' }) }))}
              />
              <SelectField
                name="categoryId"
                label={t('form.category')}
                required
                placeholder={t('form.selectCategory')}
                options={categories.map((category) => ({ value: category.id, label: category.name[language] }))}
              />
              <SelectField
                name="brandId"
                label={t('form.brand')}
                placeholder={t('form.noBrand')}
                options={brands.map((brand) => ({ value: brand.id, label: brand.name }))}
              />
            </CardContent>
          </Card>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => navigate('/products')}>
              {t('actions.cancel', { ns: 'common' })}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {t('actions.save', { ns: 'common' })}
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  )
}

export default function ProductFormPage() {
  const { id } = useParams()
  const { t } = useTranslation('products')
  const role = useAppSelector((state) => state.auth.user?.role)
  const chooseVendor = role !== 'VENDOR'
  const product = useApiQuery(['product', id ?? 'new'], async () => (id ? productsService.get(id) : null))
  const categories = useApiQuery(['categories'], () => productsService.categories())
  const brands = useApiQuery(['brands'], () => productsService.brands())
  const vendors = useApiQuery(['vendors', chooseVendor], async () => (chooseVendor ? productsService.vendors() : []))

  const loading = product.isLoading || categories.isLoading || brands.isLoading || vendors.isLoading
  const failed = product.error ?? categories.error ?? brands.error ?? vendors.error

  return (
    <div>
      <PageHeader title={id ? t('editTitle') : t('createTitle')} />
      {loading && <Skeleton className="h-96 w-full" />}
      {!loading && failed !== undefined && failed !== null && (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-danger">{t('loadFailed')}</p>
          <Button
            variant="outline"
            onClick={() => {
              product.refetch()
              categories.refetch()
              brands.refetch()
              vendors.refetch()
            }}
          >
            {t('actions.retry', { ns: 'common' })}
          </Button>
        </div>
      )}
      {!loading && !failed && (
        <ProductForm
          key={id ?? 'new'}
          product={product.data ?? null}
          categories={categories.data ?? []}
          brands={brands.data ?? []}
          vendors={vendors.data ?? []}
          chooseVendor={chooseVendor}
        />
      )}
    </div>
  )
}
