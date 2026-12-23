import { useId, type ReactNode } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import RichTextField from './RichTextField'
import { LOCALES, getFieldError } from './formUtils'

interface FieldFrameProps {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}

export function FieldFrame({ id, label, required, hint, error, className, children }: FieldFrameProps) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-stone">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {t(error)}
        </p>
      )}
    </div>
  )
}

interface BaseFieldProps {
  name: string
  label: string
  required?: boolean
  hint?: string
  className?: string
  disabled?: boolean
}

interface TextFieldProps extends BaseFieldProps {
  type?: string
  placeholder?: string
  inputMode?: 'text' | 'decimal' | 'numeric' | 'tel' | 'email'
  autoComplete?: string
}

export function TextField({ name, label, required, hint, className, disabled, type, placeholder, inputMode, autoComplete }: TextFieldProps) {
  const id = useId()
  const {
    register,
    formState: { errors },
  } = useFormContext()
  const error = getFieldError(errors, name)
  return (
    <FieldFrame id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <Input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...register(name)}
      />
    </FieldFrame>
  )
}

export function NumberField({ name, label, required, hint, className, disabled, placeholder }: TextFieldProps) {
  const id = useId()
  const {
    register,
    formState: { errors },
  } = useFormContext()
  const error = getFieldError(errors, name)
  return (
    <FieldFrame id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        {...register(name, { valueAsNumber: true })}
      />
    </FieldFrame>
  )
}

export function TextareaField({ name, label, required, hint, className, disabled, placeholder }: TextFieldProps) {
  const id = useId()
  const {
    register,
    formState: { errors },
  } = useFormContext()
  const error = getFieldError(errors, name)
  return (
    <FieldFrame id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <Textarea
        id={id}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        {...register(name)}
      />
    </FieldFrame>
  )
}

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps extends BaseFieldProps {
  options: SelectOption[]
  placeholder?: string
}

export function SelectField({ name, label, required, hint, className, disabled, options, placeholder }: SelectFieldProps) {
  const id = useId()
  const {
    register,
    formState: { errors },
  } = useFormContext()
  const error = getFieldError(errors, name)
  return (
    <FieldFrame id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <Select id={id} disabled={disabled} aria-invalid={error ? true : undefined} {...register(name)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </FieldFrame>
  )
}

interface LocalizedFieldProps {
  name: string
  label: string
  variant?: 'input' | 'textarea' | 'rich'
  required?: boolean
  className?: string
}

export function LocalizedField({ name, label, variant = 'input', required, className }: LocalizedFieldProps) {
  const { t } = useTranslation()
  const { register, control } = useFormContext()
  const {
    formState: { errors },
  } = useFormContext()
  const baseId = useId()

  return (
    <fieldset className={cn('flex flex-col gap-3 rounded-md border border-border p-3', className)}>
      <legend className="px-1 text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </legend>
      {LOCALES.map((locale) => {
        const path = `${name}.${locale}`
        const id = `${baseId}-${locale}`
        const error = getFieldError(errors, path)
        const localeLabel = t(`locales.${locale}`)
        return (
          <FieldFrame key={locale} id={id} label={localeLabel} error={error}>
            {variant === 'input' && (
              <Input id={id} aria-invalid={error ? true : undefined} {...register(path)} />
            )}
            {variant === 'textarea' && (
              <Textarea id={id} aria-invalid={error ? true : undefined} {...register(path)} />
            )}
            {variant === 'rich' && (
              <Controller
                control={control}
                name={path}
                render={({ field }) => (
                  <RichTextField
                    id={id}
                    label={localeLabel}
                    value={typeof field.value === 'string' ? field.value : ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={Boolean(error)}
                  />
                )}
              />
            )}
          </FieldFrame>
        )
      })}
    </fieldset>
  )
}
