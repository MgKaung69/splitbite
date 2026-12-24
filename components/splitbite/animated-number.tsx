'use client'

import { useEffect } from 'react'
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { formatBaht } from '@/lib/splitbite'

type AnimatedNumberProps = {
  /** Integer satang. */
  value: number
  className?: string
  signed?: boolean
}

function format(satang: number, signed: boolean) {
  const rounded = Math.round(satang)
  return signed && rounded > 0 ? `+${formatBaht(rounded)}` : formatBaht(rounded)
}

export function AnimatedNumber({ value, className, signed = false }: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion()
  const spring = useSpring(value, { stiffness: 140, damping: 22, mass: 0.8 })
  const display = useTransform(spring, (latest) => format(latest, signed))

  useEffect(() => {
    if (reduceMotion) {
      spring.jump(value)
      return
    }
    spring.set(value)
    // A spring can come to rest a fraction of a satang away from its target; always land exactly.
    return spring.on('animationComplete', () => spring.jump(value))
  }, [value, reduceMotion, spring])

  return (
    <span className={className} data-value={value}>
      <span className="sr-only">{format(value, signed)}</span>
      <motion.span aria-hidden="true" className="tabular-nums" data-animated-value>
        {display}
      </motion.span>
    </span>
  )
}
