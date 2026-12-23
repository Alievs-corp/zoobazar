import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DocumentUpload, Trash } from 'iconsax-react'
import { Button } from '@/components/ui/button'
import { mediaService } from '@/features/media/mediaService'
import { extractErrorMessage } from '@/services/apiClient'
import type { MediaAsset } from '@/types/api'

interface ImageUploaderProps {
  value: MediaAsset[]
  onChange: (value: MediaAsset[]) => void
  max?: number
  upload?: (file: File) => Promise<MediaAsset>
}

const ACCEPTED_TYPES = 'image/png,image/jpeg,image/webp'
const MAX_BYTES = 5 * 1024 * 1024

export default function ImageUploader({ value, onChange, max = 8, upload = mediaService.upload }: ImageUploaderProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const room = max - value.length
    const selected = Array.from(files).slice(0, Math.max(room, 0))
    const accepted = selected.filter((file) => file.size <= MAX_BYTES)
    if (accepted.length < selected.length) toast.error(t('imageUploader.tooLarge'))
    setUploading(true)
    const uploaded: MediaAsset[] = []
    for (const file of accepted) {
      try {
        uploaded.push(await upload(file))
      } catch (error) {
        toast.error(extractErrorMessage(error, t('imageUploader.failed')))
      }
    }
    setUploading(false)
    if (uploaded.length > 0) onChange([...value, ...uploaded])
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {value.map((asset) => (
          <li key={asset.id} className="group relative aspect-square overflow-hidden rounded-md border border-border bg-surface-alt">
            <img src={asset.url} alt="" className="size-full object-cover" />
            <button
              type="button"
              aria-label={t('imageUploader.remove')}
              onClick={() => onChange(value.filter((item) => item.id !== asset.id))}
              className="absolute right-1 top-1 rounded-full bg-ink/70 p-1 text-white hover:bg-ink"
            >
              <Trash size={14} color="currentColor" />
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        multiple
        hidden
        data-testid="image-input"
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <div>
        <Button
          variant="outline"
          size="sm"
          disabled={uploading || value.length >= max}
          onClick={() => inputRef.current?.click()}
        >
          <DocumentUpload size={16} color="currentColor" />
          {uploading ? t('imageUploader.uploading') : t('imageUploader.add')}
        </Button>
      </div>
    </div>
  )
}
