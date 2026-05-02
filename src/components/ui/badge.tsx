import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-brand text-text-main',
        secondary: 'border-transparent bg-surface text-text-muted',
        destructive: 'border-transparent bg-danger/20 text-danger border-danger/40',
        success: 'border-transparent bg-success/20 text-success border-success/40',
        warning: 'border-transparent bg-warning/20 text-warning border-warning/40',
        outline: 'text-text-main border-border-main',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
