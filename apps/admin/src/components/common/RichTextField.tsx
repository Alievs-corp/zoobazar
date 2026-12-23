import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface RichTextFieldProps {
  id?: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  invalid?: boolean
  label?: string
}

interface Wrap {
  before: string
  after: string
}

export default function RichTextField({ id, value, onChange, onBlur, placeholder, invalid, label }: RichTextFieldProps) {
  const { t } = useTranslation()
  const ref = useRef<HTMLTextAreaElement>(null)

  const apply = ({ before, after }: Wrap) => {
    const element = ref.current
    if (!element) return
    const start = element.selectionStart
    const end = element.selectionEnd
    const selected = value.slice(start, end)
    const next = value.slice(0, start) + before + selected + after + value.slice(end)
    onChange(next)
    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(start + before.length, start + before.length + selected.length)
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-1" role="toolbar" aria-label={label ?? t('richText.toolbar')}>
        <Button variant="outline" size="sm" onClick={() => apply({ before: '**', after: '**' })}>
          <strong>{t('richText.bold')}</strong>
        </Button>
        <Button variant="outline" size="sm" onClick={() => apply({ before: '_', after: '_' })}>
          <em>{t('richText.italic')}</em>
        </Button>
        <Button variant="outline" size="sm" onClick={() => apply({ before: '\n- ', after: '' })}>
          {t('richText.list')}
        </Button>
      </div>
      <Textarea
        ref={ref}
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        className="min-h-32"
      />
    </div>
  )
}
