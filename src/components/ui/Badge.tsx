import React from 'react'
import { cn } from '@/lib/utils'

export function Badge({ className, tone = 'default', ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: 'default' | 'green' | 'gold' | 'red' | 'muted' }) {
  const tones = {
    default: 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800',
    green: 'bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800',
    gold: 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-200 dark:border-amber-800',
    red: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-900/20 dark:text-rose-200 dark:border-rose-800',
    muted: 'bg-stone-100 text-stone-700 border border-stone-200 dark:bg-white/5 dark:text-stone-200 dark:border-white/10',
  }
  return <span className={cn('badge', tones[tone], className)} {...props} />
}
