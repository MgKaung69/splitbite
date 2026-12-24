'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Scale } from 'lucide-react'
import { Avatar } from './avatar'
import { AnimatedNumber } from './animated-number'
import { CategoryIcon } from './category-icon'
import { SegmentedControl } from './segmented-control'
import { cn } from '@/lib/utils'
import { formatBaht, getCategoryLabel, type ComparisonRow, type DifferenceLine } from '@/lib/splitbite'

type Mode = 'equal' | 'fair'

const spring = { type: 'spring', stiffness: 380, damping: 32 } as const
const segmentTones = ['bg-foreground', 'bg-muted-foreground/60', 'bg-muted-foreground/25']

export function FairSplitComparison({ rows }: { rows: ComparisonRow[] }) {
  const [mode, setMode] = useState<Mode>('fair')
  const [open, setOpen] = useState(false)

  const topSaver = rows.reduce<ComparisonRow | null>(
    (best, row) => (row.saved > 0 && (!best || row.saved > best.saved) ? row : best),
    null,
  )
  const headline = topSaver
    ? `${topSaver.friend.name} avoided overpaying ${formatBaht(topSaver.saved)}`
    : 'Everyone pays the same either way'

  return (
    <section
      aria-labelledby="fair-heading"
      className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-[0_12px_32px_-18px_rgba(32,32,32,0.25)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="fair-heading" className="flex items-center gap-2 font-bold">
            <Scale className="size-4 text-muted-foreground" aria-hidden="true" />
            Fair split check
          </h2>
          <p className="text-sm text-muted-foreground text-pretty" aria-live="polite">
            {headline}
          </p>
        </div>
      </div>

      <SegmentedControl
        label="Split mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'equal', label: 'Equal Split' },
          { value: 'fair', label: 'Fair Split' },
        ]}
      />

      <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full" aria-hidden="true">
        {rows.map((row, i) => (
          <motion.span
            key={row.friend.id}
            layout
            transition={{ type: 'spring', stiffness: 220, damping: 28 }}
            className={cn('h-full rounded-full', segmentTones[i % segmentTones.length])}
            style={{ flexGrow: Math.max(mode === 'equal' ? row.equal : row.fair, 1), flexBasis: 0 }}
          />
        ))}
      </div>

      <ul className="flex flex-col gap-3">
        {rows.map((row, i) => (
          <li key={row.friend.id} className="flex items-center gap-3">
            <span className="relative">
              <Avatar friend={row.friend} size="sm" decorative className="ring-2" />
              <span
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-card',
                  segmentTones[i % segmentTones.length],
                )}
                aria-hidden="true"
              />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-semibold">{row.friend.name}</span>
              <span className="truncate text-xs text-muted-foreground tabular-nums">
                Equal {formatBaht(row.equal)} · Fair {formatBaht(row.fair)}
              </span>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <AnimatedNumber value={mode === 'equal' ? row.equal : row.fair} className="text-base font-bold" />
              <DifferencePill saved={row.saved} />
            </div>
          </li>
        ))}
      </ul>

      <div className="border-t border-border pt-1">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="fair-explanation"
          className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-2 rounded-2xl px-2 py-2 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
        >
          Why the difference?
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring} className="inline-flex">
            <ChevronDown className="size-4" aria-hidden="true" />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id="fair-explanation"
              key="explanation"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={spring}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-4 pb-1 pt-2">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Equal split divides every dish across all {rows.length} people. Fair split only charges the people
                  who actually had it.
                </p>
                {rows.map((row) => (
                  <div key={row.friend.id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold">{row.friend.name}</span>
                      <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                        {formatBaht(row.equal)} → {formatBaht(row.fair)}
                      </span>
                    </div>
                    {row.lines.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No change from an equal split.</p>
                    ) : (
                      <ul className="flex flex-col gap-1.5">
                        {row.lines.map((line) => (
                          <ExplanationLine key={line.dish.id} line={line} />
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}

function DifferencePill({ saved }: { saved: number }) {
  if (saved === 0) {
    return <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">Even</span>
  }
  const savings = saved > 0
  return (
    <span
      className={cn(
        'flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
        savings ? 'bg-success text-success-foreground' : 'bg-muted text-foreground',
      )}
    >
      {savings ? 'Saves' : 'Covers'}
      <AnimatedNumber value={Math.abs(saved)} />
    </span>
  )
}

function ExplanationLine({ line }: { line: DifferenceLine }) {
  const { dish, delta, reason } = line
  const description =
    reason.kind === 'skipped'
      ? `Skipped · ${getCategoryLabel(reason.category)}`
      : reason.kind === 'not-ordered'
        ? "Didn't have this"
        : reason.kind === 'rounding'
          ? 'Rounding adjustment'
          : `Shared by ${reason.sharedBy}, not ${reason.tableSize}`

  return (
    <li className="flex items-center gap-2.5 rounded-2xl bg-background px-3 py-2 text-xs">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <CategoryIcon category={dish.category} className="size-3.5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold text-foreground">{dish.name}</span>
        <span className="text-muted-foreground">{description}</span>
      </span>
      <span
        className={cn('shrink-0 font-bold tabular-nums', delta < 0 ? 'text-success-foreground' : 'text-foreground')}
      >
        {delta > 0 ? `+${formatBaht(delta)}` : formatBaht(delta)}
      </span>
    </li>
  )
}
