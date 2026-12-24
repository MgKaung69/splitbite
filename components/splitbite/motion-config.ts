export const sharedTransition = { duration: 0.42, ease: [0.32, 0.72, 0, 1] } as const

/** Layout IDs are scoped by bill and diner so switching demo bills never cross-animates cards. */
export function settlementLayoutIds(billId: string, friendId: string) {
  const base = `${billId}:${friendId}`
  return {
    card: `${base}:card`,
    from: `${base}:from`,
    to: `${base}:to`,
    amount: `${base}:amount`,
  }
}
