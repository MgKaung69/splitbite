import { PencilLine } from 'lucide-react'
import { Avatar } from './avatar'
import { CategoryIcon } from './category-icon'
import { StatusPill } from './settlement-row'
import {
  formatBaht,
  getBillTotal,
  getFriend,
  getParticipants,
  type FriendId,
  type PaidState,
  type Scenario,
  type SplitState,
} from '@/lib/splitbite'

type ReceiptViewProps = {
  scenario: Scenario
  state: SplitState
  shares: Record<FriendId, number>
  paid: PaidState
  onEdit: () => void
}

export function ReceiptView({ scenario, state, shares, paid, onEdit }: ReceiptViewProps) {
  const { restaurant, payerId } = scenario
  const payer = getFriend(scenario, payerId)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-balance">Itemized bill</h1>
        <p className="text-sm text-muted-foreground">
          {restaurant.name} · {restaurant.date} · {restaurant.time}
        </p>
      </div>

      <section aria-labelledby="items-heading" className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-[0_12px_32px_-18px_rgba(32,32,32,0.2)]">
        <h2 id="items-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Items
        </h2>
        <ul className="flex flex-col divide-y divide-border">
          {scenario.dishes.map((dish) => {
            const people = getParticipants(scenario, state, dish)
            return (
              <li key={dish.id} className="flex items-center gap-3 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                  <CategoryIcon category={dish.category} className="size-4 text-muted-foreground" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{dish.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {people.length
                      ? people.map((id) => getFriend(scenario, id).name).join(', ')
                      : 'Unassigned'}
                    {dish.note ? ` · ${dish.note}` : ''}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{formatBaht(dish.priceSatang)}</span>
              </li>
            )
          })}
        </ul>
        <div className="flex items-center justify-between border-t-2 border-dashed border-border pt-4">
          <span className="font-semibold">Total · paid by {payer.name}</span>
          <span className="text-lg font-bold tabular-nums">{formatBaht(getBillTotal(scenario))}</span>
        </div>
      </section>

      <section aria-labelledby="shares-heading" className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-[0_12px_32px_-18px_rgba(32,32,32,0.2)]">
        <h2 id="shares-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Fair shares
        </h2>
        <ul className="flex flex-col gap-3">
          {scenario.friends.map((friend) => (
            <li key={friend.id} className="flex items-center gap-3">
              <Avatar friend={friend} size="sm" decorative className="ring-2" />
              <span className="flex-1 font-medium">{friend.name}</span>
              {friend.id !== payerId && shares[friend.id] === 0 ? (
                <span className="text-xs text-muted-foreground">Nothing owed</span>
              ) : (
                <StatusPill label={friend.id === payerId ? 'Paid bill' : paid[friend.id] ? 'Paid' : 'Pending'} />
              )}
              <span className="w-20 text-right font-semibold tabular-nums">{formatBaht(shares[friend.id])}</span>
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        onClick={onEdit}
        aria-haspopup="dialog"
        className="flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3.5 text-sm font-bold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <PencilLine className="size-4" aria-hidden="true" />
        Edit who had what
      </button>
    </div>
  )
}
