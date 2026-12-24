'use client'

import { useEffect, useRef, type KeyboardEvent } from 'react'
import { motion, useMotionValue, useTransform } from 'motion/react'
import { X } from 'lucide-react'
import { Avatar } from './avatar'
import { AnimatedNumber } from './animated-number'
import { Connector, StatusPill } from './settlement-row'
import { SwipeToPay } from './swipe-to-pay'
import { settlementLayoutIds, sharedTransition } from './motion-config'
import { formatBaht, type Friend, type ShareLine } from '@/lib/splitbite'

type SettlementSheetProps = {
  billId: string
  from: Friend
  to: Friend
  variant: 'debt' | 'payer'
  amount: number
  billTotal: number
  lines: ShareLine[]
  restaurant: string
  paid: boolean
  onMarkPaid: () => void
  onUndo: () => void
  onClose: () => void
}

const fade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.24, delay: 0.16 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
}

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

export function SettlementSheet({
  billId,
  from,
  to,
  variant,
  amount,
  billTotal,
  lines,
  restaurant,
  paid,
  onMarkPaid,
  onUndo,
  onClose,
}: SettlementSheetProps) {
  const ids = settlementLayoutIds(billId, from.id)
  const isPayer = variant === 'payer'
  const titleId = `sheet-title-${billId}-${from.id}`
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  const progress = useMotionValue(paid && !isPayer ? 1 : 0)
  const amountColor = useTransform(
    progress,
    (p) => `color-mix(in oklab, var(--success-foreground) ${Math.round(p * 100)}%, var(--foreground))`,
  )

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusables = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const title = isPayer ? `${from.name} paid the bill` : `${from.name} owes ${to.name}`
  const subtitle = isPayer
    ? `Covered ${formatBaht(billTotal)} at ${restaurant}`
    : `${lines.length} ${lines.length === 1 ? 'dish' : 'dishes'} at ${restaurant}`

  return (
    <motion.div className="fixed inset-0 z-40 flex items-end justify-center p-3 sm:items-center sm:p-6" onKeyDown={handleKeyDown}>
      <motion.div
        className="absolute inset-0 bg-foreground/35"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={sharedTransition}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={panelRef}
        layoutId={ids.card}
        transition={sharedTransition}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ borderRadius: 32 }}
        className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[540px] flex-col overflow-hidden bg-card shadow-[0_32px_64px_-24px_rgba(32,32,32,0.45)]"
      >
        <div className="flex flex-col gap-6 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <motion.div {...fade}>
              <StatusPill label={isPayer ? 'Paid bill' : paid ? 'Paid' : 'Pending'} />
            </motion.div>
            <motion.button
              ref={closeRef}
              type="button"
              onClick={onClose}
              whileTap={{ scale: 0.9 }}
              aria-label="Close details"
              className="flex size-10 items-center justify-center rounded-full bg-muted focus-visible:outline-2 focus-visible:outline-primary"
              {...fade}
            >
              <X className="size-4" aria-hidden="true" />
            </motion.button>
          </div>

          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex w-full max-w-72 items-center justify-center">
              <motion.span layoutId={ids.from} transition={sharedTransition} className="inline-flex">
                <Avatar friend={from} size="lg" decorative className="size-18" />
              </motion.span>
              {!isPayer && (
                <>
                  <motion.span {...fade} className="flex flex-1">
                    <Connector paid={paid} className="mx-3" />
                  </motion.span>
                  <motion.span layoutId={ids.to} transition={sharedTransition} className="inline-flex">
                    <Avatar friend={to} size="lg" decorative className="size-18" />
                  </motion.span>
                </>
              )}
            </div>

            <motion.span
              layoutId={ids.amount}
              transition={sharedTransition}
              style={{ color: amountColor }}
              className="inline-block text-5xl font-bold tracking-tight"
              data-sheet-amount
            >
              <AnimatedNumber value={amount} />
            </motion.span>

            <motion.div {...fade} className="flex flex-col gap-1">
              <h2 id={titleId} className="text-xl font-bold tracking-tight text-balance">
                {title}
              </h2>
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            </motion.div>
          </div>

          <motion.div {...fade} className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {isPayer ? `${from.name}'s own share` : 'What it covers'}
            </h3>
            <ul className="flex flex-col divide-y divide-border rounded-2xl bg-background px-4">
              {lines.map((line) => (
                <li key={line.dish.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{line.dish.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {line.splitWith > 1
                        ? `${formatBaht(line.dish.priceSatang)} split ${line.splitWith} ways`
                        : 'Just for them'}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatBaht(line.amount)}</span>
                </li>
              ))}
              {lines.length === 0 && <li className="py-3 text-sm text-muted-foreground">No dishes assigned.</li>}
            </ul>
          </motion.div>

          {!isPayer && (
            <motion.div {...fade}>
              <SwipeToPay
                name={from.name}
                amount={amount}
                paid={paid}
                progress={progress}
                onCommit={onMarkPaid}
                onUndo={onUndo}
                onDone={onClose}
              />
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
