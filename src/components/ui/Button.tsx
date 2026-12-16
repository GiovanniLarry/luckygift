import React from 'react'
import { cn } from '@/lib/utils'

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export const Button = React.forwardRef<HTMLButtonElement, Props>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const v = {
      primary: 'btn-primary',
      secondary: 'btn-secondary',
      ghost: 'btn-ghost',
      danger: 'btn-danger',
    }[variant]
    const s = {
      sm: 'px-3 py-2 text-xs',
      md: 'px-5 py-3 text-sm',
      lg: 'px-7 py-3.5 text-base',
    }[size]
    return <button ref={ref} className={cn(v, s, className)} {...props} />
  }
)
Button.displayName = 'Button'
