import { TriangleAlert } from 'lucide-react'
import { AnimatedNumber } from './animated-number'
import { SuccessCheck } from './success-check'
import type { Friend } from '@/lib/splitbite'

type BalanceStripProps = {
  payer: Friend
  outstanding: number
  collected: number
}

export function BalanceStrip({ payer, outstanding, collected }: BalanceStripProps) {
  const settled = outstanding <= 0

  return (
    <section
      aria-labelledby="balance-heading"
      className="flex items-center justify-between gap-4 rounded-3xl bg-primary/10 px-5 py-4"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="balance-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/70">
          Total outstanding
        </h2>
        <AnimatedNumber
          value={outstanding}
          className="block text-3xl font-bold tracking-tight text-primary-strong"
        />
        <p className="text-sm text-muted-foreground">
          Owed to {payer.name} · <AnimatedNumber value={collected} className="font-semibold text-success-foreground" /> collected
        </p>
      </div>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-card">
        {settled ? (
          <SuccessCheck className="size-12" />
        ) : (
          <TriangleAlert className="size-5 text-primary-strong" aria-hidden="true" />
        )}
      </span>
    </section>
  )
}
