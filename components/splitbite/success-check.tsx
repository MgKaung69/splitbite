'use client'

import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

export function SuccessCheck({ className }: { className?: string }) {
  return (
    <motion.span
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      className={cn('inline-flex items-center justify-center rounded-full bg-success text-success-foreground', className)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-[55%]">
        <motion.path
          d="M5 12.5l4.2 4.2L19 7"
          stroke="currentColor"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </motion.span>
  )
}
