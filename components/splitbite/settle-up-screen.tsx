'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { ArrowLeft, ChevronRight, ClipboardCopy, ReceiptText, Scale, UtensilsCrossed } from 'lucide-react'
import { BalanceStrip } from './balance-strip'
import { SettlementRow } from './settlement-row'
import { SettlementSheet } from './settlement-sheet'
import { WhoHadWhatSheet } from './who-had-what-sheet'
import { SegmentedControl } from './segmented-control'
import { HeaderMenu, type HeaderMenuItem } from './header-menu'
import { ReceiptView } from './receipt-view'
import { FairSplitView } from './fair-split-view'
import { CopyFallbackDialog } from './copy-fallback-dialog'
import { sharedTransition } from './motion-config'
import {
  buildBreakdownText,
  computeComparison,
  computeSplit,
  getBillTotal,
  getFriend,
  getSettlementTotals,
  validateSplit,
  type FriendId,
  type PaidState,
  type Scenario,
  type SplitState,
} from '@/lib/splitbite'

type View = 'home' | 'receipt' | 'fair'

type SettleUpScreenProps = {
  scenario: Scenario
  scenarios: Scenario[]
  onScenarioChange: (id: string) => void
}

const circleButton =
  'flex size-11 items-center justify-center rounded-full bg-card shadow-sm focus-visible:outline-2 focus-visible:outline-primary'

export function SettleUpScreen({ scenario, scenarios, onScenarioChange }: SettleUpScreenProps) {
  const [splitState, setSplitState] = useState<SplitState>(scenario.initial)
  const [paid, setPaid] = useState<PaidState>({})
  const [stack, setStack] = useState<View[]>(['home'])
  const [openId, setOpenId] = useState<FriendId | null>(null)
  const [origin, setOrigin] = useState('50% 50%')
  const [whoSheetOpen, setWhoSheetOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [copyFallback, setCopyFallback] = useState<string | null>(null)

  const contentRef = useRef<HTMLDivElement>(null)
  const rowItems = useRef<Partial<Record<FriendId, HTMLLIElement | null>>>({})
  const rowButtons = useRef<Partial<Record<FriendId, HTMLButtonElement | null>>>({})
  const rowHeights = useRef<Partial<Record<FriendId, number>>>({})
  const scrollMemory = useRef<number[]>([])

  const view = stack[stack.length - 1]
  const { payerId, restaurant } = scenario
  const payer = getFriend(scenario, payerId)
  const billTotal = getBillTotal(scenario)

  const split = useMemo(() => computeSplit(scenario, splitState), [scenario, splitState])
  const comparison = useMemo(() => computeComparison(scenario, splitState), [scenario, splitState])
  const { shares, lines } = split
  const { debtors, outstanding, collected, pendingCount } = getSettlementTotals(scenario, shares, paid)
  const skipRules = Object.values(splitState.exclusions).reduce((sum, c) => sum + (c?.length ?? 0), 0)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 2400)
    return () => window.clearTimeout(timer)
  }, [notice])

  const navigate = useCallback((next: View) => {
    setStack((current) => {
      if (current[current.length - 1] === next) return current
      scrollMemory.current[current.length - 1] = window.scrollY
      return [...current, next]
    })
  }, [])

  const back = () => setStack((current) => (current.length > 1 ? current.slice(0, -1) : current))

  const restoreScroll = () => {
    window.scrollTo({ top: scrollMemory.current[stack.length - 1] ?? 0, behavior: 'instant' })
  }

  const openRow = (id: FriendId) => {
    const item = rowItems.current[id]
    const content = contentRef.current
    if (item && content) {
      const rect = item.getBoundingClientRect()
      const bounds = content.getBoundingClientRect()
      rowHeights.current[id] = rect.height
      // Scaling around the chosen card keeps it visually anchored while the list recedes.
      setOrigin(`${rect.left - bounds.left + rect.width / 2}px ${rect.top - bounds.top + rect.height / 2}px`)
    }
    setOpenId(id)
  }

  const closeRow = useCallback(() => {
    setOpenId((current) => {
      if (current) requestAnimationFrame(() => rowButtons.current[current]?.focus({ preventScroll: true }))
      return null
    })
  }, [])

  const markPaid = (id: FriendId) => setPaid((p) => (p[id] ? p : { ...p, [id]: true }))
  const undoPaid = (id: FriendId) => setPaid((p) => ({ ...p, [id]: false }))

  const copyBreakdown = async () => {
    const text = buildBreakdownText(scenario, splitState, paid)
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(text)
      setNotice('Breakdown copied')
    } catch {
      setCopyFallback(text)
    }
  }

  const closeWhoSheet = useCallback(() => setWhoSheetOpen(false), [])
  const saveWhoSheet = useCallback(
    (next: SplitState) => {
      if (!validateSplit(scenario, next).valid) return
      setSplitState(next)
      setWhoSheetOpen(false)
    },
    [scenario],
  )
  const closeCopyFallback = useCallback(() => setCopyFallback(null), [])

  const menuItems: HeaderMenuItem[] = [
    ...(view === 'fair'
      ? []
      : [{ id: 'fair', label: 'View fair split', icon: Scale, onSelect: () => navigate('fair') }]),
    { id: 'copy', label: 'Copy breakdown', icon: ClipboardCopy, onSelect: copyBreakdown },
  ]

  const openFriend = openId ? getFriend(scenario, openId) : null
  const subtitleFor = (id: FriendId) => {
    const count = lines[id].length
    return `${count} ${count === 1 ? 'dish' : 'dishes'} at ${restaurant.name}`
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={contentRef}
        animate={{ scale: openId ? 0.95 : 1 }}
        transition={sharedTransition}
        style={{ transformOrigin: origin }}
        className="mx-auto flex min-h-dvh w-full max-w-[540px] flex-col px-5 pb-12 pt-5"
      >
        <header className="flex items-center justify-between gap-4">
          {view === 'home' ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate('receipt')}
              aria-label="View itemized bill"
              className={circleButton}
            >
              <ReceiptText className="size-5" aria-hidden="true" />
            </motion.button>
          ) : (
            <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={back} aria-label="Back" className={circleButton}>
              <ArrowLeft className="size-5" aria-hidden="true" />
            </motion.button>
          )}
          <span className="flex items-center gap-2 text-sm font-bold tracking-tight">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <UtensilsCrossed className="size-3.5" aria-hidden="true" />
            </span>
            SplitBite
          </span>
          <HeaderMenu items={menuItems} />
        </header>

        <main className="mt-8 flex flex-1 flex-col">
          <AnimatePresence mode="wait" initial={false} onExitComplete={restoreScroll}>
            <motion.div
              key={view}
              initial={{ opacity: 0, x: view === 'home' ? -16 : 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: view === 'home' ? -16 : 16 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {view === 'home' && (
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <h1 className="text-4xl font-bold tracking-tight text-balance">Settle Up</h1>
                    <p className="text-base leading-relaxed text-muted-foreground">Clear the table in one tap</p>
                    <SegmentedControl
                      label="Demo bill"
                      value={scenario.id}
                      onChange={onScenarioChange}
                      options={scenarios.map((s) => ({ value: s.id, label: s.label }))}
                      className="mt-2 w-full max-w-xs"
                    />
                  </div>

                  <BalanceStrip payer={payer} outstanding={outstanding} collected={collected} />

                  <motion.button
                    type="button"
                    onClick={() => setWhoSheetOpen(true)}
                    whileTap={{ scale: 0.98 }}
                    aria-haspopup="dialog"
                    className="group flex items-center gap-4 rounded-3xl bg-card p-4 text-left shadow-[0_12px_32px_-18px_rgba(32,32,32,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                      <ReceiptText className="size-5" aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-bold">Who had what</span>
                      <span className="truncate text-sm text-muted-foreground">
                        {scenario.dishes.length} dishes
                        {skipRules > 0
                          ? ` · ${skipRules} "I skipped" ${skipRules === 1 ? 'rule' : 'rules'}`
                          : ` · ${restaurant.name}`}
                      </span>
                    </span>
                    <ChevronRight
                      className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </motion.button>

                  <section aria-labelledby="pending-heading" className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-4">
                      <h2 id="pending-heading" className="text-lg font-bold tracking-tight">
                        Pending settlements
                      </h2>
                      <span
                        className="rounded-full bg-success px-3 py-1 text-xs font-bold text-success-foreground"
                        aria-live="polite"
                      >
                        {pendingCount === 0 ? 'All settled' : `${pendingCount} pending`}
                      </span>
                    </div>
                    <ul className="flex flex-col gap-3">
                      {debtors.map((friend) => (
                        <li
                          key={friend.id}
                          ref={(node) => {
                            rowItems.current[friend.id] = node
                          }}
                          style={openId === friend.id ? { height: rowHeights.current[friend.id] } : undefined}
                        >
                          {openId !== friend.id && (
                            <SettlementRow
                              ref={(node) => {
                                rowButtons.current[friend.id] = node
                              }}
                              billId={scenario.id}
                              from={friend}
                              to={payer}
                              amount={shares[friend.id]}
                              variant="debt"
                              paid={Boolean(paid[friend.id])}
                              subtitle={subtitleFor(friend.id)}
                              onOpen={() => openRow(friend.id)}
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section aria-labelledby="payer-heading" className="flex flex-col gap-3">
                    <h2 id="payer-heading" className="text-lg font-bold tracking-tight">
                      Paid the bill
                    </h2>
                    <ul>
                      <li
                        ref={(node) => {
                          rowItems.current[payerId] = node
                        }}
                        style={openId === payerId ? { height: rowHeights.current[payerId] } : undefined}
                      >
                        {openId !== payerId && (
                          <SettlementRow
                            ref={(node) => {
                              rowButtons.current[payerId] = node
                            }}
                            billId={scenario.id}
                            from={payer}
                            to={payer}
                            amount={shares[payerId]}
                            variant="payer"
                            paid
                            subtitle={`Own share · covered ${restaurant.name}`}
                            onOpen={() => openRow(payerId)}
                          />
                        )}
                      </li>
                    </ul>
                  </section>
                </div>
              )}

              {view === 'receipt' && (
                <ReceiptView
                  scenario={scenario}
                  state={splitState}
                  shares={shares}
                  paid={paid}
                  onEdit={() => setWhoSheetOpen(true)}
                />
              )}

              {view === 'fair' && (
                <FairSplitView
                  rows={comparison}
                  payer={payer}
                  payerShare={shares[payerId]}
                  billTotal={billTotal}
                  outstanding={outstanding}
                  collected={collected}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </motion.div>

      <AnimatePresence>
        {openFriend && (
          <SettlementSheet
            key={`${scenario.id}:${openFriend.id}`}
            billId={scenario.id}
            from={openFriend}
            to={payer}
            variant={openFriend.id === payerId ? 'payer' : 'debt'}
            amount={shares[openFriend.id]}
            billTotal={billTotal}
            lines={lines[openFriend.id]}
            restaurant={restaurant.name}
            paid={openFriend.id === payerId || Boolean(paid[openFriend.id])}
            onMarkPaid={() => markPaid(openFriend.id)}
            onUndo={() => undoPaid(openFriend.id)}
            onClose={closeRow}
          />
        )}
      </AnimatePresence>

      <WhoHadWhatSheet
        open={whoSheetOpen}
        scenario={scenario}
        state={splitState}
        onClose={closeWhoSheet}
        onSave={saveWhoSheet}
      />

      <AnimatePresence>
        {copyFallback !== null && <CopyFallbackDialog text={copyFallback} onClose={closeCopyFallback} />}
      </AnimatePresence>

      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4" role="status" aria-live="polite">
        <AnimatePresence>
          {notice && (
            <motion.p
              key={notice}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background shadow-lg"
            >
              {notice}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
