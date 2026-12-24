import { describe, expect, test } from 'vitest'
import {
  baht,
  buildBreakdownText,
  computeComparison,
  computeSplit,
  getBillTotal,
  getParticipants,
  getSettlementTotals,
  scenarios,
  splitSatang,
  toggleExclusion,
  toggleParticipant,
  validateSplit,
  type Dish,
  type FriendId,
  type Scenario,
  type SplitState,
} from '../lib/splitbite'

// Prices and expected amounts are in satang, independent of the conversion helper.
const shrimp: Dish = { id: 'shrimp', name: 'Shrimp', category: 'seafood', priceSatang: 12_000 }
const beer: Dish = { id: 'beer', name: 'Beer', category: 'alcohol', priceSatang: 9_000 }
const rice: Dish = { id: 'rice', name: 'Rice', category: 'other', priceSatang: 6_000 }
const everyone: FriendId[] = ['kai', 'may', 'win']
const bill: Scenario = {
  id: 'lunch',
  label: 'Lunch',
  restaurant: { name: 'Test Kitchen', date: '', time: '' },
  friends: [
    { id: 'kai', name: 'Kai', avatar: '' },
    { id: 'may', name: 'May', avatar: '' },
    { id: 'win', name: 'Win', avatar: '' },
  ],
  payerId: 'kai',
  dishes: [shrimp, beer, rice],
  initial: {
    assignments: { shrimp: everyone, beer: everyone, rice: everyone },
    exclusions: {},
    overrides: {},
  },
}

describe('Money and receipt totals', () => {
  test('converts fractional baht to whole satang', () => {
    expect(baht(0.01)).toBe(1)
    expect(baht(19.99)).toBe(1_999)
  })

  test('adds each receipt item once, including fractional baht', () => {
    const receipt = { ...bill, dishes: [shrimp, beer, { ...rice, priceSatang: 6_025 }] }
    expect(getBillTotal(receipt)).toBe(27_025)
  })

  test('splits ฿100 three ways without losing a satang', () => {
    const parts = splitSatang(10_000, 3)
    expect(parts).toHaveLength(3)
    expect(parts.every(Number.isInteger)).toBe(true)
    expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1)
    expect(parts.reduce((sum, part) => sum + part, 0)).toBe(10_000)
  })

  test('keeps tiny shares whole even with more diners than satang', () => {
    expect(splitSatang(2, 3)).toEqual([1, 1, 0])
  })
})

describe('Dish assignments and exclusions', () => {
  test('shares each dish equally among all three diners', () => {
    const { shares, lines } = computeSplit(bill, bill.initial)
    expect(shares).toEqual({ kai: 9_000, may: 9_000, win: 9_000 })
    expect(lines.may.map(line => line.amount)).toEqual([4_000, 3_000, 2_000])
  })

  test('charges each individual order only to its diner', () => {
    const state: SplitState = {
      ...bill.initial,
      assignments: { shrimp: ['may'], beer: ['win'], rice: ['kai'] },
    }
    expect(computeSplit(bill, state).shares).toEqual({ kai: 6_000, may: 12_000, win: 9_000 })
  })

  test('redistributes seafood without removing May from other dishes', () => {
    const state = toggleExclusion(bill.initial, 'may', 'seafood', bill.dishes)
    expect(getParticipants(bill, state, shrimp)).toEqual(['kai', 'win'])
    expect(computeSplit(bill, state).shares).toEqual({ kai: 11_000, may: 5_000, win: 11_000 })
  })

  test('charges only Kai for beer when both other diners skip alcohol', () => {
    const state = toggleExclusion(bill.initial, 'may', 'alcohol', bill.dishes)
    const edited = toggleExclusion(state, 'win', 'alcohol', bill.dishes)
    expect(computeSplit(bill, edited).shares).toEqual({ kai: 15_000, may: 6_000, win: 6_000 })
  })

  test('a manual override includes May on shrimp but not on another seafood dish', () => {
    const fish: Dish = { id: 'fish', name: 'Fish', category: 'seafood', priceSatang: 8_000 }
    const seafoodBill = { ...bill, dishes: [shrimp, fish] }
    const state = { ...bill.initial, assignments: { shrimp: everyone, fish: everyone } }
    const skipped = toggleExclusion(state, 'may', 'seafood', seafoodBill.dishes)
    const edited = toggleParticipant(skipped, shrimp, 'may')
    expect(getParticipants(seafoodBill, edited, fish)).toEqual(['kai', 'win'])
    expect(computeSplit(seafoodBill, edited).shares).toEqual({ kai: 8_000, may: 4_000, win: 8_000 })
  })
})

describe('Validation and conservation of money', () => {
  test('reports the missing dish and its cost instead of silently splitting it', () => {
    const state = { ...bill.initial, assignments: { shrimp: everyone, rice: everyone } }
    expect(validateSplit(bill, state)).toEqual({ valid: false, emptyDishes: [beer] })
    expect(computeSplit(bill, state).unassignedSatang).toBe(9_000)
  })

  test('rejects a dish when exclusions remove its last participant', () => {
    const state: SplitState = {
      ...bill.initial,
      assignments: { ...bill.initial.assignments, beer: ['kai'] },
    }
    const edited = toggleExclusion(state, 'kai', 'alcohol', bill.dishes)
    expect(validateSplit(bill, edited)).toEqual({ valid: false, emptyDishes: [beer] })
  })

  test('all 343 complete assignments preserve the receipt total, even with remainders', () => {
    const receipt = { ...bill, dishes: [{ ...shrimp, priceSatang: 12_001 }, beer, rice] }
    const groups: FriendId[][] = [
      ['kai'], ['may'], ['win'], ['kai', 'may'], ['kai', 'win'], ['may', 'win'], everyone,
    ]
    for (const shrimp of groups) {
      for (const beer of groups) {
        for (const rice of groups) {
          const state = { ...bill.initial, assignments: { shrimp, beer, rice } }
          const { shares } = computeSplit(receipt, state)
          const context = JSON.stringify(state.assignments)
          expect(Object.values(shares).every(Number.isInteger), context).toBe(true)
          expect(shares.kai + shares.may + shares.win, context).toBe(27_001)
        }
      }
    }
  })
})

describe('Thai Dinner demo', () => {
  const dinner = scenarios.find(scenario => scenario.id === 'thai-dinner')
  if (!dinner) throw new Error('Thai Dinner demo is missing')

  test('allocates the full ฿690 receipt to the correct diners', () => {
    expect(getBillTotal(dinner)).toBe(69_000)
    expect(validateSplit(dinner, dinner.initial).valid).toBe(true)
    expect(computeSplit(dinner, dinner.initial).shares).toEqual({ kai: 33_000, may: 12_000, win: 24_000 })
  })

  test('only May and Win owe Kai, with ฿360 initially outstanding', () => {
    const { shares } = computeSplit(dinner, dinner.initial)
    const totals = getSettlementTotals(dinner, shares, {})
    expect(totals.debtors.map(friend => friend.id)).toEqual(['may', 'win'])
    expect(totals).toMatchObject({ outstanding: 36_000, collected: 0, pendingCount: 2 })
  })
})

describe('Zero-balance settlements', () => {
  const shares = { kai: 15_000, may: 0, win: 12_000 }

  test('a diner who owes nothing should not count as pending', () => {
    const totals = getSettlementTotals(bill, shares, { win: true })
    expect(totals.outstanding).toBe(0)
    expect(totals.collected).toBe(12_000)
    expect(totals.pendingCount).toBe(0)
    expect(totals.debtors.map(friend => friend.id)).toEqual(['win'])
  })

  test('only the positive unpaid balance appears for payment', () => {
    const totals = getSettlementTotals(bill, shares, {})
    expect(totals.debtors.map(friend => friend.id)).toEqual(['win'])
    expect(totals).toMatchObject({ outstanding: 12_000, collected: 0, pendingCount: 1 })
  })

  test('the copied breakdown shows no payment due rather than pending or paid', () => {
    const state: SplitState = {
      ...bill.initial,
      assignments: { shrimp: ['win'], beer: ['kai'], rice: ['kai'] },
    }
    const text = buildBreakdownText(bill, state, {})
    expect(text.split('\n')).toContain('- May: ฿0 (nothing owed)')
    expect(text).toContain('Win owes Kai ฿120 (pending)')
  })
})

// Each regression asserts the desired behavior. Remove .fails when fixing that bug.
describe('Known bugs', () => {
  // The screen retains the same paid flags after editing a split.
  const paid = { may: true }
  const before = computeSplit(bill, bill.initial)
  const edited = toggleParticipant(bill.initial, shrimp, 'may')
  const after = computeSplit(bill, edited)

  test('payment setup: May paid ฿90 before her share dropped to ฿50', () => {
    expect(getSettlementTotals(bill, before.shares, paid)).toMatchObject({
      collected: 9_000, outstanding: 9_000, pendingCount: 1,
    })
    expect(after.shares.may).toBe(5_000)
  })

  test.fails('editing a bill should not rewrite an earlier payment', () => {
    expect(getSettlementTotals(bill, after.shares, paid).collected).toBe(9_000)
  })

  test.fails('a diner who owes nothing should not count as pending', () => {
    const shares = { kai: 15_000, may: 0, win: 12_000 }
    expect(getSettlementTotals(bill, shares, { win: true }).pendingCount).toBe(0)
  })
})

describe('Rounding across dishes', () => {
  // Three ฿100 dishes shared by all should cost exactly ฿100 per diner.
  const shared = { ...bill, dishes: bill.dishes.map(dish => ({ ...dish, priceSatang: 10_000 })) }
  const comparison = computeComparison(shared, shared.initial)

  test('equal split distributes the three leftover satang across the table', () => {
    expect(comparison.map(row => row.equal)).toEqual([10_000, 10_000, 10_000])
  })

  test('fair and equal totals should agree when everyone shares every dish', () => {
    expect(comparison.map(row => row.fair)).toEqual([10_000, 10_000, 10_000])
  })

  test('settlement and comparison use the same amounts and show no false savings', () => {
    const split = computeSplit(shared, shared.initial)
    expect(split.shares).toEqual({ kai: 10_000, may: 10_000, win: 10_000 })
    for (const row of comparison) {
      expect(row.fair).toBe(split.shares[row.friend.id])
      expect(row.saved).toBe(0)
      expect(row.lines).toEqual([])
    }
  })

  test('two leftovers per dish rotate without charging anyone twice on one dish', () => {
    const tiny = { ...bill, dishes: bill.dishes.map(dish => ({ ...dish, priceSatang: 2 })) }
    const { lines } = computeSplit(tiny, tiny.initial)
    expect(lines.kai.map(line => line.amount)).toEqual([1, 1, 0])
    expect(lines.may.map(line => line.amount)).toEqual([1, 0, 1])
    expect(lines.win.map(line => line.amount)).toEqual([0, 1, 1])
  })

  test('an excluded diner receives a remainder only on the manually restored dish', () => {
    const seafood = {
      ...bill,
      dishes: bill.dishes.map(dish => ({ ...dish, category: 'seafood' as const, priceSatang: 101 })),
    }
    const skipped = toggleExclusion(seafood.initial, 'may', 'seafood', seafood.dishes)
    const restored = toggleParticipant(skipped, seafood.dishes[1], 'may')
    const { lines, shares } = computeSplit(seafood, restored)

    // Kai and Win take turns on the two dishes they share without May.
    expect(lines.kai.map(line => line.amount)).toEqual([51, 34, 50])
    expect(lines.may).toEqual([{ dish: seafood.dishes[1], amount: 34, splitWith: 3 }])
    expect(lines.win.map(line => line.amount)).toEqual([50, 33, 51])
    expect(shares).toEqual({ kai: 135, may: 34, win: 134 })
  })

  test('interleaved groups keep their turns regardless of assignment order', () => {
    const receipt = { ...bill, dishes: bill.dishes.map(dish => ({ ...dish, priceSatang: 101 })) }
    const state: SplitState = {
      ...bill.initial,
      assignments: { shrimp: ['win', 'may'], beer: ['kai', 'win'], rice: ['may', 'win'] },
    }
    const split = computeSplit(receipt, state)
    expect(split.shares).toEqual({ kai: 51, may: 101, win: 151 })
    expect(split.lines.win.map(line => line.amount)).toEqual([50, 50, 51])
    expect(computeSplit(receipt, state)).toEqual(split)
    const rows = computeComparison(receipt, state)
    expect(computeComparison(receipt, state)).toEqual(rows)
    for (const row of rows) {
      expect(row.fair).toBe(split.shares[row.friend.id])
      expect(row.lines.reduce((sum, line) => sum + line.delta, 0)).toBe(row.fair - row.equal)
    }
  })

  test('a full-table dish can differ only by rounding when earlier groups differ', () => {
    const state: SplitState = {
      ...shared.initial,
      assignments: { shrimp: ['kai'], beer: everyone, rice: everyone },
    }
    const rows = computeComparison(shared, state)
    const beerDifference = rows.find(row => row.friend.id === 'kai')?.lines.find(line => line.dish.id === 'beer')
    expect(beerDifference).toMatchObject({ delta: 1, reason: { kind: 'rounding' } })
  })
})
