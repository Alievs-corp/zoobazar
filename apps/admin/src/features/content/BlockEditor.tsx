import { useEffect, useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Controller, FormProvider, useFieldArray, useForm, useFormContext } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Add, Trash } from 'iconsax-react'
import { LocalizedField, NumberField, SelectField, TextField } from '@/components/common/FormFields'
import { emptyLocalized, getFieldError } from '@/components/common/formUtils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { extractErrorMessage } from '@/services/apiClient'
import { PET_TYPES } from '@/types/catalog'
import { SHELF_MAX_SIZE, SHELF_SORTS, type ContentBlock, type ContentType } from '@/types/content'
import { contentService } from './contentService'
import {
  blockToForm,
  contentFormSchema,
  draftBlock,
  emptyContentForm,
  formToInput,
  type ContentFormValues,
} from './contentForm'

function TextList({ name, label, addLabel }: { name: 'marquee.dark' | 'marquee.blue'; label: string; addLabel: string }) {
  const { t } = useTranslation('content')
  const { control, formState } = useFormContext<ContentFormValues>()
  const items = useFieldArray({ control, name })
  const error = getFieldError(formState.errors, name)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-ink">{label}</p>
        <Button variant="outline" size="sm" onClick={() => items.append({ text: emptyLocalized() })}>
          <Add size={16} color="currentColor" />
          {addLabel}
        </Button>
      </div>
      {error !== undefined && (
        <p role="alert" className="text-xs text-danger">
          {t(error, { ns: 'common' })}
        </p>
      )}
      {items.fields.map((field, index) => (
        <div key={field.id} className="flex items-start gap-2">
          <LocalizedField name={`${name}.${index}.text`} label={t('form.stripText', { index: index + 1 })} required className="flex-1" />
          <Button variant="ghost" size="iconSm" aria-label={t('form.removeText')} onClick={() => items.remove(index)}>
            <Trash size={16} color="currentColor" />
          </Button>
        </div>
      ))}
    </div>
  )
}

function FooterLinks() {
  const { t } = useTranslation('content')
  const { control } = useFormContext<ContentFormValues>()
  const links = useFieldArray({ control, name: 'footer.links' })
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-ink">{t('form.links')}</p>
        <Button variant="outline" size="sm" onClick={() => links.append({ label: emptyLocalized(), url: '' })}>
          <Add size={16} color="currentColor" />
          {t('form.addLink')}
        </Button>
      </div>
      {links.fields.map((field, index) => (
        <div key={field.id} className="flex flex-col gap-2 rounded-md border border-border p-3">
          <div className="flex items-start gap-2">
            <TextField name={`footer.links.${index}.url`} label={t('form.linkUrl')} required placeholder="https://" className="flex-1" />
            <Button variant="ghost" size="iconSm" className="mt-6" aria-label={t('form.removeLink')} onClick={() => links.remove(index)}>
              <Trash size={16} color="currentColor" />
            </Button>
          </div>
          <LocalizedField name={`footer.links.${index}.label`} label={t('form.linkLabel')} required />
        </div>
      ))}
    </div>
  )
}

function TypeFields({ type }: { type: ContentType }) {
  const { t } = useTranslation('content')
  switch (type) {
    case 'HERO':
      return (
        <>
          <LocalizedField name="hero.headline" label={t('form.headline')} required />
          <LocalizedField name="hero.eyebrow" label={t('form.eyebrow')} />
          <LocalizedField name="hero.accent" label={t('form.accent')} />
          <TextField name="hero.imageUrl" label={t('form.imageUrl')} placeholder="https://" hint={t('form.imageUrlHint')} />
          <TextField name="hero.productSlug" label={t('form.productSlug')} hint={t('form.productSlugHint')} />
        </>
      )
    case 'SHELF':
      return (
        <>
          <LocalizedField name="shelf.title" label={t('form.title')} required />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SelectField
              name="shelf.petType"
              label={t('form.petType')}
              placeholder={t('form.anyPet')}
              options={PET_TYPES.map((value) => ({ value, label: t(`petType.${value}`, { ns: 'common' }) }))}
            />
            <SelectField
              name="shelf.sort"
              label={t('form.sort')}
              options={SHELF_SORTS.map((value) => ({ value, label: t(`sorts.${value}`) }))}
            />
            <TextField name="shelf.category" label={t('form.category')} hint={t('form.slugHint')} />
            <TextField name="shelf.brand" label={t('form.brand')} hint={t('form.slugHint')} />
            <NumberField name="shelf.size" label={t('form.size')} hint={t('form.sizeHint', { max: SHELF_MAX_SIZE })} />
          </div>
        </>
      )
    case 'MARQUEE':
      return (
        <>
          <TextList name="marquee.dark" label={t('form.darkStrip')} addLabel={t('form.addText')} />
          <TextList name="marquee.blue" label={t('form.blueStrip')} addLabel={t('form.addText')} />
        </>
      )
    case 'ANNOUNCEMENT':
      return <LocalizedField name="announcement.message" label={t('form.message')} required />
    case 'FOOTER':
      return (
        <>
          <LocalizedField name="footer.tagline" label={t('form.tagline')} />
          <FooterLinks />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField name="footer.phone" label={t('form.phone')} inputMode="tel" />
            <TextField name="footer.email" label={t('form.email')} inputMode="email" />
          </div>
          <LocalizedField name="footer.copyright" label={t('form.copyright')} />
        </>
      )
    case 'PAGE':
      return (
        <>
          <LocalizedField name="page.title" label={t('form.title')} required />
          <LocalizedField name="page.body" label={t('form.body')} variant="textarea" required />
        </>
      )
  }
}

function PublishingFields({ type }: { type: ContentType }) {
  const { t } = useTranslation('content')
  const { control } = useFormContext<ContentFormValues>()
  const activeId = useId()
  return (
    <div className="flex flex-col gap-4">
      <TextField
        name="key"
        label={type === 'PAGE' ? t('form.pageKey') : t('form.key')}
        required={type === 'PAGE'}
        hint={type === 'PAGE' ? t('form.pageKeyHint') : t('form.keyHint')}
      />
      <Controller
        control={control}
        name="active"
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox id={activeId} checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
            <Label htmlFor={activeId}>{t('form.active')}</Label>
          </div>
        )}
      />
      {type !== 'PAGE' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField name="startsAt" type="datetime-local" label={t('form.startsAt')} hint={t('form.startsAtHint')} />
          <TextField name="endsAt" type="datetime-local" label={t('form.endsAt')} hint={t('form.endsAtHint')} />
        </div>
      )}
    </div>
  )
}

interface BlockEditorProps {
  type: ContentType
  block: ContentBlock | null
  onDraft: (draft: ContentBlock | null) => void
  onSaved: (saved: ContentBlock) => void
  onCancel: () => void
}

export default function BlockEditor({ type, block, onDraft, onSaved, onCancel }: BlockEditorProps) {
  const { t } = useTranslation('content')
  const schema = useMemo(() => contentFormSchema(type), [type])
  const form = useForm<ContentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: block === null ? emptyContentForm() : blockToForm(block),
  })

  const { subscribe, getValues } = form
  useEffect(() => {
    onDraft(draftBlock(type, getValues(), block))
    const unsubscribe = subscribe({
      formState: { values: true },
      callback: ({ values }) => onDraft(draftBlock(type, values, block)),
    })
    return () => {
      unsubscribe()
      onDraft(null)
    }
  }, [subscribe, getValues, type, block, onDraft])

  const submit = form.handleSubmit(async (values) => {
    try {
      const input = formToInput(type, values)
      const saved =
        block === null
          ? await contentService.create(input)
          : await contentService.update(block.id, { ...input, sortOrder: block.sortOrder })
      toast.success(t('saved'))
      onSaved(saved)
    } catch (error) {
      toast.error(extractErrorMessage(error, t('saveFailed')))
    }
  })

  const typeName = t(`types.${type}.one`)

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{block === null ? t('newTitle', { type: typeName }) : t('editTitle', { type: typeName })}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <TypeFields type={type} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('form.publishing')}</CardTitle>
          </CardHeader>
          <CardContent>
            <PublishingFields type={type} />
          </CardContent>
        </Card>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            {t('actions.cancel', { ns: 'common' })}
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {t('actions.save', { ns: 'common' })}
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
