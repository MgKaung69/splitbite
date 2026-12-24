'use client'

import type { Ref } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, BadgeCent } from 'lucide-react'
import { Avatar } from './avatar'
import { AnimatedNumber } from './animated-number'
import { settlementLayoutIds, sharedTransition } from './motion-config'
import { cn } from '@/lib/utils'
import type { Friend } from '@/lib/splitbite'

type SettlementRowProps = {
  ref?: Ref<HTMLButtonElement>
  billId: string
  from: Friend
  to: Friend
  amount: number
  variant: 'debt' | 'payer'
  paid: boolean
  subtitle: string
  onOpen: () => void
}

export function SettlementRow({ ref, billId, from, to, amount, variant, paid, subtitle, onOpen }: SettlementRowProps) {
  const ids = settlementLayoutIds(billId, from.id)
  const isPayer = variant === 'payer'
  const title = isPayer ? `${from.name} paid the bill` : `${from.name} to ${to.name}`

  return (
    <motion.button
      ref={ref}
      type="button"
      layoutId={ids.card}
      transition={sharedTransition}
      onClick={onOpen}
      aria-haspopup="dialog"
      style={{ borderRadius: 28 }}
      className="group flex w-full flex-col gap-4 bg-card p-5 text-left shadow-[0_1px_2px_rgba(32,32,32,0.04),0_12px_32px_-18px_rgba(32,32,32,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="flex w-full items-start justify-between gap-4">
        <span className="flex min-w-0 flex-1 items-center">
          <motion.span layoutId={ids.from} transition={sharedTransition} className="inline-flex">
            <Avatar friend={from} size="md" decorative />
          </motion.span>
          {!isPayer && (
            <>
              <Connector paid={paid} />
              <motion.span layoutId={ids.to} transition={sharedTransition} className="inline-flex">
                <Avatar friend={to} size="md" decorative />
              </motion.span>
            </>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5">
          <motion.span
            layoutId={ids.amount}
            transition={sharedTransition}
            className="inline-block text-xl font-bold tracking-tight"
          >
            <AnimatedNumber value={amount} />
          </motion.span>
          <StatusPill label={isPayer ? 'Paid bill' : paid ? 'Paid' : 'Pending'} />
        </span>
      </span>

      <motion.span layout="position" transition={sharedTransition} className="flex w-full items-end justify-between gap-4">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-base font-semibold">{title}</span>
          <span className="truncate text-sm text-muted-foreground">{subtitle}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-foreground">
          View details
          <ArrowUpRight
            className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </motion.span>
    </motion.button>
  )
}

export function Connector({ paid, className }: { paid: boolean; className?: string }) {
  return (
    <span className={cn('relative mx-2 flex h-6 min-w-10 flex-1 items-center', className)} aria-hidden="true">
      <span
        className={cn(
          'h-0 w-full border-t-2 border-dotted',
          paid ? 'border-success-foreground/40' : 'border-muted-foreground/35',
        )}
      />
      <span className="absolute left-1/2 top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <BadgeCent className="size-3.5" />
      </span>
    </span>
  )
}

export function StatusPill({ label }: { label: 'Pending' | 'Paid' | 'Paid bill' }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider',
        label === 'Pending' ? 'bg-primary/12 text-primary-strong' : 'bg-success text-success-foreground',
      )}
    >
      {label}
    </span>
  )
}
