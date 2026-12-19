import { Toaster as Sonner } from 'sonner'
import { CloseCircle, InfoCircle, TickCircle, Warning2 } from 'iconsax-react'

export function Toaster() {
  return (
    <Sonner
      position="top-right"
      icons={{
        success: <TickCircle size={18} color="currentColor" />,
        info: <InfoCircle size={18} color="currentColor" />,
        warning: <Warning2 size={18} color="currentColor" />,
        error: <CloseCircle size={18} color="currentColor" />,
      }}
      toastOptions={{
        classNames: {
          toast: 'rounded-md border border-border bg-surface text-ink shadow-lg',
          description: 'text-graphite',
        },
      }}
    />
  )
}
