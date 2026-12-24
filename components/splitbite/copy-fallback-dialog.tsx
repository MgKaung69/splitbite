'use client'

import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'

export function CopyFallbackDialog({ text, onClose }: { text: string; onClose: () => void }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    textareaRef.current?.focus()
    textareaRef.current?.select()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      previouslyFocused?.focus()
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center">
      <motion.div
        className="absolute inset-0 bg-foreground/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="copy-title"
        aria-describedby="copy-description"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        className="relative flex w-full max-w-[540px] flex-col gap-4 rounded-[32px] bg-card p-6 shadow-xl"
      >
        <div className="flex flex-col gap-1">
          <h2 id="copy-title" className="text-lg font-bold">
            Copy the breakdown
          </h2>
          <p id="copy-description" className="text-sm leading-relaxed text-muted-foreground">
            Your browser blocked clipboard access, so nothing was copied. The text below is selected. Copy it with
            Ctrl+C, Cmd+C or a long press.
          </p>
        </div>
        <textarea
          ref={textareaRef}
          readOnly
          value={text}
          rows={12}
          aria-label="Breakdown text"
          className="w-full resize-none rounded-2xl bg-background p-4 font-mono text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              textareaRef.current?.focus()
              textareaRef.current?.select()
            }}
            className="rounded-full bg-muted px-5 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full bg-foreground px-5 py-3 text-sm font-bold text-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  )
}
