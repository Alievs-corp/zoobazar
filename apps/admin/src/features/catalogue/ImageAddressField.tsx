import { useFormContext, useWatch } from 'react-hook-form'
import { TextField } from '@/components/common/FormFields'
import { isImageAddress } from './catalogueForm'

interface ImageAddressFieldProps {
  name: string
  label: string
  hint: string
}

export default function ImageAddressField({ name, label, hint }: ImageAddressFieldProps) {
  const { control } = useFormContext()
  const value: unknown = useWatch({ control, name })
  const address = typeof value === 'string' ? value.trim() : ''
  return (
    <div className="flex items-start gap-3">
      <TextField name={name} label={label} hint={hint} className="flex-1" />
      <Thumbnail url={isImageAddress(address) ? address : null} />
    </div>
  )
}

export function Thumbnail({ url }: { url: string | null }) {
  return (
    <div className="size-10 shrink-0 overflow-hidden rounded-md bg-surface-alt">
      {url !== null && <img src={url} alt="" draggable={false} className="size-full object-cover" />}
    </div>
  )
}
