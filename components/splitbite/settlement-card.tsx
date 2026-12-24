'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { BadgeCent, BellRing, ChevronDown, Undo2 } from 'lucide-react'
import { Avatar } from './avatar'
import { AnimatedNumber } from './animated-number'
import { SuccessCheck } from './success-check'
import { cn } from '@/lib/utils'
import { formatBaht, type Friend, type ShareLine } from '@/lib/splitbite'

type SettlementCardProps = {
  from: Friend
  to: Friend
  amount: number
  lines: ShareLine[]
  variant: 'debt' | 'payer'
  paid: boolean
  expanded: boolean
  reminded?: boolean
  onToggle: () => void
  onMarkPaid?: () => void
  onUndo?: () => void
  onRemind?: () => void
}

const spring = { type: 'spring', stiffness: 380, damping: 32 } as const

export function SettlementCard({
  from,
  to,
  amount,
  lines,
  variant,
  paid,
  expanded,
  reminded,
  onToggle,
  onMarkPaid,
  onUndo,
  onRemind,
}: SettlementCardProps) {
  const reduceMotion = useReducedMotion()
  const detailsId = `details-${from.id}`
  const isPayer = variant === 'payer'
  const title = isPayer ? `${from.name} paid the bill` : `${from.name} to ${to.name}`
  const subtitle = isPayer
    ? `Own share across ${lines.length} ${lines.length === 1 ? 'dish' : 'dishes'}`
    : `${lines.length} ${lines.length === 1 ? 'dish' : 'dishes'} at the table`

  return (
    <motion.article
      layout
      transition={spring}
      className={cn(
        'overflow-hidden rounded-3xl bg-card shadow-[0_1px_2px_rgba(32,32,32,0.04),0_12px_32px_-16px_rgba(32,32,32,0.18)]',
        paid && !isPayer && 'ring-1 ring-success',
      )}
    >
      <div className="flex flex-col gap-5 p-5">
        <motion.div layout="position" className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center">
            <Avatar friend={from} size="lg" />
            {!isPayer && (
              <>
                <div className="relative mx-2 flex h-6 min-w-12 flex-1 items-center" aria-hidden="true">
                  <span
                    className={cn(
                      'h-0 w-full border-t-2 border-dotted',
                      paid ? 'border-success-foreground/40' : 'border-muted-foreground/40',
                    )}
                  />
                  <span className="absolute left-1/2 top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <BadgeCent className="size-3.5" />
                  </span>
                  {!paid && !reduceMotion && (
                    <motion.span
                      className="absolute top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-primary"
                      initial={{ left: '0%', opacity: 0 }}
                      animate={{ left: ['0%', '100%'], opacity: [0, 1, 1, 0] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}
                    />
                  )}
                </div>
                <Avatar friend={to} size="lg" />
              </>
            )}
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <AnimatedNumber value={amount} className="text-2xl font-bold tracking-tight" />
            <StatusPill variant={variant} paid={paid} />
          </div>
        </motion.div>

        <motion.div layout="position" className="flex items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="text-lg font-semibold text-pretty">{title}</h3>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <motion.button
            type="button"
            onClick={onToggle}
            whileTap={{ scale: 0.95 }}
            aria-expanded={expanded}
            aria-controls={detailsId}
            className="flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {expanded ? 'Hide' : 'Details'}
            <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={spring} className="inline-flex">
              <ChevronDown className="size-4" aria-hidden="true" />
            </motion.span>
          </motion.button>
        </motion.div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={detailsId}
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-4 border-t border-border px-5 pb-5 pt-4">
              <ul className="flex flex-col gap-3">
                {lines.map((line) => (
                  <li key={line.dish.id} className="flex items-center justify-between gap-4 text-sm">
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{line.dish.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {line.splitWith > 1
                          ? `${formatBaht(line.dish.priceSatang)} split ${line.splitWith} ways`
                          : 'Just for them'}
                      </span>
                    </div>
                    <span className="font-semibold tabular-nums">{formatBaht(line.amount)}</span>
                  </li>
                ))}
                {lines.length === 0 && (
                  <li className="text-sm text-muted-foreground">No dishes assigned yet.</li>
                )}
              </ul>

              {!isPayer && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  {paid ? (
                    <div className="flex flex-1 items-center justify-between gap-3 rounded-2xl bg-success px-4 py-3 text-success-foreground">
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <SuccessCheck className="size-7 bg-card" />
                        {from.name} settled up
                      </span>
                      <motion.button
                        type="button"
                        onClick={onUndo}
                        whileTap={{ scale: 0.95 }}
                        className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold hover:bg-card/60 focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <Undo2 className="size-3.5" aria-hidden="true" />
                        Undo
                      </motion.button>
                    </div>
                  ) : (
                    <>
                      <motion.button
                        type="button"
                        onClick={onMarkPaid}
                        whileTap={{ scale: 0.97 }}
                        whileHover={{ y: -1 }}
                        className="flex-1 rounded-full bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                      >
                        Mark {formatBaht(amount)} as paid
                      </motion.button>
                      <motion.button
                        type="button"
                        onClick={onRemind}
                        whileTap={{ scale: 0.97 }}
                        disabled={reminded}
                        className="flex items-center justify-center gap-2 rounded-full bg-muted px-5 py-3.5 text-sm font-semibold text-foreground disabled:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <BellRing className="size-4" aria-hidden="true" />
                        {reminded ? 'Reminder sent' : `Nudge ${from.name}`}
                      </motion.button>
                    </>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}

function StatusPill({ variant, paid }: { variant: 'debt' | 'payer'; paid: boolean }) {
  const label = variant === 'payer' ? 'Paid bill' : paid ? 'Settled' : 'Pending'
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={label}
        initial={{ opacity: 0, y: 6, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.9 }}
        transition={spring}
        className={cn(
          'rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider',
          label === 'Pending' ? 'bg-primary/12 text-primary-strong' : 'bg-success text-success-foreground',
        )}
      >
        {label}
      </motion.span>
    </AnimatePresence>
  )
}
