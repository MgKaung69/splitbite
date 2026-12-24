'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'motion/react'
import { Check, RotateCcw, TriangleAlert, Undo2, X } from 'lucide-react'
import { Avatar } from './avatar'
import { AnimatedNumber } from './animated-number'
import { CategoryIcon } from './category-icon'
import { cn } from '@/lib/utils'
import {
  categories,
  computeSplit,
  countDishesInCategory,
  formatBaht,
  getBillTotal,
  getCategoryLabel,
  getParticipantStatus,
  getParticipants,
  isSkipping,
  toggleExclusion,
  toggleParticipant,
  validateSplit,
  type Category,
  type FriendId,
  type Scenario,
  type SplitState,
} from '@/lib/splitbite'

type WhoHadWhatSheetProps = {
  open: boolean
  scenario: Scenario
  state: SplitState
  onClose: () => void
  onSave: (next: SplitState) => void
}

type HistoryEntry = { state: SplitState; label: string }

const chipSpring = { type: 'spring', stiffness: 500, damping: 30 } as const

export function WhoHadWhatSheet({ open, ...props }: WhoHadWhatSheetProps) {
  return <AnimatePresence>{open && <SheetContent {...props} />}</AnimatePresence>
}

function SheetContent({ scenario, state, onClose, onSave }: Omit<WhoHadWhatSheetProps, 'open'>) {
  const [draft, setDraft] = useState<SplitState>(state)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [selectedId, setSelectedId] = useState<FriendId>(scenario.friends[1]?.id ?? scenario.friends[0].id)
  const panelRef = useRef<HTMLDivElement>(null)

  const split = computeSplit(scenario, draft)
  const { valid, emptyDishes } = validateSplit(scenario, draft)
  const selected = scenario.friends.find((f) => f.id === selectedId) ?? scenario.friends[0]
  const lastChange = history.at(-1)

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = overflow
      previouslyFocused?.focus()
    }
  }, [onClose])

  const commit = (next: SplitState, label: string) => {
    setHistory((h) => [...h.slice(-19), { state: draft, label }])
    setDraft(next)
  }

  const undo = () => {
    if (!lastChange) return
    setDraft(lastChange.state)
    setHistory((h) => h.slice(0, -1))
  }

  const handleCategory = (category: Category) => {
    const skipping = isSkipping(draft, selected.id, category)
    const affected = scenario.dishes.filter(
      (dish) => dish.category === category && getParticipantStatus(draft, dish, selected.id) !== 'out',
    ).length
    const label = skipping
      ? `${selected.name} is back on ${getCategoryLabel(category)}`
      : `${selected.name} skipped ${getCategoryLabel(category)}${affected ? ` · off ${affected} ${affected === 1 ? 'dish' : 'dishes'}` : ''}`
    commit(toggleExclusion(draft, selected.id, category, scenario.dishes), label)
  }

  const handleFace = (dishId: string, friendId: FriendId) => {
    const dish = scenario.dishes.find((d) => d.id === dishId)
    const friend = scenario.friends.find((f) => f.id === friendId)
    if (!dish || !friend) return
    const status = getParticipantStatus(draft, dish, friendId)
    const label =
      status === 'skipped'
        ? `Kept ${friend.name} on ${dish.name}`
        : status === 'in' || status === 'override'
          ? `Removed ${friend.name} from ${dish.name}`
          : `Added ${friend.name} to ${dish.name}`
    commit(toggleParticipant(draft, dish, friendId), label)
  }

  const reset = () => commit(scenario.initial, 'Reset to the original split')

  const save = () => {
    if (!validateSplit(scenario, draft).valid) return
    onSave(draft)
  }

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <motion.div
        className="absolute inset-0 bg-foreground/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        tabIndex={-1}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={handleDragEnd}
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-3xl bg-background shadow-[0_-24px_64px_-24px_rgba(32,32,32,0.4)] outline-none sm:mb-6 sm:rounded-3xl"
      >
        <div className="flex justify-center pt-3" aria-hidden="true">
          <span className="h-1.5 w-12 rounded-full bg-muted-foreground/30" />
        </div>

        <header className="flex items-start justify-between gap-4 px-6 pb-4 pt-3">
          <div className="flex flex-col gap-1">
            <h2 id="sheet-title" className="text-2xl font-bold tracking-tight">
              Who had what?
            </h2>
            <p className="text-sm text-muted-foreground">
              Pick a friend to set what they skipped, or tap a face to fine-tune any dish.
            </p>
          </div>
          <motion.button
            type="button"
            onClick={onClose}
            whileTap={{ scale: 0.9 }}
            aria-label="Close"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card shadow-sm focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-5" aria-hidden="true" />
          </motion.button>
        </header>

        <div
          className="flex flex-1 flex-col overflow-y-auto overscroll-contain pb-4"
          onPointerDownCapture={(event) => event.stopPropagation()}
        >
          <div className="grid grid-cols-3 gap-2 px-6 pb-4" role="radiogroup" aria-label="Choose who skipped items">
            {scenario.friends.map((friend) => {
              const active = friend.id === selected.id
              const skipCount = (draft.exclusions[friend.id] ?? []).length
              return (
                <motion.button
                  key={friend.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedId(friend.id)}
                  whileTap={{ scale: 0.96 }}
                  className={cn(
                    'relative flex flex-col items-center gap-1.5 rounded-2xl bg-card px-2 py-3 shadow-sm ring-2 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                    active ? 'ring-primary' : 'ring-transparent',
                  )}
                >
                  <Avatar friend={friend} size="sm" decorative />
                  <span className="text-xs font-medium text-muted-foreground">{friend.name}</span>
                  <AnimatedNumber value={split.shares[friend.id]} className="text-base font-bold" />
                  <AnimatePresence>
                    {skipCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        transition={chipSpring}
                        className="absolute right-2 top-2 rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-bold text-background"
                      >
                        <span className="sr-only">Skipped </span>
                        {skipCount}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              )
            })}
          </div>

          <section aria-labelledby="skipped-heading" className="mx-6 mb-4 flex flex-col gap-3 rounded-3xl bg-card p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 id="skipped-heading" className="font-bold">
                {selected.name} skipped…
              </h3>
              <span className="text-xs text-muted-foreground">Removes them from matching dishes</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => {
                const active = isSkipping(draft, selected.id, category.id)
                const count = countDishesInCategory(scenario, category.id)
                return (
                  <motion.button
                    key={category.id}
                    type="button"
                    layout
                    onClick={() => handleCategory(category.id)}
                    whileTap={{ scale: 0.92 }}
                    transition={chipSpring}
                    aria-pressed={active}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                      active ? 'bg-foreground text-background' : 'bg-muted text-foreground hover:bg-border',
                    )}
                  >
                    <CategoryIcon category={category.id} className="size-4" />
                    {category.label}
                    <span className={cn('text-xs tabular-nums', active ? 'text-background/60' : 'text-muted-foreground')}>
                      {count}
                    </span>
                    <AnimatePresence initial={false}>
                      {active && (
                        <motion.span
                          initial={{ width: 0, opacity: 0, scale: 0.4 }}
                          animate={{ width: 'auto', opacity: 1, scale: 1 }}
                          exit={{ width: 0, opacity: 0, scale: 0.4 }}
                          transition={chipSpring}
                          className="inline-flex overflow-hidden"
                          aria-hidden="true"
                        >
                          <X className="size-3.5" strokeWidth={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                )
              })}
            </div>
          </section>

          <AnimatePresence initial={false}>
            {split.unassignedSatang > 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden px-6"
                role="alert"
              >
                <p className="mb-4 flex items-start gap-2 rounded-2xl bg-primary/12 px-4 py-3 text-sm font-medium leading-relaxed text-primary-strong">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {emptyDishes.map((d) => d.name).join(', ')} {emptyDishes.length === 1 ? 'has' : 'have'} no one
                    paying. {formatBaht(split.unassignedSatang)} of {formatBaht(getBillTotal(scenario))} is unassigned.
                  </span>
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <ul className="flex flex-col gap-2 px-6">
            {scenario.dishes.map((dish, index) => {
              const people = getParticipants(scenario, draft, dish)
              const kept = scenario.friends.filter((f) => getParticipantStatus(draft, dish, f.id) === 'override')
              const isEmpty = people.length === 0
              return (
                <motion.li
                  key={dish.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + index * 0.04, type: 'spring', stiffness: 300, damping: 28 }}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-2xl bg-card p-4 ring-2 transition-shadow',
                    isEmpty ? 'ring-primary/60' : 'ring-transparent',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <CategoryIcon category={dish.category} className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-semibold">{dish.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatBaht(dish.priceSatang)}
                        {people.length > 1 && ` · ${formatBaht(Math.floor(dish.priceSatang / people.length))} each`}
                        {dish.note && ` · ${dish.note}`}
                      </span>
                      {isEmpty && (
                        <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-primary-strong">
                          <TriangleAlert className="size-3" aria-hidden="true" />
                          No one is paying for this
                        </span>
                      )}
                      {kept.length > 0 && (
                        <span className="mt-0.5 text-xs font-medium text-foreground">
                          Override: {kept.map((f) => f.name).join(', ')} kept on
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5" role="group" aria-label={`Who had ${dish.name}`}>
                    {scenario.friends.map((friend) => {
                      const status = getParticipantStatus(draft, dish, friend.id)
                      const active = status === 'in' || status === 'override'
                      const skipped = status === 'skipped'
                      const ariaLabel = skipped
                        ? `${friend.name}, skipped ${getCategoryLabel(dish.category)}. Tap to keep them on this dish`
                        : status === 'override'
                          ? `${friend.name}, kept on despite skipping ${getCategoryLabel(dish.category)}`
                          : friend.name
                      return (
                        <motion.button
                          key={friend.id}
                          type="button"
                          onClick={() => handleFace(dish.id, friend.id)}
                          whileTap={{ scale: 0.88 }}
                          aria-pressed={active}
                          aria-label={ariaLabel}
                          className={cn(
                            'relative rounded-full transition-[opacity,filter] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                            active ? 'opacity-100' : 'opacity-40 grayscale',
                          )}
                        >
                          <Avatar
                            friend={friend}
                            size="sm"
                            decorative
                            className={cn(
                              'ring-2',
                              status === 'override' ? 'ring-foreground' : active ? 'ring-primary' : 'ring-transparent',
                            )}
                          />
                          <AnimatePresence mode="popLayout">
                            {(active || skipped) && (
                              <motion.span
                                key={skipped ? 'skip' : 'check'}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                                transition={chipSpring}
                                className={cn(
                                  'absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full ring-2 ring-card',
                                  skipped
                                    ? 'bg-foreground text-background'
                                    : status === 'override'
                                      ? 'bg-foreground text-background'
                                      : 'bg-primary text-primary-foreground',
                                )}
                                aria-hidden="true"
                              >
                                {skipped ? (
                                  <CategoryIcon category={dish.category} className="size-2.5" />
                                ) : (
                                  <Check className="size-2.5" strokeWidth={3.5} />
                                )}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      )
                    })}
                  </div>
                </motion.li>
              )
            })}
          </ul>
        </div>

        <AnimatePresence initial={false}>
          {lastChange && (
            <motion.div
              key="undo"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              className="overflow-hidden px-6"
            >
              <div
                className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-foreground px-4 py-2.5 text-sm text-background"
                role="status"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={history.length}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="min-w-0 truncate font-medium"
                  >
                    {lastChange.label}
                  </motion.span>
                </AnimatePresence>
                <motion.button
                  type="button"
                  onClick={undo}
                  whileTap={{ scale: 0.94 }}
                  className="flex shrink-0 items-center gap-1 rounded-full bg-background/12 px-3 py-1.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Undo2 className="size-3.5" aria-hidden="true" />
                  Undo
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="flex gap-2 border-t border-border px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <motion.button
            type="button"
            onClick={reset}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 rounded-full bg-muted px-5 py-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset
          </motion.button>
          <motion.button
            type="button"
            onClick={save}
            disabled={!valid}
            whileTap={{ scale: 0.97 }}
            className="flex-1 rounded-full bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            {valid ? 'Update split' : 'Give every dish a payer'}
          </motion.button>
        </footer>
      </motion.div>
    </div>
  )
}
