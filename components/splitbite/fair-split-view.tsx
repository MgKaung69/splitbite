import { AnimatedNumber } from './animated-number'
import { FairSplitComparison } from './fair-split-comparison'
import { formatBaht, type ComparisonRow, type Friend } from '@/lib/splitbite'

type FairSplitViewProps = {
  rows: ComparisonRow[]
  payer: Friend
  payerShare: number
  billTotal: number
  outstanding: number
  collected: number
}

export function FairSplitView({ rows, payer, payerShare, billTotal, outstanding, collected }: FairSplitViewProps) {
  const stats = [
    { label: 'Total bill', value: billTotal },
    { label: `${payer.name}'s share`, value: payerShare },
    { label: 'Outstanding', value: outstanding, tone: 'text-primary-strong' },
    { label: 'Collected', value: collected, tone: 'text-success-foreground' },
  ]
  const covered = payerShare + collected

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-balance">Fair split</h1>
        <p className="text-sm text-muted-foreground text-pretty">How each share compares with splitting everything evenly</p>
      </div>

      <section aria-labelledby="stats-heading" className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-[0_12px_32px_-18px_rgba(32,32,32,0.2)]">
        <h2 id="stats-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Bill status
        </h2>
        <dl className="grid grid-cols-2 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className={`text-lg font-bold ${stat.tone ?? ''}`}>
                <AnimatedNumber value={stat.value} />
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-1.5">
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`${formatBaht(covered)} of ${formatBaht(billTotal)} covered`}
          >
            <div
              className="h-full rounded-full bg-success-foreground transition-[width] duration-500"
              style={{ width: `${billTotal ? (covered / billTotal) * 100 : 0}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {formatBaht(covered)} of {formatBaht(billTotal)} covered
          </p>
        </div>
      </section>

      <FairSplitComparison rows={rows} />
    </div>
  )
}
