import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { TickSquare } from 'iconsax-react'
import { cn } from '@/lib/utils'

export const Checkbox = forwardRef<
  ElementRef<typeof CheckboxPrimitive.Root>,
  ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      'flex size-4 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 data-[state=checked]:border-orange-500 data-[state=checked]:bg-orange-500 data-[state=indeterminate]:border-orange-500 data-[state=indeterminate]:bg-orange-500',
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="text-white">
      <TickSquare size={12} variant="Bold" color="currentColor" />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = 'Checkbox'
