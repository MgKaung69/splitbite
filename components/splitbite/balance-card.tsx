'use client'

import { motion } from 'motion/react'
import { CircleAlert } from 'lucide-react'
import { AnimatedNumber } from './animated-number'
import { SuccessCheck } from './success-check'
import { formatBaht, type Friend } from '@/lib/splitbite'

type Segment = { friend: Friend; amount: number; settled: boolean }

type BalanceCardProps = {
  payer: Friend
  outstanding: number
  collected: number
  billTotal: number
  segments: Segment[]
  pendingCount: number
}

export function BalanceCard({
  payer,
  outstanding,
  collected,
  billTotal,
  segments,
  pendingCount,
}: BalanceCardProps) {
  const allSettled = outstanding <= 0

  return (
    <section
      aria-labelledby="balance-heading"
      className="relative overflow-hidden rounded-3xl bg-foreground p-6 text-background shadow-[0_24px_48px_-24px_rgba(32,32,32,0.55)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="balance-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-background/60">
            Total outstanding
          </h2>
          <p className="text-sm text-background/70">
            {allSettled ? `Everyone has paid ${payer.name} back` : `Owed to ${payer.name} by ${pendingCount} ${pendingCount === 1 ? 'friend' : 'friends'}`}
          </p>
        </div>
        <span className="flex size-11 items-center justify-center rounded-full bg-background/10">
          {allSettled ? (
            <SuccessCheck className="size-11" />
          ) : (
            <CircleAlert className="size-5 text-primary" aria-hidden="true" />
          )}
        </span>
      </div>

      <AnimatedNumber
        value={outstanding}
        className="mt-5 block text-5xl font-bold tracking-tight text-primary sm:text-6xl"
      />

      <div className="mt-6 flex flex-col gap-3">
        <div
          className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full"
          role="img"
          aria-label={`${formatBaht(collected + (segments.find((s) => s.friend.id === payer.id)?.amount ?? 0))} of ${formatBaht(billTotal)} covered`}
        >
          {segments.map((segment) => (
            <motion.span
              key={segment.friend.id}
              layout
              className={segment.settled ? 'h-full rounded-full bg-success' : 'h-full rounded-full bg-background/20'}
              style={{ flexGrow: Math.max(segment.amount, 1), flexBasis: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            />
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-background/70">
          {segments.map((segment) => (
            <li key={segment.friend.id} className="flex items-center gap-1.5">
              <span
                className={segment.settled ? 'size-2 rounded-full bg-success' : 'size-2 rounded-full bg-background/30'}
                aria-hidden="true"
              />
              {segment.friend.name} {formatBaht(segment.amount)}
            </li>
          ))}
        </ul>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-2 border-t border-background/10 pt-5">
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-background/60">Total bill</dt>
          <dd className="text-base font-semibold tabular-nums">{formatBaht(billTotal)}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-background/60">{payer.name}&apos;s share</dt>
          <dd className="text-base font-semibold">
            <AnimatedNumber value={segments.find((s) => s.friend.id === payer.id)?.amount ?? 0} />
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-background/60">Collected</dt>
          <dd className="text-base font-semibold text-success">
            <AnimatedNumber value={collected} />
          </dd>
        </div>
      </dl>
    </section>
  )
}
