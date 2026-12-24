export type FriendId = 'kai' | 'may' | 'win'

export type Friend = {
  id: FriendId
  name: string
  avatar: string
}

export type Category = 'seafood' | 'alcohol' | 'meat' | 'soft-drinks' | 'desserts' | 'other'

export type Dish = {
  id: string
  name: string
  /** Integer satang (฿1 = 100 satang). */
  priceSatang: number
  category: Category
  note?: string
}

/** Who ordered or shared each dish, before dietary exclusions. */
export type Assignments = Record<string, FriendId[]>
/** Categories each friend skipped. */
export type Exclusions = Partial<Record<FriendId, Category[]>>
/** Friends manually kept on a dish despite skipping its category. */
export type Overrides = Record<string, FriendId[]>

export type SplitState = {
  assignments: Assignments
  exclusions: Exclusions
  overrides: Overrides
}

export type Scenario = {
  id: string
  label: string
  restaurant: { name: string; date: string; time: string }
  friends: Friend[]
  payerId: FriendId
  dishes: Dish[]
  initial: SplitState
}

export const categories: { id: Category; label: string }[] = [
  { id: 'seafood', label: 'Seafood' },
  { id: 'alcohol', label: 'Alcohol' },
  { id: 'meat', label: 'Meat' },
  { id: 'soft-drinks', label: 'Soft drinks' },
  { id: 'desserts', label: 'Desserts' },
  { id: 'other', label: 'Other' },
]

export function getCategoryLabel(category: Category) {
  return categories.find((c) => c.id === category)?.label ?? category
}

export const baht = (amount: number) => Math.round(amount * 100)

const friends: Friend[] = [
  { id: 'kai', name: 'Kai', avatar: '/avatars/kai.png' },
  { id: 'may', name: 'May', avatar: '/avatars/may.png' },
  { id: 'win', name: 'Win', avatar: '/avatars/win.png' },
]

const everyone: FriendId[] = friends.map((f) => f.id)

const thaiDinner: Scenario = {
  id: 'thai-dinner',
  label: 'Thai dinner',
  restaurant: { name: 'Baan Suan Thai Kitchen', date: 'Tue, 22 Dec', time: '8:14 PM' },
  friends,
  payerId: 'kai',
  dishes: [
    { id: 'tom-yum', name: 'Tom Yum Goong', priceSatang: baht(220), category: 'seafood', note: 'Large pot' },
    { id: 'krapow', name: 'Pad Krapow Moo', priceSatang: baht(110), category: 'meat', note: 'Extra fried egg' },
    { id: 'green-curry', name: 'Green Curry Chicken', priceSatang: baht(140), category: 'meat' },
    { id: 'mango', name: 'Mango Sticky Rice', priceSatang: baht(120), category: 'desserts', note: 'Two plates' },
    { id: 'tea', name: 'Thai Iced Tea ×3', priceSatang: baht(60), category: 'soft-drinks' },
    { id: 'spring-rolls', name: 'Fried Spring Rolls', priceSatang: baht(40), category: 'other' },
  ],
  initial: {
    assignments: {
      'tom-yum': ['kai', 'win'],
      krapow: ['win'],
      'green-curry': ['kai'],
      mango: ['kai', 'may'],
      tea: ['kai', 'may', 'win'],
      'spring-rolls': ['may'],
    },
    exclusions: {},
    overrides: {},
  },
}

const hotpotNight: Scenario = {
  id: 'hotpot-night',
  label: 'Hotpot Night',
  restaurant: { name: 'Mala Pot Hotpot Bar', date: 'Wed, 23 Dec', time: '9:02 PM' },
  friends,
  payerId: 'kai',
  dishes: [
    { id: 'hotpot-set', name: 'Hotpot set', priceSatang: baht(360), category: 'other', note: 'Mala broth, veg & noodles' },
    { id: 'shrimp', name: 'Shrimp', priceSatang: baht(240), category: 'seafood', note: 'Tiger prawns' },
    { id: 'beer', name: 'Beer', priceSatang: baht(90), category: 'alcohol', note: 'Singha large' },
  ],
  initial: {
    assignments: { 'hotpot-set': everyone, shrimp: everyone, beer: everyone },
    exclusions: { may: ['seafood', 'alcohol'], win: ['alcohol'] },
    overrides: {},
  },
}

export const scenarios: Scenario[] = [thaiDinner, hotpotNight]

export function getFriend(scenario: Scenario, id: FriendId) {
  return scenario.friends.find((friend) => friend.id === id) as Friend
}

export function getBillTotal(scenario: Scenario) {
  return scenario.dishes.reduce((sum, dish) => sum + dish.priceSatang, 0)
}

// Work in integer minor units. Each leftover advances the turn by one diner.
function splitMinorUnits(total: number, count: number, start: number) {
  const base = Math.floor(total / count)
  const remainder = total - base * count
  const parts = Array.from({ length: count }, () => base)
  for (let i = 0; i < remainder; i++) {
    parts[(start + i) % count] += 1
  }
  return { parts, next: (start + remainder) % count }
}

/** A standalone split starts with the first participant. */
export function splitSatang(total: number, count: number): number[] {
  return count > 0 ? splitMinorUnits(total, count, 0).parts : []
}

function orderedIds(scenario: Scenario, ids: FriendId[]) {
  return scenario.friends.map((f) => f.id).filter((id) => ids.includes(id))
}

export function isSkipping(state: SplitState, friendId: FriendId, category: Category) {
  return (state.exclusions[friendId] ?? []).includes(category)
}

/** Final participants for a dish after exclusions and manual overrides. */
export function getParticipants(scenario: Scenario, state: SplitState, dish: Dish): FriendId[] {
  const base = state.assignments[dish.id] ?? []
  const kept = state.overrides[dish.id] ?? []
  return orderedIds(
    scenario,
    base.filter((id) => !isSkipping(state, id, dish.category) || kept.includes(id)),
  )
}

export type ParticipantStatus = 'in' | 'override' | 'skipped' | 'out'

export function getParticipantStatus(state: SplitState, dish: Dish, friendId: FriendId): ParticipantStatus {
  const inBase = (state.assignments[dish.id] ?? []).includes(friendId)
  if (!inBase) return 'out'
  if (!isSkipping(state, friendId, dish.category)) return 'in'
  return (state.overrides[dish.id] ?? []).includes(friendId) ? 'override' : 'skipped'
}

export type ShareLine = { dish: Dish; amount: number; splitWith: number }

export type SplitResult = {
  shares: Record<FriendId, number>
  lines: Record<FriendId, ShareLine[]>
  emptyDishes: Dish[]
  unassignedSatang: number
}

// Without a split state, everyone shares each dish (the equal comparison).
// Keep a separate turn for each eligible group, reset for every receipt calculation.
// getParticipants returns diners in table order, independent of the order they were tapped.
function allocateDishes(scenario: Scenario, state?: SplitState) {
  const everyone = scenario.friends.map(friend => friend.id)
  const turns = new Map<string, number>()

  return scenario.dishes.map(dish => {
    const people = state ? getParticipants(scenario, state, dish) : everyone
    if (people.length === 0) return { dish, people, parts: [] }

    const group = JSON.stringify(people)
    const { parts, next } = splitMinorUnits(dish.priceSatang, people.length, turns.get(group) ?? 0)
    turns.set(group, next)
    return { dish, people, parts }
  })
}

export function computeSplit(scenario: Scenario, state: SplitState): SplitResult {
  const shares = Object.fromEntries(scenario.friends.map((f) => [f.id, 0])) as Record<FriendId, number>
  const lines = Object.fromEntries(scenario.friends.map((f) => [f.id, []])) as unknown as Record<FriendId, ShareLine[]>
  const emptyDishes: Dish[] = []

  for (const { dish, people, parts } of allocateDishes(scenario, state)) {
    if (people.length === 0) {
      emptyDishes.push(dish)
      continue
    }
    people.forEach((id, i) => {
      shares[id] += parts[i]
      lines[id].push({ dish, amount: parts[i], splitWith: people.length })
    })
  }

  const unassignedSatang = emptyDishes.reduce((sum, dish) => sum + dish.priceSatang, 0)
  return { shares, lines, emptyDishes, unassignedSatang }
}

export function validateSplit(scenario: Scenario, state: SplitState) {
  const { emptyDishes, shares } = computeSplit(scenario, state)
  const allocated = Object.values(shares).reduce((sum, v) => sum + v, 0)
  return {
    valid: emptyDishes.length === 0 && allocated === getBillTotal(scenario),
    emptyDishes,
  }
}

export type DifferenceReason =
  | { kind: 'skipped'; category: Category }
  | { kind: 'not-ordered' }
  | { kind: 'rounding' }
  | { kind: 'fewer-sharing'; sharedBy: number; tableSize: number }

export type DifferenceLine = {
  dish: Dish
  /** Fair portion minus equal portion. Negative means this person pays less. */
  delta: number
  reason: DifferenceReason
}

export type ComparisonRow = {
  friend: Friend
  equal: number
  fair: number
  /** Equal minus fair. Positive means fair split saves this person money. */
  saved: number
  lines: DifferenceLine[]
}

/** Equal portions in table order, indexed by dish. */
export function getEqualPortions(scenario: Scenario): Record<string, number[]> {
  return Object.fromEntries(allocateDishes(scenario).map(({ dish, parts }) => [dish.id, parts]))
}

/** Per-dish differences use the same allocations as the settlement screen. */
export function computeComparison(scenario: Scenario, state: SplitState): ComparisonRow[] {
  const tableSize = scenario.friends.length
  const equalPortions = getEqualPortions(scenario)
  const fairDishes = allocateDishes(scenario, state)

  return scenario.friends.map((friend, index) => {
    let equal = 0
    let fair = 0
    const lines: DifferenceLine[] = []

    for (const { dish, people, parts } of fairDishes) {
      const equalPortion = equalPortions[dish.id][index]
      const position = people.indexOf(friend.id)
      const fairPortion = position === -1 ? 0 : parts[position]

      equal += equalPortion
      fair += fairPortion

      const delta = fairPortion - equalPortion
      if (delta === 0) continue

      const status = getParticipantStatus(state, dish, friend.id)
      const reason: DifferenceReason =
        status === 'skipped'
          ? { kind: 'skipped', category: dish.category }
          : status === 'out'
            ? { kind: 'not-ordered' }
            : people.length === tableSize
              ? { kind: 'rounding' }
              : { kind: 'fewer-sharing', sharedBy: people.length, tableSize }
      lines.push({ dish, delta, reason })
    }

    return { friend, equal, fair, saved: equal - fair, lines }
  })
}

export function countDishesInCategory(scenario: Scenario, category: Category) {
  return scenario.dishes.filter((dish) => dish.category === category).length
}

export function toggleExclusion(state: SplitState, friendId: FriendId, category: Category, dishes: Dish[]): SplitState {
  const current = state.exclusions[friendId] ?? []
  const adding = !current.includes(category)
  const exclusions = {
    ...state.exclusions,
    [friendId]: adding ? [...current, category] : current.filter((c) => c !== category),
  }

  if (!adding) return { ...state, exclusions }

  // A fresh exclusion wins over earlier manual keeps for this person in that category.
  const overrides = { ...state.overrides }
  for (const dish of dishes) {
    if (dish.category !== category || !overrides[dish.id]) continue
    overrides[dish.id] = overrides[dish.id].filter((id) => id !== friendId)
  }
  return { ...state, exclusions, overrides }
}

/** Tap behaviour for a face on a dish: removes an active participant, otherwise adds them (overriding any skip). */
export function toggleParticipant(state: SplitState, dish: Dish, friendId: FriendId): SplitState {
  const status = getParticipantStatus(state, dish, friendId)
  const base = state.assignments[dish.id] ?? []
  const kept = state.overrides[dish.id] ?? []

  if (status === 'in' || status === 'override') {
    return {
      ...state,
      assignments: { ...state.assignments, [dish.id]: base.filter((id) => id !== friendId) },
      overrides: { ...state.overrides, [dish.id]: kept.filter((id) => id !== friendId) },
    }
  }

  const assignments = status === 'out' ? { ...state.assignments, [dish.id]: [...base, friendId] } : state.assignments
  const overrides = isSkipping(state, friendId, dish.category)
    ? { ...state.overrides, [dish.id]: [...kept, friendId] }
    : state.overrides
  return { ...state, assignments, overrides }
}

export type PaidState = Partial<Record<FriendId, boolean>>

export function getSettlementTotals(scenario: Scenario, shares: Record<FriendId, number>, paid: PaidState) {
  const debtors = scenario.friends.filter((f) => f.id !== scenario.payerId && shares[f.id] > 0)
  let outstanding = 0
  let collected = 0
  for (const friend of debtors) {
    if (paid[friend.id]) collected += shares[friend.id]
    else outstanding += shares[friend.id]
  }
  return { debtors, outstanding, collected, pendingCount: debtors.filter((f) => !paid[f.id]).length }
}

/** Plain-text itemized summary of the current split, used for copying. */
export function buildBreakdownText(scenario: Scenario, state: SplitState, paid: PaidState) {
  const split = computeSplit(scenario, state)
  const payer = getFriend(scenario, scenario.payerId)
  const totals = getSettlementTotals(scenario, split.shares, paid)
  const nameOf = (id: FriendId) => getFriend(scenario, id).name

  const dishLines = scenario.dishes.map((dish) => {
    const people = getParticipants(scenario, state, dish)
    const who = people.length ? people.map(nameOf).join(', ') : 'Unassigned'
    return `- ${dish.name}: ${formatBaht(dish.priceSatang)} (${who})`
  })

  const personLines = scenario.friends.map((friend) => {
    const share = formatBaht(split.shares[friend.id])
    if (friend.id === payer.id) return `- ${friend.name}: ${share} (paid the bill)`
    if (split.shares[friend.id] === 0) return `- ${friend.name}: ${share} (nothing owed)`
    return `- ${friend.name} owes ${payer.name} ${share}${paid[friend.id] ? ' (marked as paid)' : ' (pending)'}`
  })

  return [
    `SplitBite · ${scenario.restaurant.name} · ${scenario.restaurant.date}`,
    '',
    'Items',
    ...dishLines,
    `Total: ${formatBaht(getBillTotal(scenario))}`,
    '',
    'Shares',
    ...personLines,
    '',
    `Outstanding: ${formatBaht(totals.outstanding)} · Collected: ${formatBaht(totals.collected)}`,
  ].join('\n')
}

export function formatBaht(satang: number) {
  const rounded = Math.round(satang)
  const sign = rounded < 0 ? '−' : ''
  const abs = Math.abs(rounded)
  const whole = Math.floor(abs / 100).toLocaleString('en-US')
  const fraction = abs % 100
  return `${sign}฿${whole}${fraction ? `.${String(fraction).padStart(2, '0')}` : ''}`
}
