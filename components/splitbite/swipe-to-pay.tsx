'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { ArrowRight, ChevronsRight, Undo2 } from 'lucide-react'
import { SuccessCheck } from './success-check'
import { formatBaht } from '@/lib/splitbite'

const THUMB = 56
const PAD = 6
const THRESHOLD = 0.82

type SwipeToPayProps = {
  name: string
  amount: number
  paid: boolean
  /** 0 → 1 drag progress, shared with the amount so it can tint green. */
  progress: MotionValue<number>
  onCommit: () => void
  onUndo: () => void
  onDone: () => void
}

export function SwipeToPay({ name, amount, paid, progress, onCommit, onUndo, onDone }: SwipeToPayProps) {
  const reduceMotion = useReducedMotion()
  const trackRef = useRef<HTMLDivElement>(null)
  const committed = useRef(paid)
  const [max, setMax] = useState(0)
  const [celebrate, setCelebrate] = useState(false)
  const x = useMotionValue(0)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const measure = () => setMax(Math.max(0, track.clientWidth - THUMB - PAD * 2))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [paid])

  useMotionValueEvent(x, 'change', (latest) => {
    if (committed.current) return
    progress.set(max ? Math.min(1, Math.max(0, latest / max)) : 0)
  })

  const fillWidth = useTransform(x, (latest) => latest + THUMB + PAD * 2)
  const hintOpacity = useTransform(x, (latest) => (max ? 1 - Math.min(1, latest / (max * 0.55)) : 1))

  const commit = () => {
    if (committed.current) return
    committed.current = true
    progress.set(1)
    setCelebrate(true)
    onCommit()
  }

  const handleDragEnd = () => {
    const reached = max > 0 && x.get() / max >= THRESHOLD
    if (reached) {
      animate(x, max, { type: 'spring', stiffness: 600, damping: 40 })
      commit()
    } else {
      animate(x, 0, { type: 'spring', stiffness: 520, damping: 34 })
    }
  }

  const handleTap = () => {
    if (committed.current) return
    animate(x, max, { duration: reduceMotion ? 0 : 0.28, ease: 'easeOut' }).then(commit)
  }

  const handleUndo = () => {
    committed.current = false
    setCelebrate(false)
    x.jump(0)
    progress.set(0)
    onUndo()
  }

  if (paid) {
    return (
      <div className="flex flex-col gap-3">
        <div className="relative isolate flex min-h-17 items-center gap-3 overflow-hidden rounded-full bg-success px-2 py-1.5">
          {celebrate && (
            <motion.span
              className="absolute -z-10 size-14 rounded-full bg-success"
              style={{ right: PAD, top: PAD }}
              initial={{ scale: 1 }}
              animate={{ scale: 18 }}
              transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.32, 0.72, 0, 1] }}
              aria-hidden="true"
            />
          )}
          <SuccessCheck className="size-14 shrink-0 bg-card" />
          <div className="flex min-w-0 flex-col pr-4 text-success-foreground" role="status">
            <span className="font-bold">
              {name} marked as paid
            </span>
            <span className="text-sm">{formatBaht(amount)} recorded in SplitBite</span>
          </div>
        </div>
        <div className="flex gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleUndo}
            className="flex items-center justify-center gap-2 rounded-full bg-muted px-5 py-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Undo2 className="size-4" aria-hidden="true" />
            Undo
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onDone}
            className="flex-1 rounded-full bg-foreground px-5 py-3.5 text-sm font-bold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Done
          </motion.button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        ref={trackRef}
        className="relative h-17 w-full overflow-hidden rounded-full bg-muted"
        aria-hidden="true"
      >
        <motion.div className="absolute inset-y-0 left-0 rounded-full bg-primary/20" style={{ width: fillWidth }} />
        <motion.span
          style={{ opacity: hintOpacity }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1 pl-14 text-sm font-semibold text-muted-foreground"
        >
          Slide to mark {formatBaht(amount)} paid
          <ChevronsRight className="size-4" />
        </motion.span>
        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: max }}
          dragElastic={0}
          dragMomentum={false}
          onDragEnd={handleDragEnd}
          whileDrag={{ scale: 1.04 }}
          style={{ x, left: PAD, top: PAD, width: THUMB, height: THUMB }}
          className="absolute flex cursor-grab touch-none items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_20px_-8px_rgba(184,61,18,0.6)] active:cursor-grabbing"
          data-swipe-thumb
        >
          <ArrowRight className="size-5" />
        </motion.div>
      </div>
      <button
        type="button"
        onClick={handleTap}
        className="rounded-full px-3 py-2 text-sm font-semibold text-foreground underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        Mark {formatBaht(amount)} as paid
      </button>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Only records the payment here. SplitBite doesn&apos;t move any money.
      </p>
    </div>
  )
}
